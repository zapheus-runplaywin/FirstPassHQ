import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';

import { CardGrid } from '@/components/columns';
import { Screen } from '@/components/screen';
import { SelectorAnswers, useProposalAnswers } from '@/components/selector-answers';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Card, ChipGroup, ConfirmDelete, ErrorText, TextField } from '@/components/ui';
import type { RoundSheet } from '@/lib/assessments';
import {
  decisionFor,
  noOtherAgrees,
  placesLine,
  stayingLine,
  placesOf,
  proposalStatusLine,
  REASON_MAX,
  signedLine,
  toProposedPlaces,
  type Places,
  type ProposableTeam,
  type SignedAthlete,
} from '@/lib/proposed-teams';
import { supabase } from '@/lib/supabase';
import type { TeamSelection } from '@/lib/types';

/** In the squad itself a place means staying in it (SEL-29). */
const STAY: { value: TeamSelection; label: string }[] = [{ value: 'touring', label: 'Stays in the squad' }];
const PLACES: { value: TeamSelection; label: string }[] = [
  { value: 'touring', label: 'Final team' },
  { value: 'training_partner', label: 'Training partner' },
];

/**
 * The head coach picks a place for each athlete in the round and sends the
 * team to an admin: names and places, never a reason (SEL-27). Nothing in the
 * app changes, and no athlete or parent is told, until an admin confirms it.
 * What each selector recommended is beside an athlete the head coach has signed
 * for; where none of them agrees, the head coach says why, for the auditor (SEL-36).
 */
export default function ProposeTeamScreen() {
  const { round, team: startTeam } = useLocalSearchParams<{ round: string; team?: string }>();
  const [sheet, setSheet] = useState<RoundSheet | null>(null);
  const [teams, setTeams] = useState<ProposableTeam[]>([]);
  const [signed, setSigned] = useState<Record<string, SignedAthlete>>({});
  const [chosen, setChosen] = useState<string | null>(startTeam ?? null);
  /** Places picked for each team and not sent yet; a team left alone shows what was last sent. */
  const [picked, setPicked] = useState<Record<string, Places>>({});
  /** Why, where no other selector agrees: written for each team and not sent yet (SEL-36). */
  const [written, setWritten] = useState<Record<string, Record<string, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const args = { p_round_id: round };
    const [sheetRow, teamRows, signedRows] = await Promise.all([
      supabase.rpc('selection_round_sheet', args),
      supabase.rpc('selection_round_proposals', args),
      supabase.rpc('selection_round_signed', args),
    ]);
    const loadError = sheetRow.error ?? teamRows.error;
    if (loadError) {
      setError(loadError.message);
      return;
    }
    setSheet(sheetRow.data as RoundSheet);
    setTeams((teamRows.data as ProposableTeam[] | null) ?? []);
    setSigned(Object.fromEntries(((signedRows.data as SignedAthlete[] | null) ?? []).map((a) => [a.athlete_id, a])));
  }, [round]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const team = teams.find((t) => t.team_id === chosen) ?? (teams.length === 1 ? teams[0] : null);
  const proposal = team?.proposal ?? null;
  const answers = useProposalAnswers(proposal?.id ?? null);

  if (!sheet) {
    return (
      <Screen>
        <ErrorText>{error}</ErrorText>
      </Screen>
    );
  }

  const waiting = proposal?.status === 'sent';
  const places: Places = team ? (picked[team.team_id] ?? placesOf(proposal)) : {};
  // Someone who has left since is still in the round, but can't be picked.
  const sentReasons = Object.fromEntries((proposal?.reasons ?? []).map((r) => [r.athlete_id, r.reason]));
  const list = sheet.athletes
    .filter((a) => !a.left)
    .map((a) => ({
      ...a,
      place: places[a.id],
      // Only once they have signed for them: until then the others' views stay theirs (SEL-6).
      differs:
        !!team && !!signed[a.id] && noOtherAgrees(team.kind ?? 'team', decisionFor(a.id, places[a.id], team, teams), signed[a.id].signed),
      reason: (team && written[team.team_id]?.[a.id]) ?? sentReasons[a.id] ?? '',
    }));
  const toExplain = list.filter((a) => a.differs && !a.reason.trim()).length;
  const status = proposalStatusLine(proposal);
  const squad = team?.kind === 'squad';
  const options = squad ? STAY : PLACES;
  const count = squad
    ? stayingLine(list.filter((a) => a.place).length, list.filter((a) => !a.place).length)
    : placesLine(list.map((a) => a.place));
  const locked = waiting || sheet.closed;

  async function run(rpc: 'propose_team' | 'take_back_team_proposal', args: Record<string, unknown>) {
    setBusy(true);
    const { error: rpcError } = await supabase.rpc(rpc, args);
    setBusy(false);
    // Someone may have signed since this was opened, so what they signed is read again.
    if (rpcError) await load();
    setError(rpcError?.message ?? null);
    if (rpcError || !team) return;
    // What was sent is what shows now. Taken back, the places stay to change.
    setPicked(({ [team.team_id]: _, ...rest }) => (rpc === 'propose_team' ? rest : { ...rest, [team.team_id]: places }));
    await load();
  }

  function pick(athlete: string, place: TeamSelection) {
    if (!team) return;
    // Tapping the place an athlete has takes it off again.
    setPicked((now) => ({ ...now, [team.team_id]: { ...places, [athlete]: places[athlete] === place ? undefined : place } }));
  }

  return (
    <Screen wide>
      <ThemedText type="small" themeColor="textSecondary">
        Pick the places you propose and send them to an admin. They see names and places only. Nothing changes and
        no athlete or parent is told until an admin confirms.
      </ThemedText>
      {teams.length === 0 ? (
        <ThemedText type="small">
          {sheet.team_name} has no teams yet. Ask an admin to add one.
        </ThemedText>
      ) : null}
      {teams.length > 1 ? (
        <ChipGroup
          label="Squad or team"
          options={teams.map((t) => ({ value: t.team_id, label: t.team_name }))}
          selected={team ? [team.team_id] : []}
          onToggle={setChosen}
        />
      ) : null}
      {team ? (
        <>
          <Card>
            <ThemedText type="cardTitle">{team.team_name}</ThemedText>
            <ThemedText type="small">{count}</ThemedText>
            {status ? <StatusLine text={status} tone={proposal?.status === 'confirmed' ? 'done' : 'attention'} /> : null}
            {status ? <SelectorAnswers answers={answers} /> : null}
          </Card>
          <CardGrid>
            {list
              .filter((a) => !locked || a.place || sentReasons[a.id])
              .map((a) => (
                <Card key={a.id}>
                  {locked ? (
                    <>
                      <ThemedText type="cardTitle">{a.name ?? 'Athlete'}</ThemedText>
                      <ThemedText type="small">{options.find((p) => p.value === a.place)?.label ?? (squad ? 'Not staying' : 'Left out')}</ThemedText>
                      {sentReasons[a.id] ? (
                        <ThemedText type="small" themeColor="textSecondary">
                          Your reason, for the auditor: {sentReasons[a.id]}
                        </ThemedText>
                      ) : null}
                    </>
                  ) : (
                    <>
                      <ChipGroup
                        label={a.name ?? 'Athlete'}
                        options={options}
                        selected={a.place ? [a.place] : []}
                        onToggle={(place) => pick(a.id, place)}
                      />
                      <ThemedText type="small" themeColor="textSecondary">
                        {signed[a.id] ? signed[a.id].signed.map(signedLine).join('\n') : 'You haven’t signed a summary yet'}
                      </ThemedText>
                      {a.differs ? (
                        <>
                          <StatusLine
                            tone="attention"
                            text={a.place ? 'No other selector recommended this' : 'No other selector recommended leaving them out'}
                          />
                          <TextField
                            label={`Why, for ${a.name ?? 'this athlete'}`}
                            accessibilityLabel={`Why, for ${a.name ?? 'this athlete'}`}
                            value={a.reason}
                            onChangeText={(text) =>
                              setWritten((now) => ({ ...now, [team.team_id]: { ...now[team.team_id], [a.id]: text } }))
                            }
                            multiline
                            maxLength={REASON_MAX}
                            placeholder="For example, we need another defender"
                          />
                        </>
                      ) : null}
                    </>
                  )}
                </Card>
              ))}
          </CardGrid>
          {sheet.hidden > 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              You are the parent or guardian of {sheet.hidden === 1 ? 'an athlete' : `${sheet.hidden} athletes`} in this
              round. The admin decides their place.
            </ThemedText>
          ) : null}
          <ErrorText>{error}</ErrorText>
          {waiting && proposal ? (
            <ConfirmDelete
              title="Take back to change"
              warning="The admin and the other selectors won’t see it until you send it again, and then the selectors answer again."
              confirmTitle="Take back"
              onConfirm={() => run('take_back_team_proposal', { p_proposal_id: proposal.id })}
              busy={busy}
            />
          ) : sheet.closed ? (
            <ThemedText type="small" themeColor="textSecondary">
              This round is closed. An admin can open it again.
            </ThemedText>
          ) : list.some((a) => a.place) && toExplain > 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              Say why for {toExplain === 1 ? 'one athlete' : `${toExplain} athletes`} before you send: no other selector
              agrees with you there. The round’s auditors read your reasons. Admins, the other selectors, athletes and
              parents don’t.
            </ThemedText>
          ) : list.some((a) => a.place) ? (
            <ConfirmDelete
              main
              title="Send to an admin"
              warning={`${count}. The other selectors are asked whether they agree, once they’ve signed for everyone. Talk to each athlete before the admin confirms: ${squad ? 'those who aren’t staying leave the squad at once' : 'they see their team as soon as it’s saved'}.`}
              confirmTitle="Send now"
              onConfirm={() =>
                run('propose_team', {
                  p_round_id: round,
                  p_team_id: team.team_id,
                  p_places: toProposedPlaces(list),
                  p_reasons: list.filter((a) => a.differs).map((a) => ({ athlete_id: a.id, reason: a.reason.trim() })),
                })
              }
              busy={busy}
            />
          ) : (
            <ThemedText type="small" themeColor="textSecondary">
              Pick at least one athlete to send.
            </ThemedText>
          )}
        </>
      ) : (
        <ErrorText>{error}</ErrorText>
      )}
    </Screen>
  );
}
