import { router } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Button, Card } from '@/components/ui';
import { clubToday } from '@/lib/club-time';
import {
  activeExercises,
  planCount,
  planTitles,
  reviewLabel,
  type InjuryRehab,
  type RehabPlan,
} from '@/lib/rehab';

/**
 * The rehab exercises on an injury's page: each plan in two lines, and the
 * way to all of it. Kept in view while a clearance is written, because a
 * physio may want the counts beside them; they never decide it (INJ-23).
 */
export function RehabCard({ rehab }: { rehab: InjuryRehab }) {
  const today = clubToday();
  const open = () => router.push({ pathname: '/injuries/rehab', params: { id: rehab.injury_id } });
  const mine = rehab.plans.find((p) => p.source === rehab.side);
  const canStart = rehab.can_start && !(mine && activeExercises(mine).length > 0);
  if (rehab.plans.length === 0 && !canStart) return null;
  return (
    <Card>
      <ThemedText type="cardTitle">Rehab exercises</ThemedText>
      {rehab.plans.map((plan) => (
        <PlanLines key={plan.source} plan={plan} rehab={rehab} today={today} />
      ))}
      {rehab.plans.length > 0 ? (
        <Button title="See the exercises" variant="secondary" onPress={open} />
      ) : null}
      {canStart ? (
        <Button
          title={rehab.side === 'club' ? 'Set rehab exercises' : 'Add another physio’s exercises'}
          variant="secondary"
          onPress={() =>
            router.push({ pathname: '/injuries/rehab-exercise', params: { id: rehab.injury_id } })
          }
        />
      ) : null}
    </Card>
  );
}

function PlanLines({ plan, rehab, today }: { plan: RehabPlan; rehab: InjuryRehab; today: string }) {
  const count = activeExercises(plan).length;
  const counted = rehab.side === null ? null : planCount(plan);
  const state =
    count === 0 ? 'Ended' : rehab.open ? reviewLabel(plan, today) : 'Finished with the injury';
  return (
    <>
      <ThemedText type="smallBold">
        {planTitles[plan.source]}
        {count > 0 ? `: ${count} ${count === 1 ? 'exercise' : 'exercises'}` : ''}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {[counted, state].filter(Boolean).join(' · ')}
      </ThemedText>
    </>
  );
}
