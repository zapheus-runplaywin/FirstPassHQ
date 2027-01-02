import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { ChipGroup } from '@/components/ui';
import { EVERY_DAY, WEEK } from '@/lib/daily-actions';

const STREAK_HINT =
  'Tick it off on its days to build a streak. Other days are rest days and never break it, and one missed day a week is forgiven.';

type Choice = 'once' | 'every' | 'some';

/**
 * How often a member's own task comes back: once (null), every day, or on the
 * days they pick. Days left out are rest days.
 */
export function RepeatField({
  days,
  onChange,
  once = false,
  hint = STREAK_HINT,
}: {
  days: number[] | null;
  onChange: (days: number[] | null) => void;
  /** Offers Once as well, for a new task. */
  once?: boolean;
  /** What picking the days does, under them. */
  hint?: string;
}) {
  // Picking all seven one by one shouldn't close the days under their finger.
  const [picking, setPicking] = useState(days !== null && days.length < EVERY_DAY.length);
  const choice: Choice = days === null ? 'once' : picking ? 'some' : 'every';
  const options: { value: Choice; label: string }[] = [
    { value: 'every', label: 'Every day' },
    { value: 'some', label: 'Some days' },
  ];

  function choose(next: Choice) {
    setPicking(next === 'some');
    if (next === 'once') onChange(null);
    else if (next === 'every') onChange(EVERY_DAY);
    else if (choice !== 'some') onChange([]);
  }

  function toggle(value: string) {
    const day = Number(value);
    const now = days ?? [];
    onChange(now.includes(day) ? now.filter((d) => d !== day) : [...now, day].sort((a, b) => a - b));
  }

  return (
    <>
      <ChipGroup
        label="Repeat"
        options={once ? [{ value: 'once', label: 'Once' }, ...options] : options}
        selected={[choice]}
        onToggle={choose}
      />
      {choice === 'some' ? (
        <ChipGroup
          label="Days"
          options={WEEK.map((d) => ({ value: String(d.value), label: d.label }))}
          selected={(days ?? []).map(String)}
          onToggle={toggle}
        />
      ) : null}
      {choice === 'once' ? null : (
        <ThemedText type="small" themeColor="textSecondary">
          {hint}
        </ThemedText>
      )}
    </>
  );
}
