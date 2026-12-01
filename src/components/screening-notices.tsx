import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { formatDate, parseDate } from '@/lib/age';
import { clubToday } from '@/lib/club-time';
import { localDay } from '@/lib/reports';
import { barringNotices, screeningNoticeLabels } from '@/lib/safety';
import { supabase } from '@/lib/supabase';
import type { ScreeningNotice } from '@/lib/types';

/** The club's today as DD/MM/YYYY, for date fields. */
function todayText() {
  return formatDate(clubToday());
}

/**
 * Notices from the Working with Children Screening Unit about a member, and
 * what the club did, on their admin page. A notice is recorded in steps on a
 * screen of its own (src/app/admin/screening-notice.tsx). One that bars them
 * from child-related work stands them down at once, and waits here until an
 * admin records telling the governing body.
 */
export function ScreeningNotices({ memberId }: { memberId: string }) {
  const [notices, setNotices] = useState<ScreeningNotice[]>([]);
  const [toldOn, setToldOn] = useState(todayText());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('screening_notices')
      .select('*')
      .eq('profile_id', memberId)
      .order('received_on', { ascending: false });
    setNotices((data as ScreeningNotice[] | null) ?? []);
  }, [memberId]);

  // Again whenever the page shows, so a notice recorded in the steps is here on the way back.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function reported(notice: ScreeningNotice) {
    const on = parseDate(toldOn);
    if (!on) {
      setError('Enter the date you told them as DD/MM/YYYY.');
      return;
    }
    setBusy(true);
    setError(null);
    const { error: rpcError } = await supabase.rpc('admin_screening_notice_reported', {
      p_notice_id: notice.id,
      p_told_on: on,
    });
    setBusy(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    await load();
  }

  const waiting = notices.filter(
    (n) => barringNotices.includes(n.kind) && !n.governing_body_told_on,
  );

  return (
    <View style={styles.group}>
      <ThemedText type="smallBold">Screening Unit notices</ThemedText>
      {notices.map((n) => (
        <Card key={n.id}>
          <ThemedText type="small">
            {screeningNoticeLabels[n.kind]}, received {formatDate(n.received_on)}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {n.action}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Recorded {localDay(n.recorded_at)} by {n.recorded_by_name ?? 'a former admin'}
            {n.governing_body_told_on
              ? `. Governing body told ${formatDate(n.governing_body_told_on)} (recorded by ${n.governing_body_told_by_name ?? 'a former admin'}).`
              : barringNotices.includes(n.kind)
                ? '. Governing body not told yet.'
                : '.'}
          </ThemedText>
        </Card>
      ))}
      {waiting.length > 0 ? (
        <>
          <StatusLine text="Tell the governing body in writing, then record the date." tone="attention" />
          <TextField
            label="Date you told them"
            value={toldOn}
            onChangeText={setToldOn}
            placeholder="DD/MM/YYYY"
            keyboardType="numbers-and-punctuation"
            maxLength={10}
          />
          {waiting.map((n) => (
            <Button
              key={n.id}
              title={`Governing body told: ${screeningNoticeLabels[n.kind].toLowerCase()}`}
              variant="secondary"
              onPress={() => reported(n)}
              busy={busy}
            />
          ))}
        </>
      ) : null}
      <ErrorText>{error}</ErrorText>
      <Button
        title="Record a notice"
        variant="secondary"
        onPress={() => router.push({ pathname: '/admin/screening-notice', params: { id: memberId } })}
      />
      <ThemedText type="small" themeColor="textSecondary">
        Record every notice the Screening Unit sends about them, in steps. An interim negative
        notice, negative notice, interstate decision or cancelled card stands them down straight
        away.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.two },
});
