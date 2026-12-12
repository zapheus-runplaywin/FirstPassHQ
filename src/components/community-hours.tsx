import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FormSection } from '@/components/form-section';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ConfirmDelete, ErrorText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  adjustmentLabel,
  hoursLabel,
  progressFraction,
  progressHeadline,
  progressLine,
  removeCommunityHoursAdjustment,
  statusText,
  targetLine,
  targetReached,
  withdrawCommunityHours,
  type CommunityHoursAdjustment,
  type CommunityHoursEntry,
  type CommunityHoursPerson,
} from '@/lib/community-hours';
import { formatDateString } from '@/lib/injuries';
import { seasonLabel } from '@/lib/use-teams';

type Totals = Pick<
  CommunityHoursPerson,
  'target_hours' | 'extra_hours' | 'approved_hours' | 'pending_hours'
>;

/** How many logs show before "Show all". */
const FIRST_LOGS = 5;

/**
 * Where an athlete's season is up to: hours approved out of their target, a
 * bar, what is still to do and what is waiting. The bar is in the text
 * colour, never the club's: it is status, not a button.
 */
export function HoursSummary({
  totals,
  extraLabel,
  name,
}: {
  totals: Totals;
  extraLabel: string;
  /** Whose hours, when they aren't the member's own. */
  name?: string;
}) {
  const theme = useTheme();
  const line = progressLine(totals);
  const target = targetLine(totals, extraLabel);
  return (
    <View style={styles.summary}>
      {name ? <ThemedText type="smallBold">{name}</ThemedText> : null}
      <ThemedText type="subtitle">{progressHeadline(totals)}</ThemedText>
      {target ? (
        <View
          style={[styles.track, { backgroundColor: theme.backgroundSelected }]}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: Math.round(progressFraction(totals) * 100) }}>
          <View
            testID="hours-bar"
            style={[
              styles.fill,
              { width: `${progressFraction(totals) * 100}%`, backgroundColor: theme.text },
            ]}
          />
        </View>
      ) : null}
      {targetReached(totals) ? <StatusLine text="Target reached" tone="done" /> : null}
      {line ? <StatusLine text={line} /> : null}
      {target ? (
        <StatusLine text={target} />
      ) : (
        <StatusLine text="The club hasn’t set a target for this season yet." />
      )}
    </View>
  );
}

/**
 * One athlete's logs: what needs them first (sent back), then the rest of
 * this season newest first, a few at a time, with earlier seasons folded.
 */
export function HoursLogs({
  profileId,
  entries,
  season,
  onChanged,
}: {
  profileId: string;
  entries: CommunityHoursEntry[];
  season: number;
  onChanged: () => void;
}) {
  const [all, setAll] = useState(false);
  const current = entries.filter((e) => e.season === season);
  const earlier = entries.filter((e) => e.season !== season);
  const ordered = [
    ...current.filter((e) => e.status === 'returned'),
    ...current.filter((e) => e.status !== 'returned'),
  ];
  const shown = all ? ordered : ordered.slice(0, FIRST_LOGS);

  if (entries.length === 0) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        No hours logged yet.
      </ThemedText>
    );
  }

  return (
    <View style={styles.logs}>
      {shown.map((entry) => (
        <LogCard key={entry.id} entry={entry} profileId={profileId} onChanged={onChanged} />
      ))}
      {ordered.length > shown.length ? (
        <Button
          title={`Show all ${ordered.length} logs`}
          variant="secondary"
          onPress={() => setAll(true)}
        />
      ) : null}
      {earlier.length > 0 ? (
        <FormSection
          title="Earlier seasons"
          summary={`${earlier.length} ${earlier.length === 1 ? 'log' : 'logs'}`}>
          {earlier.map((entry) => (
            <LogCard
              key={entry.id}
              entry={entry}
              profileId={profileId}
              onChanged={onChanged}
              showSeason
            />
          ))}
        </FormSection>
      ) : null}
    </View>
  );
}

/**
 * Hours an admin added or took away by hand, with the reason (CH-21): shown
 * with the athlete's logs to whoever reads them. An admin can remove one.
 */
export function HoursAdjustments({
  adjustments,
  season,
  onChanged,
}: {
  adjustments: CommunityHoursAdjustment[];
  season: number;
  onChanged: () => void;
}) {
  if (adjustments.length === 0) return null;
  return (
    <View style={styles.logs}>
      {adjustments.map((adjustment) => (
        <AdjustmentCard
          key={adjustment.id}
          adjustment={adjustment}
          showSeason={adjustment.season !== season}
          onChanged={onChanged}
        />
      ))}
    </View>
  );
}

function AdjustmentCard({
  adjustment,
  showSeason,
  onChanged,
}: {
  adjustment: CommunityHoursAdjustment;
  showSeason: boolean;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    setError(null);
    const failure = await removeCommunityHoursAdjustment(adjustment.id);
    setBusy(false);
    if (failure) {
      setError(failure);
      return;
    }
    onChanged();
  }

  return (
    <Card>
      <ThemedText type="smallBold">
        {adjustmentLabel(adjustment.hours)}
        {showSeason ? ` · ${seasonLabel(adjustment.season)}` : ''}
      </ThemedText>
      <ThemedText type="small">{adjustment.reason}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {adjustment.adjusted_by_name ? `By ${adjustment.adjusted_by_name}, an admin, on ` : 'By an admin on '}
        {formatDateString(adjustment.adjusted_on)}
      </ThemedText>
      {adjustment.can_remove ? (
        <View style={styles.actions}>
          <ConfirmDelete
            title="Remove"
            warning="These hours go back to what they were before the adjustment."
            confirmTitle="Remove the adjustment"
            onConfirm={remove}
            busy={busy}
          />
          <ErrorText>{error}</ErrorText>
        </View>
      ) : null}
    </Card>
  );
}

function LogCard({
  entry,
  profileId,
  onChanged,
  showSeason = false,
}: {
  entry: CommunityHoursEntry;
  profileId: string;
  onChanged: () => void;
  showSeason?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const status = statusText(entry);

  async function withdraw() {
    setBusy(true);
    setError(null);
    const failure = await withdrawCommunityHours(entry.id);
    setBusy(false);
    if (failure) {
      setError(failure);
      return;
    }
    onChanged();
  }

  return (
    <Card>
      <ThemedText type="smallBold">
        {formatDateString(entry.done_on)} · {hoursLabel(entry.hours)}
        {showSeason ? ` · ${seasonLabel(entry.season)}` : ''}
      </ThemedText>
      <ThemedText type="small">{entry.what}</ThemedText>
      {entry.logged_by_name ? (
        <ThemedText type="small" themeColor="textSecondary">
          Logged by {entry.logged_by_name}
        </ThemedText>
      ) : null}
      <StatusLine text={status.text} tone={status.tone} />
      {entry.status === 'returned' && entry.decision_note ? (
        <ThemedText type="small">
          {entry.decided_by_name ? `${entry.decided_by_name}: ` : ''}
          {entry.decision_note}
        </ThemedText>
      ) : null}
      {entry.can_change ? (
        <View style={styles.actions}>
          <Button
            title={entry.status === 'returned' ? 'Fix and send again' : 'Change'}
            variant={entry.status === 'returned' ? 'primary' : 'secondary'}
            onPress={() =>
              router.push({
                pathname: '/community-hours/log',
                params: { profile: profileId, id: entry.id },
              })
            }
          />
          <ConfirmDelete
            title="Withdraw"
            warning="These hours won’t be counted. The committee no longer sees this log."
            confirmTitle="Withdraw these hours"
            onConfirm={withdraw}
            busy={busy}
          />
          <ErrorText>{error}</ErrorText>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  summary: {
    gap: Spacing.one,
  },
  track: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginVertical: Spacing.one,
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
  logs: {
    gap: Spacing.two,
  },
  actions: {
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
});
