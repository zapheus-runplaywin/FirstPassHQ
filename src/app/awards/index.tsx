import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, PressableCard } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import {
  ballotLabel,
  closesLabel,
  nominateLabel,
  nominationsCloseLabel,
  slotTitle,
  useAwardSlots,
} from '@/lib/awards';
import type { AwardNominationSlot, AwardSlot } from '@/lib/types';

/** The award votes and nominations open to the member, waiting ones first. */
export default function AwardsScreen() {
  const { isAdmin } = useAuth();
  const { awardSlots, nominationSlots, reloadAwardSlots } = useAwardSlots();
  const [refreshing, setRefreshing] = useState(false);

  async function onRefresh() {
    setRefreshing(true);
    await reloadAwardSlots();
    setRefreshing(false);
  }

  const waiting = awardSlots.filter((s) => !s.voted);
  const voted = awardSlots.filter((s) => s.voted);
  const toNominate = nominationSlots.filter((s) => s.nominated === 0);
  const nominated = nominationSlots.filter((s) => s.nominated > 0);

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <ThemedText type="small" themeColor="textSecondary">
        Votes and nominations are secret. Only club admins see the results, and nobody sees who you
        voted for or nominated. You can change them until they close.
      </ThemedText>

      {awardSlots.length + nominationSlots.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          There are no votes open for you right now. Match votes open when the game starts.
        </ThemedText>
      ) : null}

      {toNominate.length > 0 ? (
        <View style={styles.section}>
          <StatusLine text="Waiting for your nomination" tone="attention" />
          {toNominate.map((slot) => (
            <NominationRow key={`${slot.award_id}:${slot.team_id}`} slot={slot} />
          ))}
        </View>
      ) : null}

      {waiting.length > 0 ? (
        <View style={styles.section}>
          <StatusLine text="Waiting for your vote" tone="attention" />
          {waiting.map((slot) => (
            <SlotRow key={slotKey(slot)} slot={slot} />
          ))}
        </View>
      ) : null}

      {voted.length > 0 ? (
        <View style={styles.section}>
          <ThemedText type="smallBold">Voted</ThemedText>
          {voted.map((slot) => (
            <SlotRow key={slotKey(slot)} slot={slot} />
          ))}
        </View>
      ) : null}

      {nominated.length > 0 ? (
        <View style={styles.section}>
          <ThemedText type="smallBold">Nominated</ThemedText>
          {nominated.map((slot) => (
            <NominationRow key={`${slot.award_id}:${slot.team_id}`} slot={slot} />
          ))}
        </View>
      ) : null}

      {isAdmin ? (
        <Button
          title="Manage awards"
          variant="secondary"
          onPress={() => router.push('/admin/awards')}
        />
      ) : null}
    </Screen>
  );
}

function slotKey(slot: AwardSlot) {
  return [slot.award_id, slot.team_id, slot.fixture_id, slot.preseason].join(':');
}

function SlotRow({ slot }: { slot: AwardSlot }) {
  const detail = slotTitle(slot);
  return (
    <PressableCard
      onPress={() =>
        router.push({
          pathname: '/awards/vote',
          params: {
            award: slot.award_id,
            team: slot.team_id ?? '',
            fixture: slot.fixture_id ?? '',
            preseason: slot.preseason ? '1' : '',
          },
        })
      }>
      <View style={styles.rowHeader}>
        <ThemedText type="smallBold" style={styles.flex}>
          {slot.award_name}
        </ThemedText>
        {slot.voted ? <ThemedText type="smallBold">✓</ThemedText> : null}
      </View>
      {detail ? <ThemedText type="small">{detail}</ThemedText> : null}
      <ThemedText type="small" themeColor="textSecondary">
        {ballotLabel(slot.points, slot.score_max)} · {closesLabel(slot.closes_at)}
      </ThemedText>
    </PressableCard>
  );
}

function NominationRow({ slot }: { slot: AwardNominationSlot }) {
  return (
    <PressableCard
      onPress={() =>
        router.push({
          pathname: '/awards/nominate',
          params: { award: slot.award_id, team: slot.team_id ?? '' },
        })
      }>
      <View style={styles.rowHeader}>
        <ThemedText type="smallBold" style={styles.flex}>
          {slot.award_name}
        </ThemedText>
        {slot.nominated > 0 ? <ThemedText type="smallBold">✓</ThemedText> : null}
      </View>
      {slot.team_name ? <ThemedText type="small">{slot.team_name}</ThemedText> : null}
      <ThemedText type="small" themeColor="textSecondary">
        {nominateLabel(slot.nominations_each)} · {nominationsCloseLabel(slot.closes_at)}
      </ThemedText>
    </PressableCard>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  flex: {
    flex: 1,
  },
});
