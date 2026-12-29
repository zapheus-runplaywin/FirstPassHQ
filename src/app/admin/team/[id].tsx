import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CardGrid } from '@/components/columns';
import { Screen } from '@/components/screen';
import { SelectorAnswers, useProposalAnswers } from '@/components/selector-answers';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ChipGroup, ConfirmDelete, ErrorText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { useClub } from '@/lib/club';
import { formatDateString, toDateString } from '@/lib/injuries';
import { coachTitleLabels, teamPositionLabel } from '@/lib/labels';
import { beforeConfirming, TELL_THEM_FIRST, placesLine, placesOf, teamChanges, type WaitingProposal } from '@/lib/proposed-teams';
import { supabase } from '@/lib/supabase';
import { rolesOf } from '@/lib/roles';
import type { AppRole, CoachTitle, RosterEntry, Team, TeamRole, TeamSelection } from '@/lib/types';
import type { InjuryMarker } from '@/lib/team-hub';
import { TEAM_COLUMNS } from '@/lib/use-teams';

/** An approved member who could be in a team without a squad. */
/** An athlete in another of the season's teams (athletes_in_other_teams). */
type AthleteElsewhere = { profile_id: string; team_id: string; team_name: string };

type ClubPerson = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: AppRole;
  extra_roles: AppRole[];
};

const coachTitles = Object.keys(coachTitleLabels) as CoachTitle[];

/** For each person who can be picked: how they are selected for this team, if at all. */
type Pick = TeamSelection | 'in' | 'out';

const athleteOptions: { value: Pick; label: string }[] = [
  { value: 'touring', label: 'Final team' },
  { value: 'training_partner', label: 'Training partner' },
  { value: 'out', label: 'Not selected this time' },
];
const staffOptions: { value: Pick; label: string }[] = [
  { value: 'in', label: 'In this team' },
  { value: 'out', label: 'Not in this team' },
];

export default function NameTeamScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const club = useClub();
  const { session } = useAuth();
  // An admin who is also an athlete doesn't pick themselves (ACC-19): their
  // own line shows where they are, and another admin changes it.
  const myId = session?.user.id ?? null;
  const [team, setTeam] = useState<Team | null>(null);
  const [squad, setSquad] = useState<Team | null>(null);
  const [squadMembers, setSquadMembers] = useState<RosterEntry[] | null>(null);
  const [picks, setPicks] = useState<Record<string, Pick>>({});
  const [titles, setTitles] = useState<Record<string, CoachTitle | null>>({});
  // The season's other team each athlete is in (one team at a time), and the
  // squad's other teams each coach is in (as many as the club likes).
  const [otherTeam, setOtherTeam] = useState<Record<string, string>>({});
  const [alsoCoaches, setAlsoCoaches] = useState<Record<string, string[]>>({});
  // Injured, or Cleared in the last 14 days, beside an athlete's name: a
  // marker with no details (team_injury_markers).
  const [markers, setMarkers] = useState<Record<string, InjuryMarker>>({});
  // Who was in the team when the screen opened, to say what a save changes.
  const [before, setBefore] = useState<Record<string, Pick>>({});
  // The team its head coach proposed, waiting for an admin (SEL-27), and
  // whether its places were used: only then does saving confirm it.
  const [proposal, setProposal] = useState<WaitingProposal | null>(null);
  const [using, setUsing] = useState(false);
  const answers = useProposalAnswers(proposal?.id ?? null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data: teamRow } = await supabase
        .from('teams')
        .select(TEAM_COLUMNS)
        .eq('id', id)
        .single();
      const loadedTeam = teamRow as Team | null;
      if (loadedTeam?.kind !== 'team') {
        setError('Team not found.');
        return;
      }
      const [{ data: teamRoster }, { data: elsewhere }, { data: injuryMarkers }, { data: waiting }] = await Promise.all([
        supabase.rpc('team_roster', { p_team_id: id }),
        supabase.rpc('athletes_in_other_teams', { p_team_id: id }),
        supabase.rpc('team_injury_markers', { p_team_id: id }),
        supabase.rpc('admin_team_proposal', { p_team_id: id }),
      ]);
      setProposal((waiting as WaitingProposal | null) ?? null);
      setMarkers(
        Object.fromEntries(
          ((injuryMarkers as InjuryMarker[] | null) ?? []).map((m) => [m.athlete_id, m]),
        ),
      );
      setOtherTeam(
        Object.fromEntries(
          ((elsewhere as AthleteElsewhere[] | null) ?? []).map((e) => [e.profile_id, e.team_name]),
        ),
      );
      const coachesElsewhere: Record<string, string[]> = {};
      // Athletes in the team on a temporary place (brought in for a tour)
      // aren't picked here: their place ends by itself (TOUR-9).
      const current = new Map(
        ((teamRoster as RosterEntry[] | null) ?? [])
          .filter((m) => !m.temporary_until)
          .map((m) => [m.profile_id, m]),
      );

      let members: RosterEntry[];
      if (loadedTeam.squad_id) {
        const [squadResult, squadRoster, siblings] = await Promise.all([
          supabase.from('teams').select(TEAM_COLUMNS).eq('id', loadedTeam.squad_id).single(),
          supabase.rpc('team_roster', { p_team_id: loadedTeam.squad_id }),
          supabase
            .from('teams')
            .select('id, name')
            .eq('squad_id', loadedTeam.squad_id)
            .eq('archived', false),
        ]);
        setSquad(squadResult.data as Team | null);
        // Guardians follow their athlete and aren't picked here; the roster
        // never lists them. A physio picked into one of the squad's teams has
        // moved out of the squad, so they're listed from those teams (Matt,
        // 20 October).
        const fromSquad = (squadRoster.data as RosterEntry[] | null) ?? [];
        const seen = new Set(fromSquad.map((m) => m.profile_id));
        const movedPhysios: RosterEntry[] = [];
        for (const sibling of ((siblings.data as { id: string; name: string }[] | null) ?? [])) {
          const roster =
            sibling.id === id
              ? [...current.values()]
              : (((await supabase.rpc('team_roster', { p_team_id: sibling.id })).data as RosterEntry[] | null) ?? []);
          for (const m of roster) {
            if (m.team_role === 'coach' && sibling.id !== id) {
              coachesElsewhere[m.profile_id] = [...(coachesElsewhere[m.profile_id] ?? []), sibling.name];
            }
            if (m.team_role === 'physio' && !seen.has(m.profile_id)) {
              seen.add(m.profile_id);
              movedPhysios.push({ ...m, selection: null });
            }
          }
        }
        members = [...fromSquad, ...movedPhysios];
      } else {
        // Without a squad, anyone in the club who can be in a team: athletes first.
        const { data: people } = await supabase
          .from('profiles')
          .select('id, full_name, email, role, extra_roles')
          .eq('status', 'approved')
          .or('role.in.(athlete,coach,manager,physio),extra_roles.ov.{athlete,coach,manager,physio}')
          .order('full_name');
        const order: TeamRole[] = ['athlete', 'coach', 'manager', 'physio'];
        members = ((people as ClubPerson[] | null) ?? [])
          .map((p) => ({
            profile_id: p.id,
            full_name: p.full_name || p.email,
            // Someone with two team roles is listed as they're in this team, or by their main one.
            team_role:
              current.get(p.id)?.team_role ??
              (rolesOf(p).find((r) => order.includes(r as TeamRole)) as TeamRole),
            coach_title: current.get(p.id)?.coach_title ?? null,
            selection: null,
          }))
          .sort((a, b) => order.indexOf(a.team_role) - order.indexOf(b.team_role));
      }
      setTeam(loadedTeam);
      // Athletes first: they are who a team is named for.
      members = [
        ...members.filter((m) => m.team_role === 'athlete'),
        ...members.filter((m) => m.team_role !== 'athlete'),
      ];
      setSquadMembers(members);
      setAlsoCoaches(coachesElsewhere);
      // Coaches keep their title in this team, or bring the one they have in the squad.
      setTitles(
        Object.fromEntries(
          members
            .filter((m) => m.team_role === 'coach')
            .map((m) => [
              m.profile_id,
              current.get(m.profile_id)?.coach_title ?? m.coach_title ?? 'head_coach',
            ]),
        ),
      );
      const now: Record<string, Pick> = Object.fromEntries(
        members.map((m) => {
          const inTeam = current.get(m.profile_id);
          if (!inTeam) return [m.profile_id, 'out'];
          return [m.profile_id, inTeam.selection ?? 'in'];
        }),
      );
      setPicks(now);
      setBefore(now);
    })();
  }, [id]);

  async function save() {
    setSaving(true);
    setError(null);
    const members = Object.entries(picks)
        .filter(([, pick]) => pick !== 'out')
        .map(([profile_id, pick]) => ({
          profile_id,
          team_role: squadMembers?.find((m) => m.profile_id === profile_id)?.team_role,
          selection: pick === 'in' ? null : pick,
          // Head coach unless marked as an assistant.
          coach_title: titles[profile_id] ?? null,
        }));
    const { error: rpcError } =
      proposal && using
        ? await supabase.rpc('admin_confirm_team_proposal', { p_proposal_id: proposal.id, p_members: members })
        : await supabase.rpc('admin_set_team_members', { p_team_id: id, p_members: members });
    setSaving(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    router.back();
  }

  /** Puts the proposed places on the page, to check and change before saving. */
  function fillProposed() {
    if (!proposal || !squadMembers) return;
    const places = placesOf(proposal);
    const leave = new Set(proposal.left_to_you.map((a) => a.id));
    setPicks((now) => ({
      ...now,
      ...Object.fromEntries(
        squadMembers
          // An athlete the head coach couldn't propose keeps the place they have.
          .filter((m) => m.team_role === 'athlete' && m.profile_id !== myId)
          .filter((m) => places[m.profile_id] || !leave.has(m.profile_id))
          .map((m) => [m.profile_id, places[m.profile_id] ?? 'out']),
      ),
    }));
    setUsing(true);
  }

  async function sendBack() {
    if (!proposal) return;
    setSaving(true);
    const { error: rpcError } = await supabase.rpc('admin_send_back_team_proposal', { p_proposal_id: proposal.id });
    setSaving(false);
    setError(rpcError?.message ?? null);
    if (rpcError) return;
    setProposal(null);
    setUsing(false);
  }

  if (!team || !squadMembers) {
    return (
      <Screen>
        <ErrorText>{error}</ErrorText>
      </Screen>
    );
  }

  // Said again at the last step, and it never stops them (SEL-35).
  const warnFirst = proposal && using && answers ? beforeConfirming(answers) : null;
  const changes = teamChanges(squadMembers, before, picks);

  return (
    <Screen wide>
      <Stack.Screen options={{ title: team.name }} />

      {proposal ? (
        <Card>
          <ThemedText type="cardTitle">
            {`${proposal.sent_by_name ?? 'The head coach'} proposed this team`}
          </ThemedText>
          <ThemedText type="small">
            {`${placesLine(proposal.places.map((p) => p.selection))}, from ${proposal.round_name}, sent ${formatDateString(toDateString(new Date(proposal.sent_at)))}`}
          </ThemedText>
          {proposal.left_to_you.length > 0 ? (
            <ThemedText type="small">
              {`They can’t propose a place for themselves or their own child, so ${proposal.left_to_you.map((a) => a.name ?? 'one athlete').join(' and ')} is left to you.`}
            </ThemedText>
          ) : null}
          <SelectorAnswers answers={answers} confirming />
          {using ? (
            <StatusLine text="Their places are below. Check them, then save the team." tone="attention" />
          ) : (
            <Button title="Use these places" variant="secondary" onPress={fillProposed} />
          )}
          <ConfirmDelete
            title="Send back"
            warning="The head coach is asked to talk to you and send it again. The team doesn’t change."
            confirmTitle="Send back"
            onConfirm={sendBack}
            busy={saving}
          />
        </Card>
      ) : null}

      <Card>
        <ThemedText type="cardTitle">
          {placesLine(Object.values(picks))}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {team.squad_id
            ? `Choosing from the ${squad?.name ?? 'squad'}. People not selected stay in the squad. A physio selected for a team moves out of the squad, and back when selected for none of its teams.`
            : 'Choosing from everyone approved as an athlete, coach or manager. Add guardians from their member page.'}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          An athlete can be in only one team at a time. Selecting an athlete who is in another team
          moves them here when you save. Coaches can be in more than one team.
        </ThemedText>
      </Card>

      {squadMembers.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          {team.squad_id
            ? 'No one is in the squad yet. Add members to the squad from Members first.'
            : 'No athletes, coaches or managers are approved yet. Approve them from Members first.'}
        </ThemedText>
      ) : (
        // One a row on a phone, two or three across on a tablet.
        <CardGrid gap={Spacing.four}>
        {squadMembers.map((member) => (
          <View key={member.profile_id} style={styles.member}>
            {member.team_role === 'athlete' && member.profile_id === myId ? (
              <>
                <ThemedText type="smallBold">
                  {`${member.full_name ?? 'Unnamed member'} · ${teamPositionLabel(member.team_role, null)}`}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {athleteOptions.find((o) => o.value === (picks[member.profile_id] ?? 'out'))?.label}
                  . Another admin picks you.
                </ThemedText>
              </>
            ) : (
              <ChipGroup
                label={`${member.full_name ?? 'Unnamed member'} · ${teamPositionLabel(member.team_role, titles[member.profile_id] ?? null)}`}
                options={member.team_role === 'athlete' ? athleteOptions : staffOptions}
                selected={[picks[member.profile_id] ?? 'out']}
                onToggle={(pick) => setPicks((current) => ({ ...current, [member.profile_id]: pick }))}
              />
            )}
            {club.features.injuries && member.team_role === 'athlete' && markers[member.profile_id] ? (
              <StatusLine
                text={
                  markers[member.profile_id].marker === 'injured'
                    ? `Injured since ${formatDateString(markers[member.profile_id].since)}`
                    : `Cleared ${formatDateString(markers[member.profile_id].since)}`
                }
                tone={markers[member.profile_id].marker === 'injured' ? 'attention' : 'done'}
              />
            ) : null}
            {member.team_role === 'athlete' && otherTeam[member.profile_id] ? (
              <ThemedText type="small" themeColor="textSecondary">
                {(picks[member.profile_id] ?? 'out') === 'out'
                  ? `In ${otherTeam[member.profile_id]} now.`
                  : `Moves here from ${otherTeam[member.profile_id]} when you save.`}
              </ThemedText>
            ) : null}
            {member.team_role === 'coach' && alsoCoaches[member.profile_id]?.length ? (
              <ThemedText type="small" themeColor="textSecondary">
                Also coaches {alsoCoaches[member.profile_id].join(', ')}.
              </ThemedText>
            ) : null}
            {member.team_role === 'coach' && picks[member.profile_id] === 'in' ? (
              <ChipGroup
                label={`${member.full_name ?? 'Unnamed member'}: head or assistant coach`}
                options={coachTitles.map((c) => ({ value: c, label: coachTitleLabels[c] }))}
                selected={[titles[member.profile_id] ?? 'head_coach']}
                onToggle={(title) =>
                  setTitles((current) => ({ ...current, [member.profile_id]: title }))
                }
              />
            ) : null}
          </View>
        ))}
        </CardGrid>
      )}

      <ErrorText>{error}</ErrorText>
      <ConfirmDelete
        main
        title="Save team"
        warning={[
          warnFirst,
          changes ?? 'Nobody joins, leaves or changes place.',
          TELL_THEM_FIRST,
        ]
          .filter(Boolean)
          .join(' ')}
        confirmTitle={proposal && using ? 'Confirm the team' : 'Save now'}
        onConfirm={save}
        busy={saving}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  member: {
    gap: Spacing.one,
  },
});
