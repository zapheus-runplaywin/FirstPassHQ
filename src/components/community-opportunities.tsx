import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FormSection } from '@/components/form-section';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, PressableCard } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import {
  fetchOpportunities,
  hoursLine,
  markOpportunitiesSeen,
  myLine,
  placesLine,
  sortOpportunities,
  whenLine,
  type Opportunities,
  type Opportunity,
} from '@/lib/community-opportunities';

/**
 * The Opportunities tab of Community hours: what's coming up, soonest first,
 * each one line of when, where and how many places are left, and where the
 * member (or their child) stands. Finished ones are folded away. Opening it
 * means nothing on it is new to the member any more.
 */
export function OpportunitiesList() {
  const [data, setData] = useState<Opportunities | null | undefined>(undefined);

  useFocusEffect(
    useCallback(() => {
      let stale = false;
      fetchOpportunities()
        .then((loaded) => {
          if (!stale) setData(loaded);
        })
        .catch(() => {
          if (!stale) setData(null);
        });
      markOpportunitiesSeen();
      return () => {
        stale = true;
      };
    }, []),
  );

  if (data === undefined) return null;
  if (data === null) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        Opportunities couldn’t be loaded. Pull down to try again.
      </ThemedText>
    );
  }

  const { upcoming, past } = sortOpportunities(data.opportunities);

  return (
    <View style={styles.list}>
      {data.can_post ? (
        <Button title="Post an opportunity" onPress={() => router.push('/community-hours/post')} />
      ) : null}
      {upcoming.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          {data.can_post
            ? 'Nothing is coming up. Post an opportunity for athletes to sign up to.'
            : 'Nothing is coming up yet. The committee posts opportunities here.'}
        </ThemedText>
      ) : null}
      {upcoming.map((o) => (
        <OpportunityCard key={o.id} opportunity={o} />
      ))}
      {past.length > 0 ? (
        <FormSection
          title="Finished"
          summary={pastSummary(past)}
          attention={past.some((o) => o.to_confirm > 0)}
          initiallyOpen={past.some((o) => o.to_confirm > 0)}>
          {past.map((o) => (
            <OpportunityCard key={o.id} opportunity={o} />
          ))}
        </FormSection>
      ) : null}
    </View>
  );
}

function pastSummary(past: Opportunity[]) {
  const waiting = past.filter((o) => o.to_confirm > 0).length;
  if (waiting > 0) return `${waiting} to confirm who came`;
  return `${past.length} in the last 30 days`;
}

function OpportunityCard({ opportunity: o }: { opportunity: Opportunity }) {
  const mine = myLine(o);
  return (
    <PressableCard
      onPress={() => router.push({ pathname: '/community-hours/opportunity', params: { id: o.id } })}>
      <ThemedText type="smallBold">{o.title}</ThemedText>
      <ThemedText type="small">{whenLine(o)}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {o.place} · {hoursLine(o)}
      </ThemedText>
      {o.cancelled ? (
        <StatusLine text="Cancelled" tone="attention" />
      ) : o.to_confirm > 0 ? (
        <StatusLine text={`Confirm who came (${o.to_confirm})`} tone="attention" />
      ) : mine ? (
        <StatusLine text={mine.text} tone={mine.tone} />
      ) : o.ended ? null : (
        <ThemedText type="small" themeColor="textSecondary">
          {placesLine(o)}
          {o.outside && !o.takes_minors ? ' · 18 and over' : ''}
        </ThemedText>
      )}
    </PressableCard>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: Spacing.two,
  },
});
