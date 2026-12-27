import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { RoundFindings } from '@/components/round-findings';
import { ThemedText } from '@/components/themed-text';
import { Button, ChipGroup, ConfirmDelete, ErrorText, TextField } from '@/components/ui';
import { shortDate, type AuditRound } from '@/lib/assessments';
import { FINDING_LABELS, FINDING_NOTE_MAX, canSignOff, type Finding, type RoundFinding } from '@/lib/selection-findings';
import { supabase } from '@/lib/supabase';

/**
 * The auditor's one job in a round they otherwise only read: once it has
 * finished, sign it off as No concerns, or Something to follow up with a note.
 * They can sign again; each sign-off is kept.
 */
export function RoundSignOff({ round }: { round: AuditRound }) {
  const [findings, setFindings] = useState<RoundFinding[] | null>(null);
  const [finding, setFinding] = useState<Finding | null>(null);
  const [note, setNote] = useState('');
  const [again, setAgain] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase.rpc('selection_round_findings_list', { p_round_id: round.id });
    if (loadError) {
      setError(loadError.message);
      return;
    }
    setFindings((data as RoundFinding[] | null) ?? []);
  }, [round.id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function sign() {
    setBusy(true);
    setError(null);
    const { error: signError } = await supabase.rpc('sign_off_selection_round', {
      p_round_id: round.id,
      p_finding: finding,
      p_note: note.trim() || null,
    });
    setBusy(false);
    if (signError) {
      setError(signError.message);
      return;
    }
    setFinding(null);
    setNote('');
    setAgain(false);
    await load();
  }

  if (!findings) return <ErrorText>{error}</ErrorText>;

  const signed = findings.some((f) => f.mine && !f.replaced_at);
  const missingNote = finding === 'follow_up' && !note.trim();

  return (
    <>
      {!canSignOff(round) ? (
        <ThemedText type="small">
          You can sign this round off after its last day, {shortDate(round.ends_on)}. We’ll put it in your to-dos.
        </ThemedText>
      ) : signed && !again ? (
        <Button title="Sign off again" variant="secondary" onPress={() => setAgain(true)} />
      ) : (
        <>
          <ThemedText type="small">
            Read the report’s Things to check and as many athletes as you need to. Then say what you found.
          </ThemedText>
          <ChipGroup
            label="What did you find?"
            options={(Object.keys(FINDING_LABELS) as Finding[]).map((value) => ({ value, label: FINDING_LABELS[value] }))}
            selected={finding ? [finding] : []}
            onToggle={setFinding}
          />
          {finding ? (
            <>
              <TextField
                label={finding === 'follow_up' ? 'What needs following up' : 'Note (optional)'}
                value={note}
                onChangeText={setNote}
                multiline
                maxLength={FINDING_NOTE_MAX}
                placeholder={finding === 'follow_up' ? 'For example, two athletes had nothing written about them' : undefined}
              />
              <ThemedText type="small" themeColor="textSecondary">
                Don’t name an athlete. The admins and the committee read this.
              </ThemedText>
              {missingNote ? null : (
                <ConfirmDelete
                  key={finding}
                  main
                  title="Sign off"
                  warning={`You’re signing this round off as “${FINDING_LABELS[finding]}”. Your name and today’s date go with it. You can sign again, and each one is kept.`}
                  confirmTitle="Sign now"
                  busy={busy}
                  onConfirm={sign}
                />
              )}
            </>
          ) : null}
        </>
      )}
      <ErrorText>{error}</ErrorText>
      <RoundFindings findings={findings} />
    </>
  );
}
