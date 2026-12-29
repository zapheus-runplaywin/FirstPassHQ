import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CardGrid, FieldRow } from '@/components/columns';
import { DateField } from '@/components/date-field';
import { ClashCard, PhaseRoundFields, useRoundClashes } from '@/components/round-form';
import { RoundFindings } from '@/components/round-findings';
import { AddGuestSelector, SelectorModeStart } from '@/components/selector-mode-start';
import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ChipGroup, ErrorText, PressableCard, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  MAX_MILESTONES,
  closeRoundLine,
  auditorNotes,
  isIndependentChoice,
  phaseLabel,
  isOverdue,
  milestoneLine,
  panelNotes,
  roundCriteriaLine,
  roundNumbers,
  roundTitle,
  stillToDo,
  roundDeleteLine,
  roundDeleteState,
  type AdminRound,
  type AuditorChoice,
  type RoundAuditor,
  type Milestone,
  type PanelChoice,
  type SetChoice,
} from '@/lib/assessments';
import { clubToday } from '@/lib/club-time';
import { formatDateString } from '@/lib/injuries';
import type { RoundFinding } from '@/lib/selection-findings';
import { supabase } from '@/lib/supabase';
import { teamLabel, useTeams } from '@/lib/use-teams';

/**
 * A selection round, in short tabs: its dates, its panel, its auditors, its reports, and Edit (name,
 * description, dates, squad or team, criteria, closing and deleting).
 * The panel is the only way to read a round's assessments, so every change
 * to it is kept and shown here.
 */
export default function AdminRoundScreen() {
  const { id, tab: openAt } = useLocalSearchParams<{ id: string; tab?: string }>();
  const teams = useTeams();
  const theme = useTheme();
  const [round, setRound] = useState<AdminRound | null>(null);
  const [dates, setDates] = useState<Milestone[]>([]);
  const [choices, setChoices] = useState<PanelChoice[] | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [teamId, setTeamId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  // Why closing the round is asked twice: athletes with no feedback yet.
  const [closing, setClosing] = useState<string | null>(null);
  const [startsOn, setStartsOn] = useState<string | null>(null);
  const [endsOn, setEndsOn] = useState<string | null>(null);
  const [filled, setFilled] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [tab, setTab] = useState<'dates' | 'panel' | 'auditors' | 'reports' | 'edit'>(openAt === 'auditors' ? 'auditors' : 'dates');
  const [findings, setFindings] = useState<RoundFinding[]>([]);
  const [auditors, setAuditors] = useState<RoundAuditor[]>([]);
  const [auditorChoices, setAuditorChoices] = useState<AuditorChoice[] | null>(null);
  const [loadedSets, setLoadedSets] = useState<{ group: string; list: SetChoice[] } | null>(null);
  const [choosingSet, setChoosingSet] = useState(false);
  const [phase, setPhase] = useState<number | null>(null);
  const [roundNumber, setRoundNumber] = useState<number | null>(null);

  // The same athletes can't be in two rounds at once: check as the dates, or the squad or team, change.
  const clashes = useRoundClashes(teamId ?? round?.team_id ?? null, startsOn, endsOn, id);

  // The sets that fit the round's group.
  const groupId = round?.team_id;
  useEffect(() => {
    if (!groupId) return;
    let live = true;
    supabase.rpc('admin_selection_round_set_choices', { p_team_id: groupId }).then(({ data, error: setsError }) => {
      if (!live) return;
      if (setsError) setError(setsError.message);
      const list = (data as SetChoice[] | null) ?? [];
      setLoadedSets({ group: groupId, list });
      setChoosingSet(false);
    });
    return () => {
      live = false;
    };
  }, [groupId]);

  /** Each part of a round is its own tab, so a message about one doesn't follow to the next. */
  function openTab(next: typeof tab) {
    setTab(next);
    setError(null);
    setNotice(null);
    setConfirmDelete(false);
    setClosing(null);
  }

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase.rpc('admin_selection_rounds');
    if (loadError) {
      setError(loadError.message);
      setLoaded(true);
      return;
    }
    const found = ((data as AdminRound[] | null) ?? []).find((r) => r.id === id) ?? null;
    const { data: dateRows } = found
      ? await supabase.rpc('admin_selection_milestones', { p_round_id: id })
      : { data: null };
    const { data: auditorRows } = found
      ? await supabase.rpc('admin_selection_auditors', { p_round_id: id })
      : { data: null };
    // What the auditors signed; an older database has none.
    const { data: findingRows } = found
      ? await supabase.rpc('selection_round_findings_list', { p_round_id: id })
      : { data: null };
    setFindings((findingRows as RoundFinding[] | null) ?? []);
    setAuditors((auditorRows as RoundAuditor[] | null) ?? []);
    setDates((dateRows as Milestone[] | null) ?? []);
    setRound(found);
    setLoaded(true);
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // Fill the form once, from the round as saved.
  if (round && !filled) {
    setFilled(true);
    setName(round.name === phaseLabel(round) ? '' : round.name);
    setDescription(round.description ?? '');
    setPhase(round.phase ?? null);
    setRoundNumber(round.round_number ?? null);
    setStartsOn(round.starts_on);
    setEndsOn(round.ends_on);
  }

  async function save() {
    const missing = [
      !name.trim() && !(phase && roundNumber) && 'a name',
      !startsOn && 'a start date',
      !endsOn && 'an end date',
    ].filter(Boolean);
    if (missing.length > 0) {
      setError(`Choose ${missing.join(', ')}.`);
      return;
    }
    if (startsOn && endsOn && endsOn < startsOn) {
      setError('The round ends before it starts.');
      return;
    }
    setSaving(true);
    setError(null);
    setNotice(null);
    const { error: saveError } = await supabase.rpc('admin_save_selection_round', {
      p_round_id: id,
      p_name: name,
      p_starts_on: startsOn,
      p_ends_on: endsOn,
      p_phase: phase,
      p_round_number: roundNumber,
      p_description: description,
      // Null keeps the squad or team.
      p_team_id: teamId && teamId !== round?.team_id ? teamId : null,
    });
    setSaving(false);
    if (saveError) {
      setError(saveError.message);
      return;
    }
    setNotice('Saved.');
    setTeamId(null);
    await load();
  }

  /** Deletes a round nothing has been written in, then goes back to the list. */
  async function deleteRound() {
    setBusy(true);
    setError(null);
    const { error: deleteError } = await supabase.rpc('admin_delete_selection_round', { p_round_id: id });
    setBusy(false);
    if (deleteError) {
      setConfirmDelete(false);
      setError(deleteError.message);
      return;
    }
    router.back();
  }

  /** Runs one change to the round or its panel, then shows it as saved. */
  async function change(fn: string, args: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    setNotice(null);
    const { error: changeError } = await supabase.rpc(fn, { p_round_id: id, ...args });
    setBusy(false);
    if (changeError) {
      setError(changeError.message);
      return;
    }
    setChoices(null);
    setAuditorChoices(null);
    setChoosingSet(false);
    setClosing(null);
    await load();
  }

  /** Closes the round, asking first when athletes have had no feedback: it can't be shared afterwards. */
  async function closeRound() {
    setBusy(true);
    setError(null);
    const { data } = await supabase.rpc('admin_selection_round_not_told', { p_round_id: id }).maybeSingle();
    setBusy(false);
    const counts = (data as { athletes: number; not_told: number } | null) ?? null;
    if (counts?.not_told === 0) await change('admin_close_selection_round', { p_closed: true });
    else setClosing(closeRoundLine(counts));
  }

  async function showAuditorChoices() {
    const { data, error: loadError } = await supabase.rpc('admin_selection_auditor_choices', { p_round_id: id });
    if (loadError) {
      setError(loadError.message);
      return;
    }
    setAuditorChoices((data as AuditorChoice[] | null) ?? []);
  }

  async function showChoices() {
    const { data, error: loadError } = await supabase.rpc('admin_selection_panel_choices', { p_round_id: id });
    if (loadError) {
      setError(loadError.message);
      return;
    }
    setChoices((data as PanelChoice[] | null) ?? []);
  }

  if (!loaded) return <Screen>{null}</Screen>;
  if (!round) {
    return (
      <Screen>
        <ErrorText>{error ?? 'This round can’t be found.'}</ErrorText>
      </Screen>
    );
  }

  const onPanel = round.panel.filter((m) => !m.removed_at) ?? [];
  const left = round.panel.filter((m) => m.removed_at) ?? [];
  const auditing = auditors.filter((a) => !a.removed_at);
  const pastAuditors = auditors.filter((a) => a.removed_at);
  const auditorChoice = (person: AuditorChoice) =>
    person.on_panel ? (
      <ThemedText key={person.profile_id} type="small" themeColor="textSecondary">
        {person.name ?? 'Member'}: one of this round’s selectors
      </ThemedText>
    ) : !person.cleared ? (
      <ThemedText key={person.profile_id} type="small" themeColor="textSecondary">
        {person.name ?? 'Member'}: needs a current Working With Children Check first
      </ThemedText>
    ) : (
      <Button
        key={person.profile_id}
        title={`Add ${person.name ?? 'Member'}`}
        variant="secondary"
        busy={busy}
        onPress={() => change('admin_add_selection_auditor', { p_profile_id: person.profile_id })}
      />
    );
  const today = clubToday();
  const deleteState = roundDeleteState(round);
  const standing = dates.filter((m) => !m.removed_at);
  const takenOff = dates.filter((m) => m.removed_at);

  const label = phase && roundNumber ? `Phase ${phase}, Round ${roundNumber}` : null;
  const form = (
    <>
      <PhaseRoundFields phase={phase} round={roundNumber} onPhase={setPhase} onRound={setRoundNumber} />
      <TextField
        label="Name"
        value={name}
        onChangeText={setName}
        placeholder="Such as Trials"
        maxLength={80}
      />
      {label ? (
        <ThemedText type="small" themeColor="textSecondary">
          Shown as {label}
          {name.trim() ? ` · ${name.trim()}` : ''}
        </ThemedText>
      ) : null}
      <TextField
        label="Description (optional)"
        value={description}
        onChangeText={setDescription}
        placeholder="Such as where and what to bring"
        maxLength={500}
        multiline
      />
      <FieldRow>
        <DateField label="Starts" value={startsOn} onChange={setStartsOn} />
        <DateField label="Ends" value={endsOn} onChange={setEndsOn} />
      </FieldRow>
      <ClashCard
        clashes={clashes}
        startsOn={startsOn}
        endsOn={endsOn}
        onMove={(from, to) => {
          setStartsOn(from);
          setEndsOn(to);
        }}
      />
      <ErrorText>{error}</ErrorText>
      {notice ? <ThemedText type="small">{notice}</ThemedText> : null}
      <Button title="Save" onPress={save} busy={saving} disabled={clashes.length > 0} />
    </>
  );

  const sets = groupId && loadedSets?.group === groupId ? loadedSets.list : null;
  const todo = stillToDo({
    dates: standing.length,
    panel: onPanel.length,
    auditors: auditing.length,
    closed: !!round.closed_at,
  });

  return (
    <Screen>
      <ThemedText type="subtitle" accessibilityRole="header">{roundTitle(round)}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {round.team_name}
        {roundNumbers(round) ? ` · ${roundNumbers(round)}` : ''} · {round.athletes} {round.athletes === 1 ? 'athlete' : 'athletes'} ·{' '}
        {round.observations} {round.observations === 1 ? 'observation' : 'observations'}
        {round.closed_at ? ` · closed ${formatDateString(round.closed_at.slice(0, 10))}` : ''}
      </ThemedText>
      {todo ? <StatusLine text={todo} tone="attention" /> : null}
      <ChipGroup
        options={[
          { value: 'dates' as const, label: `Dates (${standing.length})` },
          { value: 'panel' as const, label: `Selectors (${onPanel.length})` },
          { value: 'auditors' as const, label: `Auditors (${auditing.length})` },
          { value: 'reports' as const, label: 'Reports' },
          { value: 'edit' as const, label: 'Edit' },
        ]}
        selected={[tab]}
        onToggle={openTab}
      />
      {tab === 'edit' ? null : <ErrorText>{error}</ErrorText>}

      {tab === 'dates' ? (
        <>
          {standing.length === 0 ? (
            <ThemedText type="small">
              No dates yet. Add the steps in this round and when each is due.
            </ThemedText>
          ) : (
            <CardGrid gap={Spacing.four}>
              {standing.map((m) => {
                const late = isOverdue({ due_on: m.due_on, done: !!m.done_at }, today);
                return (
                  <PressableCard
                    key={m.id}
                    onPress={() =>
                      router.push({ pathname: '/admin/assessments/milestone', params: { round: round.id, id: m.id } })
                    }>
                    <ThemedText type="cardTitle">{m.title}</ThemedText>
                    <ThemedText type={late ? 'smallBold' : 'small'} themeColor={late ? 'text' : 'textSecondary'}>
                      {milestoneLine(m, today)}
                    </ThemedText>
                  </PressableCard>
                );
              })}
            </CardGrid>
          )}
          {!round.closed_at && standing.length === 0 ? (
            <Button
              title="Add the usual dates"
              onPress={() =>
                router.push({
                  pathname: '/admin/assessments/usual-dates',
                  params: { round: round.id, from: round.starts_on, to: round.ends_on },
                })
              }
            />
          ) : null}
          {round.closed_at || standing.length >= MAX_MILESTONES ? null : (
            <Button
              title="Add a date"
              variant="secondary"
              onPress={() => router.push({ pathname: '/admin/assessments/milestone', params: { round: round.id } })}
            />
          )}
          <ThemedText type="small" themeColor="textSecondary">
            The selectors and admins get a to-do from a week before each date, until an admin marks
            it done.
            {takenOff.length > 0
              ? ` Taken off: ${takenOff.map((m) => m.title).join(', ')}. They stay in the audit report.`
              : ''}
          </ThemedText>
        </>
      ) : null}

      {tab === 'panel' ? (
        <>
          {onPanel.length === 0 ? (
            <ThemedText type="small">This round has no selectors.</ThemedText>
          ) : (
            <CardGrid gap={Spacing.four}>
              {onPanel.map((member) => (
                <Card key={`${member.profile_id}-${member.added_at}`} style={styles.card}>
                  <ThemedText type="cardTitle">{member.name}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    Added {formatDateString(member.added_at.slice(0, 10))}
                    {member.added_by_name ? ` by ${member.added_by_name}` : ''}
                  </ThemedText>
                  {panelNotes(member).map((note) => (
                    <ThemedText key={note} type="small">
                      {note}
                    </ThemedText>
                  ))}
                  {member.profile_id ? (
                    <Button
                      title={`Take ${member.name} off this round`}
                      variant="secondary"
                      busy={busy}
                      onPress={() =>
                        change('admin_remove_selection_panel_member', { p_profile_id: member.profile_id })
                      }
                    />
                  ) : null}
                </Card>
              ))}
            </CardGrid>
          )}

          {choices === null ? (
            <Button title="Add a selector" variant="secondary" onPress={showChoices} />
          ) : (
            <View style={styles.card}>
              <ThemedText type="cardTitle">Add a selector</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Coaches, admins and guests can be selectors. Each needs a current Working With
                Children Check. An independent selector is a guest: they show here as (guest) once
                their check is recorded on their member page.
              </ThemedText>
              {choices.length === 0 ? (
                <ThemedText type="small">There is nobody else to add.</ThemedText>
              ) : (
                choices.map((person) =>
                  person.cleared ? (
                    <Button
                      key={person.profile_id}
                      title={`Add ${person.name ?? 'Member'}${isIndependentChoice(person) ? ' (guest)' : ''}`}
                      variant="secondary"
                      busy={busy}
                      onPress={() =>
                        change('admin_add_selection_panel_member', { p_profile_id: person.profile_id })
                      }
                    />
                  ) : (
                    <ThemedText key={person.profile_id} type="small" themeColor="textSecondary">
                      {person.name ?? 'Member'}: needs a current Working With Children Check first
                    </ThemedText>
                  ),
                )
              )}
            </View>
          )}

          {choices !== null ? <AddGuestSelector /> : null}

          <SelectorModeStart
            roundId={round.id}
            guests={onPanel.filter((m) => m.independent && m.profile_id).map((m) => ({ id: m.profile_id as string, name: m.name }))}
            closed={!!round.closed_at}
          />

          {left.length > 0 ? (
            <>
              <ThemedText type="section">No longer selectors</ThemedText>
              {left.map((member) => (
                <ThemedText key={`${member.profile_id}-${member.added_at}`} type="small" themeColor="textSecondary">
                  {member.name}
                  {member.independent ? ' (independent)' : ''}: added{' '}
                  {formatDateString(member.added_at.slice(0, 10))}, removed{' '}
                  {formatDateString((member.removed_at ?? '').slice(0, 10))}
                  {member.removed_by_name ? ` by ${member.removed_by_name}` : ''}
                </ThemedText>
              ))}
            </>
          ) : null}
          <ThemedText type="small" themeColor="textSecondary">
            Only this round’s selectors read and write what is in it. No selector can assess
            their own child. Every change here is kept and shows in the audit report.
          </ThemedText>
        </>
      ) : null}

      {tab === 'auditors' ? (
        <>
          <RoundFindings findings={findings} onFollowedUp={load} />
          {auditing.length === 0 ? (
            <ThemedText type="smallBold">Nobody audits this round yet.</ThemedText>
          ) : (
            <CardGrid gap={Spacing.four}>
              {auditing.map((auditor) => (
                <Card key={`${auditor.profile_id}-${auditor.added_at}`} style={styles.card}>
                  <ThemedText type="cardTitle">{auditor.name}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    Added {formatDateString(auditor.added_at.slice(0, 10))}
                    {auditor.added_by_name ? ` by ${auditor.added_by_name}` : ''}
                  </ThemedText>
                  {auditorNotes(auditor).map((note) => (
                    <ThemedText key={note} type="small">
                      {note}
                    </ThemedText>
                  ))}
                  {auditor.profile_id ? (
                    <Button
                      title={`Take ${auditor.name} off as auditor`}
                      variant="secondary"
                      busy={busy}
                      onPress={() => change('admin_remove_selection_auditor', { p_profile_id: auditor.profile_id })}
                    />
                  ) : null}
                </Card>
              ))}
            </CardGrid>
          )}
          {auditorChoices === null ? (
            <Button title="Add an auditor" variant="secondary" onPress={showAuditorChoices} />
          ) : (
            <View style={styles.card}>
              <ThemedText type="cardTitle">Add an auditor</ThemedText>
              {auditorChoices.length === 0 ? (
                <ThemedText type="small">There is nobody else on the committee to add.</ThemedText>
              ) : (
                <>
                  {auditorChoices.some((c) => c.audited_last) ? (
                    <>
                      <ThemedText type="small" themeColor="textSecondary">
                        Audited this squad’s last round
                      </ThemedText>
                      {auditorChoices.filter((c) => c.audited_last).map(auditorChoice)}
                      <ThemedText type="small" themeColor="textSecondary">
                        Everyone else on the committee
                      </ThemedText>
                    </>
                  ) : null}
                  {auditorChoices.filter((c) => !c.audited_last).map(auditorChoice)}
                </>
              )}
            </View>
          )}
          {pastAuditors.length > 0 ? (
            <>
              <ThemedText type="section">No longer an auditor</ThemedText>
              {pastAuditors.map((auditor) => (
                <ThemedText key={`${auditor.profile_id}-${auditor.added_at}`} type="small" themeColor="textSecondary">
                  {auditor.name}: added {formatDateString(auditor.added_at.slice(0, 10))}, removed{' '}
                  {formatDateString((auditor.removed_at ?? '').slice(0, 10))}
                  {auditor.removed_by_name ? ` by ${auditor.removed_by_name}` : ''}
                </ThemedText>
              ))}
            </>
          ) : null}
          <ThemedText type="small" themeColor="textSecondary">
            Auditors are committee members who can read everything in this round and change
            nothing. An auditor never sees their own child’s assessment. Every change here is kept
            and shows in the audit report.
          </ThemedText>
        </>
      ) : null}

      {tab === 'reports' ? (
        <>
          <Button
            title="Selection audit report"
            onPress={() => router.push({ pathname: '/admin/assessments/audit', params: { id: round.id } })}
          />
          <Button
            title="Summaries signed"
            variant="secondary"
            onPress={() => router.push({ pathname: '/admin/assessments/summaries', params: { id: round.id } })}
          />
          <ThemedText type="small" themeColor="textSecondary">
            Who has signed their summary of each athlete, and when. You can reopen one signed by
            mistake. What a summary says stays with the selectors.
          </ThemedText>
        </>
      ) : null}

      {tab === 'edit' ? (
        <>
          {round.can_change_team ? (
            <>
              <ChipGroup
                label="Squad or team"
                options={teams
                  .filter((t) => t.season === round.season)
                  .map((t) => ({ value: t.id, label: teamLabel(t, teams) }))}
                selected={[teamId ?? round.team_id ?? '']}
                onToggle={setTeamId}
              />
              {teamId && teamId !== round.team_id ? (
                <ThemedText type="small" themeColor="textSecondary">
                  Saving moves the round to {teams.find((t) => t.id === teamId)?.name}. Its coaches
                  replace {round.team_name}’s as selectors, and other selectors stay.
                </ThemedText>
              ) : null}
            </>
          ) : round.can_change_team === false && !round.closed_at ? (
            <ThemedText type="small" themeColor="textSecondary">
              Assessing has started, so this round stays with {round.team_name}.
            </ThemedText>
          ) : null}
          {form}
          <ThemedText type="small">Criteria: {roundCriteriaLine(round) || 'none'}</ThemedText>
          {round.can_change_criteria ? (
            choosingSet ? (
              <View style={styles.card}>
                {(sets ?? [])
                  .filter((c) => c.set_id !== round.criteria_set_id)
                  .map((c) => (
                    <Button
                      key={c.set_id}
                      title={`${c.name}, version ${c.version}`}
                      variant="secondary"
                      busy={busy}
                      onPress={() => change('admin_set_selection_round_criteria', { p_set_id: c.set_id })}
                    />
                  ))}
                <Button title="Cancel" variant="secondary" onPress={() => setChoosingSet(false)} />
              </View>
            ) : (
              <>
                <Button title="Change the criteria" variant="secondary" onPress={() => setChoosingSet(true)} />
                <ThemedText type="small" themeColor="textSecondary">
                  You can change this until the first observation or summary is written.
                </ThemedText>
              </>
            )
          ) : round.closed_at ? null : (
            <ThemedText type="small" themeColor="textSecondary">
              Assessing has started, so this round keeps its criteria.
            </ThemedText>
          )}
          <ThemedText type="small" themeColor="textSecondary">
            {round.closed_at
              ? 'This round is closed: its selectors can still read it, and nothing can be added.'
              : 'Closing comes last, once the head coach has shared feedback. After that nothing can be added, shared or taken back. Its selectors can still read it.'}
          </ThemedText>
          {closing ? (
            <Card style={[styles.clash, { borderColor: theme.attention }]} accessibilityRole="alert">
              <ThemedText type="cardTitle">Close {roundTitle(round)}?</ThemedText>
              <ThemedText type="small">{closing}</ThemedText>
              <ThemedText type="small">Feedback can’t be shared once the round is closed.</ThemedText>
              <Button title="Keep it open" onPress={() => setClosing(null)} />
              <Button
                title="Close it anyway"
                variant="secondary"
                busy={busy}
                onPress={() => change('admin_close_selection_round', { p_closed: true })}
              />
            </Card>
          ) : (
            <Button
              title={round.closed_at ? 'Open the round again' : 'Close the round'}
              variant="secondary"
              busy={busy}
              onPress={() =>
                round.closed_at ? change('admin_close_selection_round', { p_closed: false }) : closeRound()
              }
            />
          )}
          {deleteState ? (
            <ThemedText type="small" themeColor="textSecondary">
              {roundDeleteLine(deleteState)}
            </ThemedText>
          ) : null}
          {deleteState !== 'can' ? null : confirmDelete ? (
            <Card style={[styles.clash, { borderColor: theme.attention }]} accessibilityRole="alert">
              <ThemedText type="cardTitle">Delete {roundTitle(round)}?</ThemedText>
              <ThemedText type="small">This can’t be undone.</ThemedText>
              <Button title="Delete the round" variant="danger" busy={busy} onPress={deleteRound} />
              <Button title="Keep it" variant="secondary" onPress={() => setConfirmDelete(false)} />
            </Card>
          ) : (
            <Button title="Delete this round" variant="dangerOutline" onPress={() => setConfirmDelete(true)} />
          )}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.one },
  clash: { gap: Spacing.one, borderWidth: 1 },
});
