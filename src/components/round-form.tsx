/**
 * The parts of a selection round's form that opening one
 * (src/app/admin/assessments/open.tsx) and changing one
 * (src/app/admin/assessments/round.tsx) share: its phase and round numbers,
 * the check that no other round has the same athletes on the same days, and
 * its usual dates.
 */
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DateField } from '@/components/date-field';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ChipGroup, PressableCard } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { clashLines, shiftDates, shortDate, type RoundClash, type UsualDate } from '@/lib/assessments';
import { supabase } from '@/lib/supabase';

const numbers = (count: number, more: boolean) => [
  ...Array.from({ length: more ? count : 6 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) })),
  ...(more ? [] : [{ value: 'more', label: 'More' }]),
];

/** The phase, 1 to 9, and the round in it, 1 to 20; the first six of each until More is tapped. */
export function PhaseRoundFields({
  phase,
  round,
  onPhase,
  onRound,
}: {
  phase: number | null;
  round: number | null;
  onPhase: (n: number) => void;
  onRound: (n: number) => void;
}) {
  const [morePhases, setMorePhases] = useState(false);
  const [moreRounds, setMoreRounds] = useState(false);
  return (
    <>
      <ChipGroup
        label="Phase"
        options={numbers(9, morePhases || (phase ?? 0) > 6)}
        selected={phase ? [String(phase)] : []}
        onToggle={(v: string) => (v === 'more' ? setMorePhases(true) : onPhase(Number(v)))}
      />
      <ChipGroup
        label="Round"
        options={numbers(20, moreRounds || (round ?? 0) > 6)}
        selected={round ? [String(round)] : []}
        onToggle={(v: string) => (v === 'more' ? setMoreRounds(true) : onRound(Number(v)))}
      />
    </>
  );
}

/** The rounds these days would overlap, checked as they are picked: the same athletes can't be in two at once. */
export function useRoundClashes(
  teamId: string | null,
  startsOn: string | null,
  endsOn: string | null,
  roundId: string | null,
): RoundClash[] {
  const [state, setState] = useState<{ key: string; list: RoundClash[] } | null>(null);
  const key = teamId && startsOn && endsOn && endsOn >= startsOn ? `${teamId}/${startsOn}/${endsOn}` : null;
  useEffect(() => {
    if (!key) return;
    let live = true;
    supabase
      .rpc('admin_selection_round_clashes', {
        p_team_id: teamId,
        p_starts_on: startsOn,
        p_ends_on: endsOn,
        p_round_id: roundId,
      })
      .then(({ data }) => {
        if (live) setState({ key, list: (data as RoundClash[] | null) ?? [] });
      });
    return () => {
      live = false;
    };
  }, [key, teamId, startsOn, endsOn, roundId]);
  return key && state?.key === key ? state.list : [];
}

/** Says which rounds overlap, and offers the first free day with the same length. */
export function ClashCard({
  clashes,
  startsOn,
  endsOn,
  onMove,
}: {
  clashes: RoundClash[];
  startsOn: string | null;
  endsOn: string | null;
  onMove: (startsOn: string, endsOn: string) => void;
}) {
  const theme = useTheme();
  const free = clashes[0]?.free_from ?? null;
  if (clashes.length === 0) return null;
  return (
    <Card style={[styles.clash, { borderColor: theme.attention }]} accessibilityRole="alert">
      <ThemedText type="cardTitle">These dates overlap another round</ThemedText>
      {clashLines(clashes).map((line) => (
        <ThemedText key={line} type="small">
          {line}
        </ThemedText>
      ))}
      <ThemedText type="small">The same athletes can’t be in two rounds at once.</ThemedText>
      {free && startsOn && endsOn ? (
        <Button
          title={`Start on ${shortDate(free, true)} instead`}
          variant="secondary"
          onPress={() => {
            const moved = shiftDates(startsOn, endsOn, free);
            onMove(moved.startsOn, moved.endsOn);
          }}
        />
      ) : null}
    </Card>
  );
}

/** The usual dates on their suggested days, one line each; tapping one changes its day or who sees it, or leaves it out. */
export function UsualDates({
  dates,
  onChange,
}: {
  dates: UsualDate[];
  onChange: (title: string, change: Partial<UsualDate>) => void;
}) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <View style={styles.list}>
      {dates.map((date) => {
        const isOpen = open === date.title;
        return (
          <View key={date.title} style={styles.list}>
            <PressableCard opens={isOpen ? 'less' : 'more'} onPress={() => setOpen(isOpen ? null : date.title)}>
              <ThemedText type="smallBold">{date.title}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {date.left_out
                  ? 'Left out'
                  : `${shortDate(date.due_on, true)} · ${date.shared ? 'athletes and parents see it' : 'selectors and admins only'}`}
              </ThemedText>
            </PressableCard>
            {isOpen && !date.left_out ? (
              <>
                <DateField
                  label={`${date.title}: day`}
                  value={date.due_on}
                  onChange={(due_on) => due_on && onChange(date.title, { due_on })}
                />
                <ChipGroup
                  label="Who sees it"
                  options={[
                    { value: 'shared', label: 'Athletes and parents too' },
                    { value: 'panel', label: 'Selectors and admins only' },
                  ]}
                  selected={[date.shared ? 'shared' : 'panel']}
                  onToggle={(who: string) => onChange(date.title, { shared: who === 'shared' })}
                />
              </>
            ) : null}
            {isOpen ? (
              <Button
                title={date.left_out ? 'Put it back' : 'Leave this one out'}
                variant="secondary"
                onPress={() => onChange(date.title, { left_out: !date.left_out })}
              />
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  clash: { gap: Spacing.one, borderWidth: 1 },
  list: { gap: Spacing.two },
});
