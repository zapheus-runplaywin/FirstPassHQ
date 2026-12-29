import { router, useFocusEffect } from 'expo-router';
import { Fragment, useCallback, useState } from 'react';

import { CardGrid } from '@/components/columns';
import { Fold } from '@/components/member-tabs';
import { AnswerLines } from '@/components/selector-answers';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Card, ErrorText, PressableCard } from '@/components/ui';
import { auditedPlaceLine, auditedStatusLine, VIEW_DIFFERS, type AuditedProposal } from '@/lib/proposed-teams';
import { supabase } from '@/lib/supabase';

/**
 * What was proposed from a round, for its auditor: which selectors agree, and
 * each athlete's place beside what every selector recommended (SEL-34).
 * Tapping an athlete compares the words. Older proposals are kept in a fold.
 */
export function AuditProposals({ roundId }: { roundId: string }) {
  const [proposals, setProposals] = useState<AuditedProposal[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      supabase.rpc('auditor_round_proposals', { p_round_id: roundId }).then(({ data, error: loadError }) => {
        setError(loadError?.message ?? null);
        if (!loadError) setProposals((data as AuditedProposal[] | null) ?? []);
      });
    }, [roundId]),
  );

  if (!proposals) return <ErrorText>{error}</ErrorText>;
  if (proposals.length === 0) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        The head coach hasn’t proposed a squad or team from this round yet.
      </ThemedText>
    );
  }
  const older = proposals.filter((p) => !p.latest);
  return (
    <>
      {proposals
        .filter((p) => p.latest)
        .map((p) => (
          <Fragment key={p.id}>
            <ThemedText type="section">{p.team_name}</ThemedText>
            <Header proposal={p} />
            <Athletes proposal={p} roundId={roundId} />
          </Fragment>
        ))}
      {older.length > 0 ? (
        <Fold title={`Proposed before (${older.length})`}>
          {older.map((p) => (
            <Header key={p.id} proposal={p} named />
          ))}
        </Fold>
      ) : null}
    </>
  );
}

/** Those to look at again first, then everyone else. */
function Athletes({ proposal, roundId }: { proposal: AuditedProposal; roundId: string }) {
  const differ = proposal.athletes.filter((a) => a.differs);
  const rest = proposal.athletes.filter((a) => !a.differs);
  const grid = (athletes: AuditedProposal['athletes']) => (
    <CardGrid>
      {athletes.map((a) => {
        const place = auditedPlaceLine({ ...proposal, status: proposal.status === 'confirmed' ? 'confirmed' : 'sent', ...a });
        return (
          <PressableCard
            key={a.id}
            onPress={() => router.push({ pathname: '/audits/athlete', params: { round: roundId, athlete: a.id } })}>
            <ThemedText type="cardTitle">{a.name ?? 'Athlete'}</ThemedText>
            <StatusLine text={place.text} tone={place.differs ? 'attention' : 'quiet'} />
            <ThemedText type="small" themeColor="textSecondary">
              {a.signed.length === 0
                ? 'No selector has signed a summary'
                : a.signed.map((s) => `${s.name ?? 'A selector'}: ${s.recommendation ?? 'no recommendation'}`).join('\n')}
            </ThemedText>
            {a.differs ? <DifferenceReason reason={a.difference_reason} /> : null}
          </PressableCard>
        );
      })}
    </CardGrid>
  );
  return (
    <>
      {differ.length > 0 ? (
        <>
          <ThemedText type="smallBold">{`${VIEW_DIFFERS} (${differ.length})`}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            No other selector recommended this place. It can be a fair difference of opinion: read the reason, and check
            it against what was signed.
          </ThemedText>
          {grid(differ)}
        </>
      ) : null}
      {proposal.left_out_later ? (
        <ThemedText type="small" themeColor="textSecondary">
          Athletes in no team are compared once every team of the squad has been proposed.
        </ThemedText>
      ) : null}
      {differ.length > 0 && rest.length > 0 ? <ThemedText type="smallBold">{`Everyone else (${rest.length})`}</ThemedText> : null}
      {grid(rest)}
    </>
  );
}

function DifferenceReason({ reason }: { reason: string | null | undefined }) {
  return (
    <ThemedText type="small">{reason ? `The head coach’s reason: ${reason}` : 'The head coach gave no reason'}</ThemedText>
  );
}

/** On an athlete's Compare tab: that no other selector agrees, and why. */
export function ViewDiffers({ differs, reason }: { differs?: boolean; reason?: string | null }) {
  if (!differs) return null;
  return (
    <>
      <StatusLine text={VIEW_DIFFERS} tone="attention" />
      <DifferenceReason reason={reason} />
    </>
  );
}

function Header({ proposal, named = false }: { proposal: AuditedProposal; named?: boolean }) {
  return (
    <Card>
      {named ? <ThemedText type="cardTitle">{proposal.team_name}</ThemedText> : null}
      <ThemedText type="small">{auditedStatusLine(proposal)}</ThemedText>
      {proposal.agreement ? (
        <AnswerLines agreement={proposal.agreement} selectors={proposal.selectors} />
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          Sent before selectors were asked whether they agree.
        </ThemedText>
      )}
    </Card>
  );
}
