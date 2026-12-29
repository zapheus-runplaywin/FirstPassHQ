import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import {
  agreementLine,
  allAgree,
  answerLine,
  auditLine,
  type Agreement,
  type ProposalAnswers,
  type SelectorAnswer,
} from '@/lib/proposed-teams';
import { supabase } from '@/lib/supabase';

/** How many agree, then each selector by name with their reason, for those who may read them. */
export function AnswerLines({ agreement, selectors }: { agreement: Agreement; selectors: SelectorAnswer[] | null }) {
  return (
    <>
      <StatusLine text={agreementLine(agreement)} tone={allAgree(agreement) ? 'done' : 'attention'} />
      {(selectors ?? []).map((s, n) => (
        <ThemedText key={n} type="small" themeColor="textSecondary">
          {answerLine(s)}
          {s.reason ? `: ${s.reason}` : s.reason_hidden ? '. Their reason names your child, so it isn’t shown to you.' : ''}
        </ThemedText>
      ))}
    </>
  );
}

/** Whether the selectors agree with a proposal, and for an admin where its audit stands (SEL-33, SEL-35). */
export function useProposalAnswers(proposalId: string | null) {
  const [loaded, setLoaded] = useState<{ id: string; answers: ProposalAnswers | null } | null>(null);
  useFocusEffect(
    useCallback(() => {
      if (!proposalId) return;
      supabase.rpc('team_proposal_answers_for', { p_proposal_id: proposalId }).then(({ data }) => {
        setLoaded({ id: proposalId, answers: (data as ProposalAnswers | null) ?? null });
      });
    }, [proposalId]),
  );
  return loaded && loaded.id === proposalId ? loaded.answers : null;
}

/** The same in the head coach's or admin's own card. An admin (`confirming`) gets counts, never who or why. */
export function SelectorAnswers({ answers, confirming = false }: { answers: ProposalAnswers | null; confirming?: boolean }) {
  if (!answers) return null;
  const audit = confirming && answers.audit ? auditLine(answers.audit) : null;
  return (
    <>
      {answers.agreement ? <AnswerLines agreement={answers.agreement} selectors={confirming ? null : answers.selectors} /> : null}
      {audit ? <StatusLine text={audit.text} tone={audit.ready ? 'done' : 'attention'} /> : null}
    </>
  );
}
