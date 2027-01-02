import { router } from 'expo-router';

import { OwnRow } from '@/components/task-row';
import { actionDetail, type DailyAction } from '@/lib/daily-actions';

/**
 * One of the member's own daily actions: the circle ticks it off for today (or
 * takes it back), the rest opens it. Never red or amber. On a rest day or
 * while it's paused there is nothing to tick.
 */
export function DailyActionRow({
  action,
  onToggle,
  divider,
}: {
  action: DailyAction;
  onToggle: (action: DailyAction, done: boolean) => void;
  divider: boolean;
}) {
  const done = action.done_today;
  return (
    <OwnRow
      title={action.title}
      detail={actionDetail(action)}
      done={done}
      hint="Opens it so you can change, pause or delete it"
      onToggle={action.due_today ? () => onToggle(action, !done) : undefined}
      onOpen={() => router.push({ pathname: '/tasks/daily/[id]', params: { id: action.id } })}
      divider={divider}
    />
  );
}
