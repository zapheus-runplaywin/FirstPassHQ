import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';

import { CardGrid } from '@/components/columns';
import { Fold } from '@/components/member-tabs';
import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ChipGroup, ConfirmDelete, ErrorText, TextField } from '@/components/ui';
import { formatDateString, toDateString } from '@/lib/injuries';
import {
  REASON_MAX,
  placeLabel,
  signedLine,
  type ProposalToAnswer,
  type RoundProposals,
  type SignedAthlete,
} from '@/lib/proposed-teams';
import { supabase } from '@/lib/supabase';

type Answer = 'agree' | 'disagree';
const ANSWERS: { value: Answer; label: string }[] = [
  { value: 'agree', label: 'Agree' },
  { value: 'disagree', label: 'Don’t agree' },
];
const day = (at: string) => formatDateString(toDateString(new Date(at)));

/**
 * A selector reads the squad or team the head coach proposed and says whether
 * they agree (SEL-33). Nobody's place is shown until they have signed for
 * every athlete, so their own view comes first, and their own child is never
 * in it. Not agreeing needs a reason, and never stops an admin confirming.
 */
export default function AgreeScreen() {
  const { round, team } = useLocalSearchParams<{ round: string; team?: string }>();
  const [loaded, setLoaded] = useState<RoundProposals | null>(null);
  const [signed, setSigned] = useState<Record<string, SignedAthlete>>({});
  const [chosen, setChosen] = useState<string | null>(team ?? null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const args = { p_round_id: round };
    const [proposals, signedRows] = await Promise.all([
      supabase.rpc('selector_round_proposals', args),
      supabase.rpc('selection_round_signed', args),
    ]);
    setError(proposals.error?.message ?? null);
    if (proposals.error) return;
    setLoaded(proposals.data as RoundProposals);
    setSigned(Object.fromEntries(((signedRows.data as SignedAthlete[] | null) ?? []).map((a) => [a.athlete_id, a])));
  }, [round]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  if (!loaded) {
    return (
      <Screen>
        <ErrorText>{error}</ErrorText>
      </Screen>
    );
  }

  const { proposals, left_to_sign: left, hidden } = loaded;
  const proposal = proposals.find((p) => p.team_id === chosen) ?? proposals[0];

  return (
    <Screen wide refreshing={refreshing} onRefresh={onRefresh}>
      <ErrorText>{error}</ErrorText>
      {!proposal ? (
        <ThemedText type="small" themeColor="textSecondary">
          The head coach hasn’t proposed a squad or team from this round yet. We’ll put it in your to-dos when they do.
        </ThemedText>
      ) : left > 0 ? (
        <Card>
          <ThemedText type="cardTitle">Sign your summaries first</ThemedText>
          <ThemedText type="small">
            {`You have ${left} ${left === 1 ? 'summary' : 'summaries'} left to sign. Then you’ll see what the head coach proposed, so your own view comes first.`}
          </ThemedText>
          <Button
            title="Go to your summaries"
            onPress={() => router.push({ pathname: '/assessments/round', params: { id: round, filter: 'unsigned' } })}
          />
        </Card>
      ) : (
        <>
          {proposals.length > 1 ? (
            <ChipGroup
              label="Squad or team"
              options={proposals.map((p) => ({ value: p.team_id, label: p.team_name }))}
              selected={[proposal.team_id]}
              onToggle={setChosen}
            />
          ) : null}
          <Proposal key={proposal.id} proposal={proposal} hidden={hidden} signed={signed} onAnswered={load} />
        </>
      )}
    </Screen>
  );
}

function Proposal({
  proposal,
  hidden,
  signed,
  onAnswered,
}: {
  proposal: ProposalToAnswer;
  hidden: number;
  signed: Record<string, SignedAthlete>;
  onAnswered: () => Promise<void>;
}) {
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [reason, setReason] = useState('');
  const [again, setAgain] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mine = proposal.my_answer;
  const waiting = proposal.status === 'sent';
  const placed = proposal.athletes.filter((a) => a.place);
  const without = proposal.athletes.filter((a) => !a.place && !a.left_to_admin);
  const left = proposal.athletes.filter((a) => a.left_to_admin);

  async function send() {
    setBusy(true);
    const { error: sendError } = await supabase.rpc('answer_team_proposal', {
      p_proposal_id: proposal.id,
      p_agrees: answer === 'agree',
      p_reason: answer === 'disagree' ? reason.trim() : null,
    });
    setBusy(false);
    setError(sendError?.message ?? null);
    if (sendError) return;
    setAnswer(null);
    setReason('');
    setAgain(false);
    await onAnswered();
  }

  const athleteCard = (a: ProposalToAnswer['athletes'][number]) => (
    <Card key={a.id}>
      <ThemedText type="cardTitle">{a.name ?? 'Athlete'}</ThemedText>
      <ThemedText type="small">{placeLabel(proposal.kind, a.place)}</ThemedText>
      {signed[a.id] ? (
        <ThemedText type="small" themeColor="textSecondary">
          {signed[a.id].signed.map(signedLine).join('\n')}
        </ThemedText>
      ) : null}
    </Card>
  );

  return (
    <>
      <Card>
        <ThemedText type="cardTitle">{proposal.team_name}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {proposal.sent_by_me ? 'You proposed this' : `Proposed by ${proposal.sent_by_name ?? 'the head coach'}`}{' '}
          {day(proposal.sent_at)}
        </ThemedText>
        {proposal.status === 'confirmed' && proposal.answered_at ? (
          <StatusLine
            tone="done"
            text={`An admin confirmed it ${day(proposal.answered_at)}${proposal.changed ? ', with changes' : ''}`}
          />
        ) : null}
        {mine ? (
          <StatusLine tone="done" text={`You said you ${mine.agrees ? 'agree' : 'don’t agree'}, ${day(mine.answered_at)}`} />
        ) : null}
        {mine?.reason ? <ThemedText type="small">{mine.reason}</ThemedText> : null}
      </Card>

      <CardGrid>{placed.map(athleteCard)}</CardGrid>
      {without.length > 0 ? (
        <Fold title={`${proposal.kind === 'squad' ? 'Not staying' : 'Not in this team'} (${without.length})`}>
          <CardGrid>{without.map(athleteCard)}</CardGrid>
        </Fold>
      ) : null}
      {left.length > 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          {`An admin decides ${left.map((a) => a.name ?? 'one athlete').join(' and ')}, because the head coach is their parent or guardian, or is them.`}
        </ThemedText>
      ) : null}
      {hidden > 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          {hidden === 1 ? '1 athlete isn’t' : `${hidden} athletes aren’t`} shown because you are their parent or
          guardian. Your answer is about everyone else.
        </ThemedText>
      ) : null}

      {proposal.sent_by_me || !waiting ? null : mine && !again ? (
        <Button title="Change your answer" variant="secondary" onPress={() => setAgain(true)} />
      ) : (
        <>
          <ChipGroup label="Do you agree?" options={ANSWERS} selected={answer ? [answer] : []} onToggle={setAnswer} />
          {answer === 'disagree' ? (
            <TextField
              label="Why you don’t agree"
              value={reason}
              onChangeText={setReason}
              multiline
              maxLength={REASON_MAX}
              placeholder="For example, the trial and the round before showed different things"
            />
          ) : null}
          {answer ? (
            <ThemedText type="small" themeColor="textSecondary">
              The head coach and the round’s auditors see your name, your answer and any reason. Admins and the
              committee only see how many agree.
            </ThemedText>
          ) : null}
          {answer && (answer === 'agree' || reason.trim()) ? (
            <ConfirmDelete
              key={answer}
              main
              title="Send your answer"
              warning={
                answer === 'agree'
                  ? 'You’re saying you agree with this. You can change it until an admin confirms it, and each answer is kept.'
                  : 'You’re saying you don’t agree with this. It doesn’t stop it: talk to the head coach too. You can change it until an admin confirms it, and each answer is kept.'
              }
              confirmTitle="Send now"
              busy={busy}
              onConfirm={send}
            />
          ) : null}
        </>
      )}
      <ErrorText>{error}</ErrorText>
    </>
  );
}
