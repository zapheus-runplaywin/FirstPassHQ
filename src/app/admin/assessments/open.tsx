import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';

import { FieldRow } from '@/components/columns';
import { DateField } from '@/components/date-field';
import { PeoplePicker } from '@/components/people-picker';
import { ClashCard, PhaseRoundFields, UsualDates, useRoundClashes } from '@/components/round-form';
import { Screen } from '@/components/screen';
import { StepHeader, SummaryRow } from '@/components/step-flow';
import { ThemedText } from '@/components/themed-text';
import { Button, ButtonRow, Card, ChipGroup, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import {
  datesToSave,
  nextPhaseRound,
  pickSet,
  roundNumbers,
  roundTitle,
  setLine,
  shortDate,
  shortRange,
  usualDates,
  type AdminRound,
  type SetChoice,
  type SetupPerson,
  type UsualDate,
} from '@/lib/assessments';
import type { PickablePerson } from '@/lib/people-picker';
import { supabase } from '@/lib/supabase';
import { teamLabel, useTeams } from '@/lib/use-teams';

const STEPS = ['Squad or team', 'When it runs', 'Selectors', 'Auditor', 'Check and open'];

const pickable = (person: SetupPerson): PickablePerson => ({ id: person.profile_id, name: person.name ?? 'Member' });

/**
 * Opens a selection round in short steps: who it's for and its criteria, its
 * days and usual dates, its selectors, its auditor, then a page that reads it
 * all back. Nothing is saved until Open round, which saves all of it together
 * or none (public.admin_set_up_selection_round).
 */
export default function OpenRoundScreen() {
  const teams = useTeams();
  const [step, setStep] = useState(0);
  const [rounds, setRounds] = useState<AdminRound[]>([]);
  const [teamId, setTeamId] = useState<string | null>(null);
  const [sets, setSets] = useState<{ group: string; list: SetChoice[] } | null>(null);
  const [setId, setSetId] = useState<string | null>(null);
  const [choosingSet, setChoosingSet] = useState(false);
  const [phase, setPhase] = useState<number | null>(null);
  const [roundNumber, setRoundNumber] = useState<number | null>(null);
  const [numbering, setNumbering] = useState(false);
  const [name, setName] = useState('');
  const [startsOn, setStartsOn] = useState<string | null>(null);
  const [endsOn, setEndsOn] = useState<string | null>(null);
  // What the admin changed about the usual dates; the rest follow the round's days.
  const [changed, setChanged] = useState<Record<string, Partial<UsualDate>>>({});
  const [people, setPeople] = useState<{ group: string; list: SetupPerson[] } | null>(null);
  const [selectors, setSelectors] = useState<PickablePerson[]>([]);
  const [auditors, setAuditors] = useState<PickablePerson[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Every round, so the next free phase and round number can be chosen for the admin.
  useEffect(() => {
    supabase.rpc('admin_selection_rounds').then(({ data }) => setRounds((data as AdminRound[] | null) ?? []));
  }, []);

  const clashes = useRoundClashes(teamId, startsOn, endsOn, null);
  // The last squad or team tapped, so a slow answer about another one is dropped.
  const asked = useRef<string | null>(null);

  async function chooseTeam(next: string) {
    asked.current = next;
    setTeamId(next);
    setError(null);
    setSelectors([]);
    setAuditors([]);
    setChoosingSet(false);
    setSetId(null);
    const team = teams.find((t) => t.id === next);
    const free = nextPhaseRound(rounds, next, team?.season ?? new Date().getFullYear());
    setPhase(free.phase);
    setRoundNumber(free.round);
    const [setsResult, peopleResult] = await Promise.all([
      supabase.rpc('admin_selection_round_set_choices', { p_team_id: next }),
      supabase.rpc('admin_selection_setup_people', { p_team_id: next }),
    ]);
    if (asked.current !== next) return;
    const problem = setsResult.error ?? peopleResult.error;
    if (problem) setError(problem.message);
    const list = (setsResult.data as SetChoice[] | null) ?? [];
    setSets({ group: next, list });
    setSetId(pickSet(list)?.set_id ?? null);
    setPeople({ group: next, list: (peopleResult.data as SetupPerson[] | null) ?? [] });
  }

  const group = teams.find((t) => t.id === teamId);
  const choices = sets?.group === teamId ? sets?.list : null;
  const chosenSet = choices?.find((c) => c.set_id === setId) ?? null;
  const everyone = people?.group === teamId ? (people?.list ?? []) : [];
  const starting = everyone.filter((p) => p.starts_on_panel);
  const onPanel = new Set([...starting.map((p) => p.profile_id), ...selectors.map((p) => p.id)]);
  const auditing = new Set(auditors.map((p) => p.id));
  const canSelect = everyone.filter((p) => p.can_select && !p.starts_on_panel && !auditing.has(p.profile_id));
  const canAudit = everyone.filter((p) => p.can_audit && !onPanel.has(p.profile_id));
  const auditedLast = canAudit.filter((p) => p.audited_last && p.cleared && !auditing.has(p.profile_id));
  const waiting = (list: SetupPerson[]) => list.filter((p) => !p.cleared).map((p) => p.name ?? 'Member');
  const datesValid = !!startsOn && !!endsOn && endsOn >= startsOn;
  const dates = datesValid ? usualDates(startsOn, endsOn, changed) : [];
  const titled = { name: name.trim(), phase, round_number: roundNumber };
  const title = roundTitle(titled);
  const numbers = roundNumbers(titled);

  function problemWith(at: number): string | null {
    if (at === 0) {
      if (!teamId) return 'Choose a squad or team.';
      if (!setId) return 'Choose the criteria for this round.';
      if (!name.trim() && !(phase && roundNumber)) return 'Name the round.';
    }
    if (at === 1) {
      if (!startsOn || !endsOn) return 'Choose when the round starts and ends.';
      if (endsOn < startsOn) return 'The round ends before it starts.';
      if (clashes.length > 0) return 'Choose days that don’t overlap another round.';
    }
    return null;
  }

  function moveTo(to: number) {
    const problem = to > step ? problemWith(step) : null;
    setError(problem);
    if (!problem) setStep(to);
  }

  async function open() {
    setSaving(true);
    setError(null);
    const { data, error: saveError } = await supabase.rpc('admin_set_up_selection_round', {
      p_team_id: teamId,
      p_name: name.trim(),
      p_starts_on: startsOn,
      p_ends_on: endsOn,
      p_set_id: setId,
      p_phase: phase,
      p_round_number: roundNumber,
      p_dates: datesToSave(dates),
      p_selectors: selectors.map((p) => p.id),
      p_auditors: auditors.map((p) => p.id),
    });
    setSaving(false);
    if (saveError) {
      setError(saveError.message);
      return;
    }
    router.replace({ pathname: '/admin/assessments/round', params: { id: data as string } });
  }

  const names = (list: { name: string | null }[]) => list.map((p) => p.name ?? 'Member').join(', ');
  const needCheck = (list: SetupPerson[]) =>
    waiting(list).length > 0 ? (
      <ThemedText type="small" themeColor="textSecondary">
        Can’t be added until they have a current Working With Children Check: {waiting(list).join(', ')}.
      </ThemedText>
    ) : null;

  return (
    // A new step starts at its top, whatever the last one was scrolled to.
    <Screen
      key={step}
      footer={
        <>
          <ErrorText>{error}</ErrorText>
          <ButtonRow>
            {step > 0 ? (
              <Button title="Back" variant="secondary" onPress={() => moveTo(step - 1)} disabled={saving} />
            ) : null}
            {step < STEPS.length - 1 ? (
              <Button title="Next" onPress={() => moveTo(step + 1)} />
            ) : (
              <Button title="Open round" onPress={open} busy={saving} />
            )}
          </ButtonRow>
        </>
      }>
      <StepHeader step={step + 1} of={STEPS.length} title={STEPS[step]} />

      {step === 0 ? (
        <>
          <ChipGroup
            label="Who the round is for"
            options={teams.map((t) => ({ value: t.id, label: teamLabel(t, teams) }))}
            selected={teamId ? [teamId] : []}
            onToggle={chooseTeam}
          />
          {!teamId || !choices ? null : (
            <>
              <Card style={styles.card}>
                <ThemedText type="cardTitle">Criteria</ThemedText>
                {choices.length === 0 ? (
                  <>
                    <ThemedText type="small">
                      No criteria set is for {group?.name}. Change who a set is for, or add one.
                    </ThemedText>
                    <Button
                      title="Criteria sets"
                      variant="secondary"
                      onPress={() => router.push({ pathname: '/admin/assessments', params: { tab: 'sets' } })}
                    />
                  </>
                ) : chosenSet && !choosingSet ? (
                  <>
                    <ThemedText type="small">{chosenSet.name}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {setLine(chosenSet)}. The round keeps its own copy.
                    </ThemedText>
                    {choices.length > 1 ? (
                      <Button title="Choose another" variant="secondary" onPress={() => setChoosingSet(true)} />
                    ) : null}
                  </>
                ) : (
                  <ChipGroup
                    options={choices.map((c) => ({ value: c.set_id, label: c.name }))}
                    selected={setId ? [setId] : []}
                    onToggle={(next) => {
                      setSetId(next);
                      setChoosingSet(false);
                    }}
                  />
                )}
              </Card>
              <TextField
                label="Name (optional)"
                value={name}
                onChangeText={setName}
                placeholder="Such as Trials"
                maxLength={80}
              />
              <ThemedText type="small" themeColor="textSecondary">
                Shown as {title}
                {numbers ? `, with ${numbers} in its details` : ''}
              </ThemedText>
              {numbering ? (
                <PhaseRoundFields phase={phase} round={roundNumber} onPhase={setPhase} onRound={setRoundNumber} />
              ) : (
                <Button title="Change the phase or round number" variant="secondary" onPress={() => setNumbering(true)} />
              )}
            </>
          )}
        </>
      ) : null}

      {step === 1 ? (
        <>
          <FieldRow>
            <DateField label="Starts" value={startsOn} onChange={setStartsOn} />
            <DateField label="Ends" value={endsOn} onChange={setEndsOn} />
          </FieldRow>
          <ThemedText type="small" themeColor="textSecondary">
            Selectors add observations between these days.
          </ThemedText>
          <ClashCard
            clashes={clashes}
            startsOn={startsOn}
            endsOn={endsOn}
            onMove={(from, to) => {
              setStartsOn(from);
              setEndsOn(to);
            }}
          />
          {dates.length > 0 ? (
            <>
              <ThemedText type="section">The usual dates</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Suggested from the days above. Tap one to change it or leave it out. You can add your
                own once the round is open.
              </ThemedText>
              <UsualDates
                dates={dates}
                onChange={(date, change) => setChanged((all) => ({ ...all, [date]: { ...all[date], ...change } }))}
              />
            </>
          ) : null}
        </>
      ) : null}

      {step === 2 ? (
        <>
          <ThemedText type="small">
            {starting.length > 0
              ? `${group?.name}’s coaches start as selectors: ${names(starting)}.`
              : `${group?.name} has no coach with a current Working With Children Check, so add its selectors here.`}
          </ThemedText>
          <PeoplePicker
            label="Other selectors"
            hint="Coaches, admins and guests can be selectors. Nobody can assess their own child."
            people={canSelect.filter((p) => p.cleared).map(pickable)}
            selected={selectors}
            onAdd={(p) => setSelectors((all) => [...all, p])}
            onRemove={(p) => setSelectors((all) => all.filter((x) => x.id !== p.id))}
            searchLabel="Find someone to add"
            noneChosen="Nobody else yet. You can add people later too."
          />
          {needCheck(everyone.filter((p) => p.can_select))}
        </>
      ) : null}

      {step === 3 ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            An auditor is a committee member who can read everything in this round and change nothing.
          </ThemedText>
          {auditedLast.length > 0 ? (
            <ChipGroup
              label="Audited the last round"
              options={auditedLast.map((p) => ({ value: p.profile_id, label: `+ ${p.name ?? 'Member'}` }))}
              selected={[]}
              onToggle={(id) =>
                setAuditors((all) => [...all, ...auditedLast.filter((p) => p.profile_id === id).map(pickable)])
              }
            />
          ) : null}
          <PeoplePicker
            label="Auditor"
            people={canAudit.filter((p) => p.cleared).map(pickable)}
            selected={auditors}
            onAdd={(p) => setAuditors((all) => [...all, p])}
            onRemove={(p) => setAuditors((all) => all.filter((x) => x.id !== p.id))}
            searchLabel="Find a committee member"
            noneChosen="Nobody yet. You can choose one later, and the round says so until you do."
          />
          {needCheck(canAudit)}
        </>
      ) : null}

      {step === 4 ? (
        <>
          <Card style={styles.card}>
            <SummaryRow label="Round" value={title} />
            {numbers ? <SummaryRow label="Number" value={numbers} /> : null}
            <SummaryRow label="For" value={group?.name ?? ''} />
            <SummaryRow label="Criteria" value={chosenSet?.name ?? ''} />
            <SummaryRow label="Runs" value={datesValid ? shortRange({ starts_on: startsOn, ends_on: endsOn }) : ''} />
            {dates
              .filter((d) => !d.left_out)
              .map((d) => (
                <SummaryRow key={d.title} label={shortDate(d.due_on)} value={`${d.title}${d.shared ? '' : ' (selectors only)'}`} />
              ))}
            <SummaryRow label="Selectors" value={names([...starting, ...selectors]) || 'Nobody yet'} />
            <SummaryRow label="Auditor" value={names(auditors) || 'Nobody yet'} />
          </Card>
          <ThemedText type="small" themeColor="textSecondary">
            Opening the round shows it to its selectors. Athletes, and the verified parents of those
            under 18, see its criteria and the dates that aren’t marked selectors only.
          </ThemedText>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({ card: { gap: Spacing.two } });
