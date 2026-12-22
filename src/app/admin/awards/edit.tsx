import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FormSection } from '@/components/form-section';
import { useLeaveScreen } from '@/components/list-detail';
import { MonthDateField } from '@/components/month-date-field';
import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { StepHeader, SummaryRow } from '@/components/step-flow';
import { ThemedText } from '@/components/themed-text';
import { Button, ButtonRow, ChipGroup, ConfirmDelete, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import {
  AWARD_COLUMNS,
  ballotOptions,
  dayOf,
  endOfDay,
  nextDay,
  nominationsEachOptions,
  nomineeOptions,
  notYetOpen,
  SCORE_CARD,
  scoreMaxOptions,
  startOfDay,
  voterRoleOptions,
} from '@/lib/awards';
import {
  awardMissing,
  awardStepMissing,
  awardSteps,
  awardStepTitles,
  stillNeeded,
  type AwardProblems,
} from '@/lib/award-steps';
import { formatDateString, toDateString } from '@/lib/injuries';
import { supabase } from '@/lib/supabase';
import type { Award, AwardNominees, AwardTurnout, AwardVoterRole, Team } from '@/lib/types';
import { seasonLabel, teamLabel, useTeams } from '@/lib/use-teams';

const weightOptions = ['0', '10', '20', '25', '30', '40', '50'].map((w) => ({
  value: w,
  label: w === '0' ? 'No preseason vote' : `${w}%`,
}));

const hourOptions = [
  { value: '24', label: '24 hours' },
  { value: '48', label: '2 days' },
  { value: '72', label: '3 days' },
  { value: '168', label: 'A week' },
];

type PastAward = { id: string; name: string; season: number };
type GroupName = { name: string; kind: Team['kind'] };

/**
 * Creates an award in short steps, or changes one in a single folded form
 * when opened with an id. Opened with `from`, a new award starts as a copy of
 * that award with no opening or closing date. Nothing is saved until the
 * last step.
 */
export default function EditAwardScreen() {
  const { id, from } = useLocalSearchParams<{ id?: string; from?: string }>();
  const teams = useTeams();
  const seasons = [...new Set(teams.map((t) => t.season))].sort((a, b) => b - a);

  const [loaded, setLoaded] = useState(!id && !from);
  const [pastAwards, setPastAwards] = useState<PastAward[]>([]);
  const [copiedFrom, setCopiedFrom] = useState<PastAward | null>(null);
  // The copied award's squads and teams, matched by name in the chosen season.
  const [copyGroups, setCopyGroups] = useState<GroupName[] | null>(null);
  const [appliedCopy, setAppliedCopy] = useState('');
  const [voted, setVoted] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [seasonChoice, setSeason] = useState<number | null>(null);
  // Voting opens straight away, or at the start of a chosen day.
  const [opensOnDay, setOpensOnDay] = useState(false);
  const [opensOn, setOpensOn] = useState<string | null>(null);
  // The saved opening time, shown as it is once people have voted.
  const [savedOpensAt, setSavedOpensAt] = useState<string | null>(null);
  const [closesOn, setClosesOn] = useState<string | null>(() => {
    const date = new Date();
    date.setDate(date.getDate() + 30);
    return toDateString(date);
  });
  const [clubWide, setClubWide] = useState(true);
  const [perGroup, setPerGroup] = useState(false);
  const [groupIds, setGroupIds] = useState<string[]>([]);
  const [roles, setRoles] = useState<AwardVoterRole[]>(['member']);
  const [nominees, setNominees] = useState<AwardNominees>('members');
  const [points, setPoints] = useState('1');
  // A score card's top score, when the ballot is SCORE_CARD.
  const [scoreMax, setScoreMax] = useState('10');
  // Nominations first: when they close, how many each, and whether voting
  // opens as they close or on a later day (opensOn).
  const [nominationsOn, setNominationsOn] = useState(false);
  const [nominationsCloseOn, setNominationsCloseOn] = useState<string | null>(null);
  const [nominationsEach, setNominationsEach] = useState('1');
  const [savedNominationsCloseAt, setSavedNominationsCloseAt] = useState<string | null>(null);
  const [savedScoreMax, setSavedScoreMax] = useState<number | null>(null);
  const [byMatch, setByMatch] = useState(false);
  const [hours, setHours] = useState('48');
  const [weight, setWeight] = useState('0');
  const [preseasonOn, setPreseasonOn] = useState<string | null>(() => {
    const date = new Date();
    date.setDate(date.getDate() + 14);
    return toDateString(date);
  });
  // No longer offered in the form; kept as it was on older awards.
  const [annual, setAnnual] = useState(false);
  const [candidates, setCandidates] = useState('');
  // Nominees within an age range, such as a Rising Star award: at least
  // minAge and under maxAge. Either can be empty.
  const [ageLimited, setAgeLimited] = useState(false);
  const [minAge, setMinAge] = useState('');
  const [maxAge, setMaxAge] = useState('');
  // The age is measured on a chosen day, or the day voting closes.
  const [ageOnDay, setAgeOnDay] = useState(false);
  const [ageOn, setAgeOn] = useState<string | null>(null);
  // PlayHQ games linked to each squad or team, for match awards.
  const [games, setGames] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // A new award's step, counted from 0.
  const [step, setStep] = useState(0);
  const leave = useLeaveScreen('/admin/awards');

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('fixtures')
        .select('team_id')
        .not('team_id', 'is', null)
        .not('opponent', 'is', null);
      const counts: Record<string, number> = {};
      for (const f of (data as { team_id: string }[] | null) ?? []) {
        counts[f.team_id] = (counts[f.team_id] ?? 0) + 1;
      }
      setGames(counts);
    })();
  }, []);

  // Past awards to start a new one from.
  useEffect(() => {
    if (id) return;
    (async () => {
      const { data } = await supabase
        .from('awards')
        .select('id, name, season')
        .order('season', { ascending: false })
        .order('name');
      const rows = (data as PastAward[] | null) ?? [];
      // The newest award of each name.
      setPastAwards(rows.filter((a, i) => rows.findIndex((b) => b.name === a.name) === i));
    })();
  }, [id]);

  useEffect(() => {
    const source = id ?? from;
    if (!source) return;
    (async () => {
      const [{ data }, turnout] = await Promise.all([
        supabase.from('awards').select(AWARD_COLUMNS).eq('id', source).single(),
        // Only some settings can change once anyone has voted.
        id ? supabase.rpc('award_turnout', { p_award_id: id }) : Promise.resolve({ data: [] }),
      ]);
      const award = data as Award | null;
      if (award) {
        setName(award.name);
        setDescription(award.description);
        setClubWide(award.club_wide);
        setPerGroup(award.per_group);
        // Older awards can list partners, a role that no longer exists.
        setRoles(award.voter_roles.filter((r) => voterRoleOptions.some((o) => o.value === r)));
        setNominees(award.nominees);
        setPoints(award.score_max ? SCORE_CARD : award.points.join(','));
        if (award.score_max) setScoreMax(String(award.score_max));
        setNominationsOn(award.nominations_close_at !== null);
        setNominationsEach(String(award.nominations_each));
        setByMatch(award.by_match);
        setHours(String(award.match_vote_hours));
        setWeight(String(award.preseason_weight));
        setCandidates(award.award_candidates.map((c) => c.name).join('\n'));
        setAgeLimited(award.nominee_max_age !== null || award.nominee_min_age !== null);
        setMinAge(award.nominee_min_age ? String(award.nominee_min_age) : '');
        setMaxAge(award.nominee_max_age ? String(award.nominee_max_age) : '');
        setAgeOnDay(award.nominee_age_on !== null);
        if (id) {
          setAgeOn(award.nominee_age_on);
          setSeason(award.season);
          setClosesOn(dayOf(award.closes_at));
          setNominationsCloseOn(
            award.nominations_close_at ? dayOf(award.nominations_close_at) : null,
          );
          setSavedNominationsCloseAt(award.nominations_close_at);
          setSavedScoreMax(award.score_max);
          // With nominations, voting opens as they close unless a later day was chosen.
          setOpensOnDay(
            award.opens_at !== null &&
              (award.nominations_close_at === null ||
                dayOf(award.opens_at) !== nextDay(dayOf(award.nominations_close_at))),
          );
          setOpensOn(award.opens_at ? dayOf(award.opens_at) : null);
          setSavedOpensAt(award.opens_at);
          setGroupIds(award.award_groups.map((g) => g.team_id));
          if (award.preseason_closes_at) setPreseasonOn(dayOf(award.preseason_closes_at));
          setAnnual(award.annual);
        } else {
          // A copy gets new dates, and squads and teams with the same names.
          setCopiedFrom({ id: award.id, name: award.name, season: award.season });
          setClosesOn(null);
          setPreseasonOn(null);
          setAgeOn(null);
          setGroupIds([]);
          const teamIds = award.award_groups.map((g) => g.team_id);
          const { data: groups } =
            teamIds.length > 0
              ? await supabase.from('teams').select('name, kind').in('id', teamIds)
              : { data: [] };
          setCopyGroups((groups as GroupName[] | null) ?? []);
        }
      }
      setVoted(((turnout.data as AwardTurnout[] | null) ?? []).some((r) => r.ballots > 0));
      setLoaded(true);
    })();
  }, [id, from]);

  const season = seasonChoice ?? seasons[0] ?? new Date().getFullYear();
  const seasonGroups = teams.filter((t) => t.season === season);
  const locked = voted;
  const copyMatches = seasonGroups.filter((t) =>
    copyGroups?.some((g) => g.name === t.name && g.kind === t.kind),
  );
  const missingGroups = (copyGroups?.length ?? 0) - copyMatches.length;

  // Pick the copied award's squads and teams in whichever season is chosen.
  const copyKey = copyGroups ? `${copiedFrom?.id}:${copyMatches.map((t) => t.id).join(',')}` : '';
  if (copyKey !== appliedCopy) {
    setAppliedCopy(copyKey);
    if (copyGroups) setGroupIds(copyMatches.map((t) => t.id));
  }

  function toggleRole(role: AwardVoterRole) {
    if (role === 'member') {
      setRoles(['member']);
      return;
    }
    setRoles((current) => {
      const without = current.filter((r) => r !== 'member');
      return without.includes(role) ? without.filter((r) => r !== role) : [...without, role];
    });
  }

  // Match votes and a preseason vote only apply to an award with a winner
  // for each squad or team; switching back to one winner turns them off.
  const matchVoting = !clubWide && perGroup && byMatch;
  // Score cards are for awards with a winner for each squad or team.
  const scoreCard = points === SCORE_CARD && !clubWide && perGroup;
  // When voting opens: as nominations close, on a chosen day, or when saved.
  const opensAt = nominationsOn
    ? opensOnDay
      ? opensOn && startOfDay(opensOn)
      : nominationsCloseOn && startOfDay(nextDay(nominationsCloseOn))
    : opensOnDay && opensOn
      ? startOfDay(opensOn)
      : null;

  async function save() {
    if (!closesOn) return;
    setSaving(true);
    setError(null);
    const { data, error: saveError } = await supabase.rpc('admin_save_award', {
      p_id: id ?? null,
      p_season: season,
      p_name: name,
      p_description: description,
      p_closes_at: endOfDay(closesOn),
      p_club_wide: clubWide,
      p_per_group: !clubWide && perGroup,
      p_voter_roles: roles,
      p_nominees: nominees,
      p_points: points === SCORE_CARD ? [1] : points.split(',').map(Number),
      p_by_match: matchVoting,
      p_match_vote_hours: Number(hours),
      p_preseason_weight: matchVoting ? Number(weight) : 0,
      p_preseason_closes_at:
        matchVoting && weight !== '0' && preseasonOn ? endOfDay(preseasonOn) : null,
      p_annual: annual,
      p_group_ids: clubWide ? [] : groupIds,
      p_candidates:
        nominees === 'listed'
          ? candidates
              .split('\n')
              .map((c) => c.trim())
              .filter(Boolean)
          : [],
    });
    if (saveError) {
      setSaving(false);
      setError(saveError.message);
      return;
    }
    if (!locked) {
      // Score cards and nominations are only sent when on, or to turn them off.
      if (scoreCard || savedScoreMax !== null) {
        const { error: scoresError } = await supabase.rpc('admin_set_award_scores', {
          p_award_id: data as string,
          p_score_max: scoreCard ? Number(scoreMax) : null,
        });
        if (scoresError) {
          setSaving(false);
          setError(scoresError.message);
          return;
        }
      }
      const { error: opensError } =
        nominationsOn || savedNominationsCloseAt !== null
          ? await supabase.rpc('admin_set_award_nominations', {
              p_award_id: data as string,
              p_close_at: nominationsOn && nominationsCloseOn ? endOfDay(nominationsCloseOn) : null,
              p_each: Number(nominationsEach),
              p_opens_at: opensAt || null,
            })
          : await supabase.rpc('admin_set_award_opens', {
              p_award_id: data as string,
              p_opens_at: opensAt || null,
            });
      if (opensError) {
        setSaving(false);
        setError(opensError.message);
        return;
      }
      const limited = ageLimited && nominees !== 'listed';
      const { error: ageError } = await supabase.rpc('admin_set_award_ages', {
        p_award_id: data as string,
        p_min_age: limited && minAge ? Number(minAge) : null,
        p_max_age: limited && maxAge ? Number(maxAge) : null,
        p_age_on: limited && ageOnDay ? ageOn : null,
      });
      if (ageError) {
        setSaving(false);
        setError(ageError.message);
        return;
      }
    }
    setSaving(false);
    router.replace({ pathname: '/admin/awards/[id]', params: { id: data as string } });
  }

  async function remove() {
    if (!id) return;
    setDeleting(true);
    const { error: deleteError } = await supabase.rpc('admin_delete_award', { p_id: id });
    setDeleting(false);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    router.dismissTo('/admin/awards');
  }

  if (!loaded) return <Screen>{null}</Screen>;

  const needsPreseasonDate = matchVoting && weight !== '0' && !preseasonOn;
  const ageOk = (value: string) => value === '' || (Number(value) >= 1 && Number(value) <= 99);
  const ageRestricted = ageLimited && nominees !== 'listed';
  const ageProblem = !ageRestricted
    ? null
    : !minAge && !maxAge
      ? 'enter a minimum or maximum age'
      : !ageOk(minAge) || !ageOk(maxAge)
        ? 'ages must be 1 to 99'
        : minAge && maxAge && Number(minAge) >= Number(maxAge)
          ? 'the minimum age must be below the maximum'
          : ageOnDay && !ageOn
            ? 'choose the day ages are measured on'
            : null;
  // Dates are "2026-10-07" strings, so they compare as text.
  const opensProblem =
    locked || !opensOnDay
      ? null
      : !opensOn
        ? 'the day voting opens'
        : closesOn && opensOn > closesOn
          ? 'an opening day on or before the closing day'
          : matchVoting && weight !== '0' && preseasonOn && opensOn > preseasonOn
            ? 'an opening day on or before the preseason vote closes'
            : null;
  const nominationsProblem =
    locked || !nominationsOn
      ? null
      : !nominationsCloseOn
        ? 'when nominations close'
        : closesOn && nominationsCloseOn >= closesOn
          ? 'nominations closing before voting closes'
          : opensOnDay && opensOn && opensOn <= nominationsCloseOn
            ? 'a voting day after nominations close'
            : null;
  const problems: AwardProblems = {
    name: !name.trim(),
    closingDay: !closesOn,
    opening: opensProblem,
    nominations: nominationsProblem,
    roles: roles.length === 0,
    groups: !clubWide && groupIds.length === 0,
    listedNames: nominees === 'listed' && !candidates.trim(),
    preseasonDate: needsPreseasonDate,
    ages: ageProblem,
  };
  const missing = awardMissing(problems);
  const canSave = missing.length === 0;

  const chosenGroups = seasonGroups.filter((t) => groupIds.includes(t.id));
  const groupNames = chosenGroups.map((t) => teamLabel(t, teams));
  const roleLabel = roles.includes('member')
    ? 'Every member'
    : roles.map((r) => voterRoleOptions.find((o) => o.value === r)?.label ?? r).join(', ') ||
      'No roles yet';
  const votersSummary = clubWide
    ? `${roleLabel} across the club`
    : `${roleLabel} in ${groupNames.join(', ') || 'no squads or teams yet'}${perGroup ? ' · a winner for each' : ''}`;
  const listed = candidates
    .split('\n')
    .map((c) => c.trim())
    .filter(Boolean);
  const nomineesSummary =
    nominees === 'listed'
      ? listed.length > 0
        ? `${listed.length} listed ${listed.length === 1 ? 'name' : 'names'}`
        : 'Names you list: none yet'
      : (nomineeOptions.find((o) => o.value === nominees)?.label ?? nominees);
  const nominationsSummary = nominationsOn
    ? `nominations first, ${nominationsEachOptions.find((o) => o.value === nominationsEach)?.label.toLowerCase() ?? nominationsEach} each`
    : null;
  const ageDay = ageOnDay && ageOn ? formatDateString(ageOn) : 'the day voting closes';
  const ageSummary = !ageRestricted
    ? 'Any age'
    : ageProblem
      ? `Not finished: ${ageProblem}`
      : minAge && maxAge
        ? `Aged ${minAge} to ${Number(maxAge) - 1} on ${ageDay}`
        : minAge
          ? `Aged ${minAge} or over on ${ageDay}`
          : `Under ${maxAge} on ${ageDay}`;
  const unlinked = matchVoting ? chosenGroups.filter((t) => !games[t.id]) : [];
  const ballotSummary = unlinked.length
    ? `No PlayHQ games linked to ${unlinked.map((t) => teamLabel(t, teams)).join(', ')}`
    : [
        scoreCard
          ? `Score card, 0 to ${scoreMax}`
          : (ballotOptions.find((o) => o.value === points)?.label ?? points),
        matchVoting ? 'after every match' : 'once, before it closes',
        matchVoting && weight !== '0' ? `preseason ${weight}%` : null,
      ]
        .filter(Boolean)
        .join(' · ');
  const nominationsDates = !nominationsOn
    ? null
    : locked
      ? savedNominationsCloseAt
        ? `nominations closed ${formatDateString(dayOf(savedNominationsCloseAt))}`
        : null
      : nominationsCloseOn
        ? `nominations close ${formatDateString(nominationsCloseOn)}`
        : 'nominations closing day not chosen';
  const opensSummary = locked
    ? savedOpensAt
      ? `opened ${formatDateString(dayOf(savedOpensAt))}`
      : null
    : nominationsOn && !opensOnDay
      ? 'voting opens as nominations close'
      : opensOnDay
      ? opensOn
        ? `${notYetOpen(startOfDay(opensOn)) ? 'opens' : 'opened'} ${formatDateString(opensOn)}`
        : 'opening day not chosen'
      : 'opens when saved';
  const datesSummary = [
    seasonLabel(season),
    nominationsDates,
    opensSummary,
    closesOn ? `closes ${formatDateString(closesOn)}` : 'closing date not chosen',
  ]
    .filter(Boolean)
    .join(' · ');

  // Each part of the form, shown one to a step for a new award and folded
  // into one screen when changing an award.
  const startFields = (
    <>
      {!id && pastAwards.length > 0 ? (
        <ChipGroup
          label="Start from a past award"
          options={pastAwards.map((a) => ({ value: a.id, label: a.name }))}
          selected={copiedFrom ? [copiedFrom.id] : []}
          onToggle={(value) => router.setParams({ from: value })}
        />
      ) : null}
      {copiedFrom ? (
        <ThemedText type="small" themeColor="textSecondary">
          Copied from {copiedFrom.name} ({seasonLabel(copiedFrom.season)}). Choose when voting opens
          and closes, and check the rest before saving.
          {missingGroups > 0
            ? ` ${missingGroups} ${missingGroups === 1 ? 'squad or team has' : 'squads or teams have'} no match by name in ${seasonLabel(season)}.`
            : ''}
        </ThemedText>
      ) : null}
    </>
  );
  const nameFields = (
    <>
      <TextField
        label="Name"
        value={name}
        onChangeText={setName}
        placeholder="Volunteer of the year"
        maxLength={100}
      />
      <TextField
        label="Description"
        value={description}
        onChangeText={setDescription}
        placeholder="What voters should think about"
        multiline
        maxLength={1000}
      />
    </>
  );
  const dateFields = (
    <>
      {/* A new award chooses its season on the first step, before its squads and teams. */}
      {id && !locked && seasons.length > 1 ? (
        <ChipGroup
          label="Season"
          options={seasons.map((s) => ({
            value: String(s),
            label: seasonLabel(s),
          }))}
          selected={[String(season)]}
          onToggle={(value) => {
            setSeason(Number(value));
            setGroupIds([]);
          }}
        />
      ) : null}
      {!locked ? (
        <>
          {nominationsOn ? (
            <>
              <MonthDateField
                label="Nominations close"
                value={nominationsCloseOn}
                onChange={setNominationsCloseOn}
              />
              <ThemedText type="small" themeColor="textSecondary">
                Nominations open when you save and close at the end of that day.
              </ThemedText>
            </>
          ) : null}
          <ChipGroup
            label="Voting opens"
            options={[
              nominationsOn
                ? { value: 'now', label: 'When nominations close' }
                : { value: 'now', label: 'When I save' },
              { value: 'day', label: 'On a day I choose' },
            ]}
            selected={[opensOnDay ? 'day' : 'now']}
            onToggle={(value) => setOpensOnDay(value === 'day')}
          />
          {opensOnDay ? (
            <MonthDateField label="Voting opens on" value={opensOn} onChange={setOpensOn} />
          ) : null}
          <ThemedText type="small" themeColor="textSecondary">
            {opensOnDay
              ? 'Voting opens at the start of that day. Until then members don’t see the award, and the app refuses any vote.'
              : nominationsOn
                ? 'Voting opens the day after nominations close, with everyone nominated on the ballot.'
                : 'Members can vote as soon as you save.'}
          </ThemedText>
        </>
      ) : null}
      <MonthDateField label="Voting closes" value={closesOn} onChange={setClosesOn} />
    </>
  );
  const voterFields = (
    <>
      {!locked ? (
        <>
          <ChipGroup
            label="Who votes"
            options={[
              { value: 'club', label: 'The whole club' },
              { value: 'groups', label: 'Chosen squads and teams' },
            ]}
            selected={[clubWide ? 'club' : 'groups']}
            onToggle={(value) => setClubWide(value === 'club')}
          />
          {!clubWide ? (
            <>
              <ChipGroup
                label="Squads and teams"
                options={seasonGroups.map((t) => ({
                  value: t.id,
                  label: teamLabel(t, teams),
                }))}
                selected={groupIds}
                onToggle={(value) =>
                  setGroupIds((current) =>
                    current.includes(value)
                      ? current.filter((g) => g !== value)
                      : [...current, value],
                  )
                }
              />
              <ChipGroup
                label="Winners"
                options={[
                  { value: 'one', label: 'One winner' },
                  { value: 'each', label: 'A winner for each' },
                ]}
                selected={[perGroup ? 'each' : 'one']}
                onToggle={(value) => setPerGroup(value === 'each')}
              />
            </>
          ) : null}
          <ChipGroup
            label="Roles that vote"
            options={voterRoleOptions}
            selected={roles}
            onToggle={toggleRole}
          />
          <ThemedText type="small" themeColor="textSecondary">
            Athletes, coaches and managers vote in the squads and teams they’re in. Parents and
            guardians don’t vote. Committee and admins vote wherever they are.
          </ThemedText>
        </>
      ) : null}
    </>
  );
  const nominationFields = !locked ? (
    <>
      <ChipGroup
        label="Nominations"
        options={[
          { value: 'off', label: 'No, straight to the vote' },
          { value: 'on', label: 'Nominations first' },
        ]}
        selected={[nominationsOn ? 'on' : 'off']}
        onToggle={(value) => setNominationsOn(value === 'on')}
      />
      {nominationsOn ? (
        <>
          <ChipGroup
            label="Each voter nominates"
            options={nominationsEachOptions}
            selected={[nominationsEach]}
            onToggle={setNominationsEach}
          />
          <ThemedText type="small" themeColor="textSecondary">
            The people who vote nominate first, never themselves. Adults can add a reason; under
            18s pick names only. Everyone nominated goes on the ballot unless you take them off
            before voting opens. Only admins see nominations, never who made them.
          </ThemedText>
        </>
      ) : null}
    </>
  ) : null;
  const nomineeFields = (
    <>
      {!locked || nominees === 'listed' ? (
        <>
          {!locked ? (
            <ChipGroup
              label="Who can be voted for"
              options={nomineeOptions}
              selected={[nominees]}
              onToggle={setNominees}
            />
          ) : null}
          {nominees === 'listed' ? (
            <TextField
              label="Names, one per line"
              value={candidates}
              onChangeText={setCandidates}
              placeholder={'Jo Smith\nSam Lee'}
              multiline
            />
          ) : null}
        </>
      ) : null}
      {nominationFields}
    </>
  );
  const ageFields = (
    <>
      {!locked ? (
        <>
          <ChipGroup
            label="Nominee age"
            options={[
              { value: 'any', label: 'Any age' },
              { value: 'limited', label: 'Set ages' },
            ]}
            selected={[ageLimited ? 'limited' : 'any']}
            onToggle={(value) => setAgeLimited(value === 'limited')}
          />
          {ageLimited ? (
            <>
              <View style={styles.row}>
                <View style={styles.flex}>
                  <TextField
                    label="Minimum age"
                    value={minAge}
                    onChangeText={(text) => setMinAge(text.replace(/\D/g, ''))}
                    placeholder="e.g. 16"
                    keyboardType="number-pad"
                    maxLength={2}
                  />
                </View>
                <View style={styles.flex}>
                  <TextField
                    label="Must be under"
                    value={maxAge}
                    onChangeText={(text) => setMaxAge(text.replace(/\D/g, ''))}
                    placeholder="e.g. 21"
                    keyboardType="number-pad"
                    maxLength={2}
                  />
                </View>
              </View>
              <ThemedText type="small" themeColor="textSecondary">
                Set either or both to match the committee’s definition of the award. For example,
                minimum 16 and under 21 means aged 16 to 20.
              </ThemedText>
              <ChipGroup
                label="Age on"
                options={[
                  { value: 'close', label: 'The day voting closes' },
                  { value: 'day', label: 'A day I choose' },
                ]}
                selected={[ageOnDay ? 'day' : 'close']}
                onToggle={(value) => setAgeOnDay(value === 'day')}
              />
              {ageOnDay ? (
                <MonthDateField label="Age measured on" value={ageOn} onChange={setAgeOn} />
              ) : null}
              <ThemedText type="small" themeColor="textSecondary">
                Only people with a date of birth can be voted for. The award’s page shows how many
                don’t have one yet.
              </ThemedText>
            </>
          ) : null}
        </>
      ) : null}
    </>
  );
  const ballotFields = (
    <>
      {!locked || matchVoting ? (
        <>
          {!locked ? (
            <>
              <ChipGroup
                label="Ballot"
                options={
                  !clubWide && perGroup
                    ? [...ballotOptions, { value: SCORE_CARD, label: 'Score card' }]
                    : ballotOptions
                }
                selected={[points === SCORE_CARD && !scoreCard ? '1' : points]}
                onToggle={setPoints}
              />
              {scoreCard ? (
                <>
                  <ChipGroup
                    label="Scores"
                    options={scoreMaxOptions}
                    selected={[scoreMax]}
                    onToggle={setScoreMax}
                  />
                  <ThemedText type="small" themeColor="textSecondary">
                    Each voter scores everyone in the squad or team, and can skip anyone who
                    didn’t play. The highest total wins.
                  </ThemedText>
                </>
              ) : null}
            </>
          ) : null}
          {!clubWide && perGroup && !locked ? (
            <ChipGroup
              label="When people vote"
              options={[
                { value: 'once', label: 'Once, before it closes' },
                { value: 'match', label: 'After every match' },
              ]}
              selected={[byMatch ? 'match' : 'once']}
              onToggle={(value) => setByMatch(value === 'match')}
            />
          ) : null}
          {matchVoting ? (
            <>
              <ChipGroup
                label="Match votes stay open for"
                options={hourOptions}
                selected={[hours]}
                onToggle={setHours}
              />
              <ThemedText type="small" themeColor="textSecondary">
                Votes open when the match starts
                {opensOnDay ? ', for matches from the day voting opens' : ''}. Matches come from the
                PlayHQ fixtures linked to each squad or team under Fixtures.
              </ThemedText>
              {chosenGroups.map((t) => (
                <StatusLine
                  key={t.id}
                  tone={games[t.id] ? 'quiet' : 'attention'}
                  text={
                    games[t.id]
                      ? `${teamLabel(t, teams)}: ${games[t.id]} ${games[t.id] === 1 ? 'game' : 'games'} from PlayHQ.`
                      : `${teamLabel(t, teams)}: no PlayHQ games are linked, so no match votes will open. Link it under Fixtures, or choose the ${t.kind === 'squad' ? 'team' : 'squad'} its games are linked to.`
                  }
                />
              ))}
              {!locked ? (
                <ChipGroup
                  label="Preseason share of the result"
                  options={weightOptions}
                  selected={[weight]}
                  onToggle={setWeight}
                />
              ) : null}
              {weight !== '0' ? (
                <>
                  <ThemedText type="small" themeColor="textSecondary">
                    Voters get one preseason ballot. The result is {weight}% the share of preseason
                    points and {100 - Number(weight)}% the share of match points.
                  </ThemedText>
                  <MonthDateField
                    label="Preseason vote closes"
                    value={preseasonOn}
                    onChange={setPreseasonOn}
                  />
                </>
              ) : null}
            </>
          ) : null}
        </>
      ) : null}
    </>
  );

  if (!id) {
    const current = awardSteps[step];
    const stepMissing = awardStepMissing(problems)[current];
    return (
      // A new step starts at its top, whatever the last one was scrolled to.
      <Screen
        key={current}
        footer={
          <>
            <ErrorText>{error}</ErrorText>
            {stepMissing.length > 0 ? (
              <ThemedText type="small" themeColor="textSecondary">
                {stillNeeded(stepMissing)}
              </ThemedText>
            ) : null}
            <ButtonRow>
              <Button
                title="Back"
                variant="secondary"
                onPress={step === 0 ? leave : () => setStep(step - 1)}
                disabled={saving}
              />
              {current === 'confirm' ? (
                <Button title="Save award" onPress={save} busy={saving} disabled={!canSave} />
              ) : (
                <Button
                  title="Next"
                  onPress={() => setStep(step + 1)}
                  disabled={stepMissing.length > 0}
                />
              )}
            </ButtonRow>
          </>
        }>
        <Stack.Screen options={{ title: 'New award' }} />
        <StepHeader step={step + 1} of={awardSteps.length} title={awardStepTitles[current]} />
        {current === 'award' ? (
          <>
            {startFields}
            {nameFields}
            {seasons.length > 1 ? (
              <ChipGroup
                label="Season"
                options={seasons.map((s) => ({
                  value: String(s),
                  label: seasonLabel(s),
                }))}
                selected={[String(season)]}
                onToggle={(value) => {
                  setSeason(Number(value));
                  setGroupIds([]);
                }}
              />
            ) : null}
          </>
        ) : null}
        {current === 'voters' ? voterFields : null}
        {current === 'nominees' ? (
          <>
            {nomineeFields}
            {nominees !== 'listed' ? ageFields : null}
          </>
        ) : null}
        {current === 'ballot' ? ballotFields : null}
        {current === 'dates' ? dateFields : null}
        {current === 'confirm' ? (
          <>
            <View style={styles.summary}>
              <SummaryRow label="Award" value={name.trim() || 'No name yet'} />
              {description.trim() ? (
                <SummaryRow label="Description" value={description.trim()} />
              ) : null}
              <SummaryRow label="Voters" value={votersSummary} />
              <SummaryRow
                label="Nominees"
                value={[nomineesSummary, nominationsSummary].filter(Boolean).join(' · ')}
              />
              {nominees !== 'listed' ? <SummaryRow label="Nominee age" value={ageSummary} /> : null}
              <SummaryRow label="Ballot" value={ballotSummary} />
              <SummaryRow label="Dates" value={datesSummary} />
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              {nominationsOn
                ? 'Nothing is saved until you tap Save award. Members can nominate as soon as you do.'
                : opensOnDay && opensOn
                  ? `Nothing is saved until you tap Save award. Members see the award and can vote from the start of ${formatDateString(opensOn)}.`
                  : 'Nothing is saved until you tap Save award. Members can vote as soon as you do.'}
            </ThemedText>
          </>
        ) : null}
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        <>
          <ErrorText>{error}</ErrorText>
          {!canSave ? (
            <ThemedText type="small" themeColor="textSecondary">
              {stillNeeded(missing)}
            </ThemedText>
          ) : null}
          <Button title="Save award" onPress={save} busy={saving} disabled={!canSave} />
        </>
      }>
      <Stack.Screen options={{ title: 'Edit award' }} />
      {locked ? (
        <ThemedText type="small" themeColor="textSecondary">
          People have voted, so only the name, description, closing dates, match voting window and
          listed names can change. The day voting opened stays as it is.
        </ThemedText>
      ) : null}

      {nameFields}

      <FormSection
        title="Season and voting dates"
        summary={datesSummary}
        attention={!closesOn || !!opensProblem || !!nominationsProblem}
        initiallyOpen={!closesOn || !!opensProblem || !!nominationsProblem}>
        {dateFields}
      </FormSection>

      <FormSection title="Voters" summary={votersSummary}>
        {!locked ? voterFields : null}
      </FormSection>

      <FormSection
        title="Nominees"
        summary={[nomineesSummary, nominationsSummary].filter(Boolean).join(' · ')}
        attention={nominees === 'listed' && listed.length === 0}>
        {!locked || nominees === 'listed' ? nomineeFields : null}
      </FormSection>

      {nominees !== 'listed' ? (
        <FormSection
          title="Age restricted"
          summary={ageSummary}
          attention={!!ageProblem}
          initiallyOpen={!!ageProblem}>
          {!locked ? ageFields : null}
        </FormSection>
      ) : null}

      <FormSection
        title="Ballot"
        summary={ballotSummary}
        attention={unlinked.length > 0 || needsPreseasonDate}
        initiallyOpen={unlinked.length > 0 || needsPreseasonDate}>
        {!locked || matchVoting ? ballotFields : null}
      </FormSection>

      {!voted ? (
        <ConfirmDelete
          title="Remove award"
          warning="Nobody has voted yet, so nothing else is lost."
          confirmTitle="Remove award"
          onConfirm={remove}
          busy={deleting}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: {
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  flex: {
    flex: 1,
  },
});
