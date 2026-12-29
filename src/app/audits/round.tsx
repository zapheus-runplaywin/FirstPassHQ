import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';

import { AuditProposals } from '@/components/audit-proposals';
import { CardGrid } from '@/components/columns';
import { Screen } from '@/components/screen';
import { RoundSignOff } from '@/components/round-sign-off';
import { RoundTablets } from '@/components/selector-mode-start';
import { SelectionAuditReport } from '@/components/selection-audit-report';
import { ThemedText } from '@/components/themed-text';
import { ChipGroup, ErrorText, PressableCard } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { LEFT_LINE, auditAthleteLine, personHistoryLine, roundNumbers, roundTitle, shortRange, type AuditRound } from '@/lib/assessments';
import { supabase } from '@/lib/supabase';

/**
 * A round for its auditor, in five tabs: its athletes, the squads and teams
 * proposed beside what was signed (SEL-34), the audit report, who is on the
 * panel and auditing, and their sign-off once it has finished
 * (SEL-31), the only thing here they write.
 */
export default function AuditRoundScreen() {
  const { id, tab: openAt } = useLocalSearchParams<{ id: string; tab?: string }>();
  const [round, setRound] = useState<AuditRound | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'athletes' | 'teams' | 'report' | 'panel' | 'sign'>(openAt === 'sign' ? 'sign' : 'athletes');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase.rpc('auditor_selection_round', { p_round_id: id });
    if (loadError) {
      setError(loadError.message);
      return;
    }
    setError(null);
    setRound(data as AuditRound);
  }, [id]);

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

  if (!round) {
    return (
      <Screen>
        <ErrorText>{error}</ErrorText>
      </Screen>
    );
  }

  return (
    <Screen wide refreshing={refreshing} onRefresh={onRefresh}>
      <ThemedText type="subtitle" accessibilityRole="header">{roundTitle(round)}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {[round.team_name, roundNumbers(round), shortRange(round), round.criteria_set_name].filter(Boolean).join(' · ')}
        {round.closed ? ' · closed' : ''}
      </ThemedText>
      <ThemedText type="smallBold">You are auditing this round. You can read everything and change nothing. Sign it off when it has finished, or a squad or team is proposed.</ThemedText>
      <ChipGroup
        options={[
          { value: 'athletes' as const, label: `Athletes (${round.athletes.length})` },
          { value: 'teams' as const, label: 'Squad and teams' },
          { value: 'report' as const, label: 'Report' },
          { value: 'panel' as const, label: 'Selectors' },
          { value: 'sign' as const, label: 'Sign off' },
        ]}
        selected={[tab]}
        onToggle={setTab}
      />
      <ErrorText>{error}</ErrorText>

      {tab === 'athletes' ? (
        <>
          {round.athletes.length === 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              There are no athletes in {round.team_name} for you to check.
            </ThemedText>
          ) : (
            <CardGrid gap={Spacing.four}>
              {round.athletes.map((athlete) => (
                <PressableCard
                  key={athlete.id}
                  onPress={() => router.push({ pathname: '/audits/athlete', params: { round: round.id, athlete: athlete.id } })}>
                  <ThemedText type="cardTitle">{athlete.name ?? 'Athlete'}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {auditAthleteLine(athlete)}
                  </ThemedText>
                  {athlete.left ? (
                    <ThemedText type="small" themeColor="textSecondary">
                      {LEFT_LINE}
                    </ThemedText>
                  ) : null}
                  {athlete.feedback === 'shared' ? (
                    <ThemedText type="small" themeColor="textSecondary">
                      Feedback shared
                    </ThemedText>
                  ) : null}
                </PressableCard>
              ))}
            </CardGrid>
          )}
          {round.hidden > 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              {round.hidden === 1 ? '1 athlete isn’t' : `${round.hidden} athletes aren’t`} listed because you are
              their parent or guardian.
            </ThemedText>
          ) : null}
        </>
      ) : null}

      {tab === 'teams' ? <AuditProposals roundId={round.id} /> : null}

      {tab === 'report' ? <SelectionAuditReport roundId={round.id} /> : null}

      {tab === 'sign' ? <RoundSignOff round={round} /> : null}

      {tab === 'panel' ? (
        <>
          <ThemedText type="section">Selectors</ThemedText>
          {round.panel.length === 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              This round has no selectors.
            </ThemedText>
          ) : (
            round.panel.map((person) => (
              <ThemedText key={`${person.name}-${person.added_at}`} type="small">
                {personHistoryLine(person)}
              </ThemedText>
            ))
          )}
          <ThemedText type="section">Auditors</ThemedText>
          {round.auditors.map((person) => (
            <ThemedText key={`${person.name}-${person.added_at}`} type="small">
              {personHistoryLine(person)}
            </ThemedText>
          ))}
          <RoundTablets roundId={round.id} />
        </>
      ) : null}
    </Screen>
  );
}
