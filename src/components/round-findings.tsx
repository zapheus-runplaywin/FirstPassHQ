import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { CardGrid } from '@/components/columns';
import { Fold } from '@/components/member-tabs';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import {
  FINDING_LABELS,
  FINDING_NOTE_MAX,
  findingLine,
  fitLines,
  followUpLine,
  needsFollowUp,
  type RoundFinding,
} from '@/lib/selection-findings';
import { supabase } from '@/lib/supabase';

/**
 * What a round's auditors signed: the finding, its note and how the club
 * followed it up. An admin (`onFollowedUp`) says how, once. Sign-offs since
 * replaced are kept in a fold.
 */
export function RoundFindings({ findings, onFollowedUp }: { findings: RoundFinding[]; onFollowedUp?: () => Promise<void> }) {
  const now = findings.filter((f) => !f.replaced_at);
  const before = findings.filter((f) => f.replaced_at);
  return (
    <>
      {now.length > 0 ? (
        <CardGrid gap={Spacing.four}>
          {now.map((f) => (
            <FindingCard key={f.id} finding={f} onFollowedUp={onFollowedUp} />
          ))}
        </CardGrid>
      ) : null}
      {before.length > 0 ? (
        <Fold title={`Signed before (${before.length})`}>
          {before.map((f) => (
            <FindingCard key={f.id} finding={f} />
          ))}
        </Fold>
      ) : null}
    </>
  );
}

function FindingCard({ finding, onFollowedUp }: { finding: RoundFinding; onFollowedUp?: () => Promise<void> }) {
  const [writing, setWriting] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const open = needsFollowUp(finding);

  async function save() {
    if (!note.trim()) {
      setError('Say how it was followed up.');
      return;
    }
    setBusy(true);
    setError(null);
    const { error: saveError } = await supabase.rpc('admin_follow_up_finding', { p_finding_id: finding.id, p_note: note.trim() });
    setBusy(false);
    if (saveError) {
      setError(saveError.message);
      return;
    }
    setWriting(false);
    await onFollowedUp?.();
  }

  return (
    <Card style={styles.card}>
      <ThemedText type="cardTitle">{FINDING_LABELS[finding.finding]}</ThemedText>
      {fitLines(finding).map((line) => (
        <ThemedText key={line} type="small">
          {line}
        </ThemedText>
      ))}
      {finding.note ? <ThemedText type="small">{finding.note}</ThemedText> : null}
      <ThemedText type="small" themeColor="textSecondary">
        {findingLine(finding)}
      </ThemedText>
      {finding.finding === 'follow_up' && (!finding.replaced_at || finding.followed_up_at) ? (
        <>
          <StatusLine tone={open ? 'attention' : 'done'} text={followUpLine(finding)} />
          {finding.follow_up_note ? <ThemedText type="small">{finding.follow_up_note}</ThemedText> : null}
        </>
      ) : null}
      {open && onFollowedUp ? (
        writing ? (
          <>
            <TextField
              label="How it was followed up"
              value={note}
              onChangeText={setNote}
              multiline
              maxLength={FINDING_NOTE_MAX}
              placeholder="For example, both athletes were seen again before the squad was named"
            />
            <ThemedText type="small" themeColor="textSecondary">
              Don’t name an athlete. The auditor and the committee read this, and it can’t be changed later.
            </ThemedText>
            <ErrorText>{error}</ErrorText>
            <Button title="Save" busy={busy} onPress={save} />
            <Button title="Cancel" variant="secondary" onPress={() => setWriting(false)} />
          </>
        ) : (
          <Button title="Say how it was followed up" onPress={() => setWriting(true)} />
        )
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.two },
});
