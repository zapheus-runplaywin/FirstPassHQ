import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';

import { Fold } from '@/components/member-tabs';
import { Screen } from '@/components/screen';
import { Tick } from '@/components/share-parts';
import { ThemedText } from '@/components/themed-text';
import { ConfirmDelete, ErrorText } from '@/components/ui';
import {
  releasePartsProblem,
  roundTitle,
  shareEveryoneWarning,
  type ReleaseParts,
  type ReleaseStatus,
  type RoundSheet,
  type SummaryStatus,
} from '@/lib/assessments';
import { supabase } from '@/lib/supabase';

/**
 * The head coach shares the same parts of their own signed summary with every
 * athlete they have signed for and shared none of it with yet. One athlete at
 * a time, with a few words of their own, is Share with athlete (feedback.tsx).
 */
export default function ShareEveryoneScreen() {
  const { round } = useLocalSearchParams<{ round: string }>();
  const [sheet, setSheet] = useState<RoundSheet | null>(null);
  const [summaries, setSummaries] = useState<SummaryStatus[]>([]);
  const [releases, setReleases] = useState<ReleaseStatus[]>([]);
  const [parts, setParts] = useState<ReleaseParts>({ groups: [], strengths: true, priorities: true, comments: false, recommendation: false });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase.rpc('selection_round_sheet', { p_round_id: round });
    if (loadError) {
      setError(loadError.message);
      return;
    }
    const { data: summaryRows } = await supabase.rpc('selection_round_summaries', { p_round_id: round });
    const { data: releaseRows } = await supabase.rpc('selection_round_releases', { p_round_id: round });
    const loadedSheet = data as RoundSheet;
    setSheet(loadedSheet);
    setSummaries((summaryRows as SummaryStatus[] | null) ?? []);
    setReleases((releaseRows as ReleaseStatus[] | null) ?? []);
    setParts((p) => (p.groups.length === 0 && loadedSheet ? { ...p, groups: loadedSheet.criteria.groups.map((g) => g.key) } : p));
  }, [round]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!sheet) {
    return (
      <Screen>
        <ErrorText>{error}</ErrorText>
      </Screen>
    );
  }

  const released = new Set(releases.map((r) => r.athlete_id));
  const signed = new Set(summaries.filter((s) => s.mine === 'signed').map((s) => s.athlete_id));
  const nameOf = (id: string) => sheet.athletes.find((a) => a.id === id)?.name ?? 'Athlete';
  const will = sheet.athletes.filter((a) => signed.has(a.id) && !released.has(a.id));
  const already = sheet.athletes.filter((a) => released.has(a.id));
  const notSigned = sheet.athletes.filter((a) => !signed.has(a.id) && !released.has(a.id));
  const allGroups = sheet.criteria.groups.map((g) => g.key);
  const toggle = (key: keyof Omit<ReleaseParts, 'groups'>) => setParts({ ...parts, [key]: !parts[key] });

  async function releaseAll() {
    const problem = releasePartsProblem(parts);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    const { data, error: saveError } = await supabase.rpc('release_assessments', { p_round_id: round, p_parts: parts });
    setBusy(false);
    if (saveError) {
      setError(saveError.message);
      return;
    }
    setError(null);
    setNotice(`Shared with ${data ?? 0} ${data === 1 ? 'athlete' : 'athletes'}.`);
    await load();
  }

  const list = (title: string, people: { id: string }[]) => (
    <Fold title={title}>
      {people.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          Nobody.
        </ThemedText>
      ) : (
        people.map((a) => (
          <ThemedText key={a.id} type="small">
            {nameOf(a.id)}
          </ThemedText>
        ))
      )}
    </Fold>
  );

  return (
    <Screen>
      <ThemedText type="section">{roundTitle(sheet)}</ThemedText>
      <ThemedText type="small">Share parts of your signed summary with every athlete you’ve signed for.</ThemedText>
      <Tick
        label="Ratings"
        ticked={parts.groups.length > 0}
        onPress={() => setParts({ ...parts, groups: parts.groups.length > 0 ? [] : allGroups })}
        note={parts.groups.length > 0 ? 'All groups with a step in each summary' : null}
      />
      <Tick label="Strengths" ticked={parts.strengths} onPress={() => toggle('strengths')} />
      <Tick label="Development priorities" ticked={parts.priorities} onPress={() => toggle('priorities')} />
      <Tick label="Comments" ticked={parts.comments} onPress={() => toggle('comments')} />
      <Tick
        label="Recommendation"
        ticked={parts.recommendation}
        onPress={() => toggle('recommendation')}
        note={parts.recommendation ? null : 'Off unless you tick it'}
      />
      <ThemedText type="small" themeColor="textSecondary">
        A part left empty in someone’s summary is left out of theirs. Nobody can reply in the app.
      </ThemedText>
      {list(`Will be shared: ${will.length} ${will.length === 1 ? 'athlete' : 'athletes'}`, will)}
      {list(`Already shared: ${already.length} (not changed)`, already)}
      {list(`Not signed yet: ${notSigned.length}`, notSigned)}
      <ErrorText>{error}</ErrorText>
      {notice ? <ThemedText type="smallBold">{notice}</ThemedText> : null}
      {will.length > 0 && !sheet.closed ? (
        <ConfirmDelete
          main
          title={`Share with ${will.length} ${will.length === 1 ? 'athlete' : 'athletes'}`}
          warning={shareEveryoneWarning(will.length)}
          confirmTitle="Share now"
          onConfirm={releaseAll}
          busy={busy}
        />
      ) : null}
      {sheet.closed ? (
        <ThemedText type="small" themeColor="textSecondary">
          This round is closed. An admin can open it again.
        </ThemedText>
      ) : null}
    </Screen>
  );
}
