import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { formatDate } from '@/lib/age';
import { useClub } from '@/lib/club';
import { localDay } from '@/lib/reports';
import { wwccRecordIssues, wwccStatus, wwccValidationLabels } from '@/lib/safety';
import { supabase } from '@/lib/supabase';
import type { Profile, WwccSubmission } from '@/lib/types';
import { checkButtonTitles, checkNeeded, checkStart } from '@/lib/wwcc-check';

/**
 * How a member's recorded card was last checked: how, when and by whom, the
 * name on it and whether it's registered with the club, then what is still
 * to do about it (never checked, checked over a year ago, not registered).
 */
export function WwccCheckRecord({
  member,
  validatorName,
}: {
  member: Profile;
  /** Who checked the card last, by their member id. */
  validatorName: (id: string) => string;
}) {
  const club = useClub();
  const issues = wwccRecordIssues(member);
  return (
    <>
      {member.wwcc_validated_at ? (
        <ThemedText type="small" themeColor="textSecondary">
          {wwccValidationLabels[member.wwcc_validation_method ?? 'online']} on{' '}
          {localDay(member.wwcc_validated_at)} by{' '}
          {member.wwcc_validated_by ? validatorName(member.wwcc_validated_by) : 'a former admin'}
          {member.wwcc_card_name ? `. Name on card: ${member.wwcc_card_name}` : ''}.
          {member.wwcc_unit_linked_at
            ? ` Registered with ${club.name} on ${localDay(member.wwcc_unit_linked_at)}.`
            : ''}
        </ThemedText>
      ) : null}
      {issues.length > 0 ? <StatusLine text={`${issues.join('. ')}.`} tone="attention" /> : null}
    </>
  );
}

/**
 * A member's Working With Children Check on their admin page: the card on
 * record, how it was last checked, a card they sent in that is waiting, and
 * one button that opens the steps to check it (src/app/admin/wwcc-check.tsx).
 * Nothing is typed here: the card, the check and registering it with the
 * club are recorded together at the end of those steps. Not shown on an
 * admin's own page, where they send their card to another admin instead.
 */
export function WwccCard({
  member,
  validatorName,
  optional = false,
}: {
  member: Profile;
  validatorName: (id: string) => string;
  /** A guest's card: they don't need one, so a missing card isn't a problem. */
  optional?: boolean;
}) {
  const [submission, setSubmission] = useState<WwccSubmission | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabase.rpc('admin_wwcc_submissions');
    setSubmission(
      ((data as WwccSubmission[] | null) ?? []).find((s) => s.profile_id === member.id) ?? null,
    );
  }, [member.id]);

  // Again whenever the page shows, so a card checked in the steps is gone on the way back.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const status = wwccStatus(member);
  const start = checkStart(member, submission);
  const current = status.kind === 'current' || status.kind === 'expiring';

  return (
    <View style={styles.group}>
      {submission ? (
        <Card style={styles.group}>
          <ThemedText type="smallBold">Card they sent in</ThemedText>
          <ThemedText type="small">
            {submission.card_number}, expires {formatDate(submission.expires_on)}. Name on the
            card: {submission.card_name}. Sent {localDay(submission.submitted_at)}.
          </ThemedText>
          <StatusLine text="It doesn’t count until you’ve checked it." tone="attention" />
        </Card>
      ) : null}
      {member.wwcc_number ? (
        <View>
          <Detail label="Card number" value={member.wwcc_number} />
          <Detail label="Expires" value={formatDate(member.wwcc_expires_on)} />
        </View>
      ) : null}
      {(status.problem || status.kind === 'expiring') && !(optional && !member.wwcc_number) ? (
        <StatusLine text={`${status.label}.`} tone="attention" />
      ) : null}
      {current ? <WwccCheckRecord member={member} validatorName={validatorName} /> : null}
      <Button
        title={checkButtonTitles[start]}
        variant={
          checkNeeded(member, submission) && !(optional && !member.wwcc_number && !submission)
            ? 'primary'
            : 'secondary'
        }
        onPress={() => router.push({ pathname: '/admin/wwcc-check', params: { id: member.id } })}
      />
      <ThemedText type="small" themeColor="textSecondary">
        Four steps: the card, checking it with the Screening Unit, registering it with the club,
        then confirm. Do it when they join, when the card is renewed, and at least once a year.
      </ThemedText>
    </View>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detail}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="small">{value || '—'}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.two },
  detail: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.three },
});
