import { Platform, StyleSheet, Switch, View } from 'react-native';

import { DateField } from '@/components/date-field';
import { ThemedText } from '@/components/themed-text';
import { Card, ChipGroup, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { clubToday } from '@/lib/club-time';
import { type PhysioSeen, returnQuickPicks } from '@/lib/injuries';

export type InjuryDraft = {
  bodyArea: string;
  description: string;
  injuredOn: string | null;
  restrictions: string;
  expectedReturn: string | null;
  concussion: boolean;
};

export function emptyInjuryDraft(): InjuryDraft {
  return {
    bodyArea: '',
    description: '',
    injuredOn: clubToday(),
    restrictions: '',
    expectedReturn: null,
    concussion: false,
  };
}

/** What the draft is missing, in the words shown to the member, or null. */
export function injuryDraftProblem(draft: InjuryDraft, expectedBackRequired: boolean) {
  if (!draft.bodyArea.trim() || !draft.description.trim()) {
    return 'Say where the injury is and what happened.';
  }
  if (expectedBackRequired && !draft.expectedReturn) {
    return 'Choose when you expect to be back. A physio can change it later.';
  }
  return null;
}

/**
 * The fields for a new injury, used when an athlete or guardian reports one
 * and when a coach, manager or physio logs one at the time.
 */
export function InjuryFields({
  draft,
  onChange,
  describePlaceholder,
  expectedBackRequired = false,
}: {
  draft: InjuryDraft;
  onChange: (draft: InjuryDraft) => void;
  describePlaceholder: string;
  /** The athlete's own report has to say when; one logged at the time can leave it. */
  expectedBackRequired?: boolean;
}) {
  const theme = useTheme();
  const today = clubToday();
  const set = (patch: Partial<InjuryDraft>) => onChange({ ...draft, ...patch });
  const expectedBack = {
    label: 'Expected back',
    value: draft.expectedReturn,
    onChange: (expectedReturn: string | null) => set({ expectedReturn }),
    quickPicks: returnQuickPicks,
  };

  return (
    <>
      <TextField
        label="Where is the injury?"
        value={draft.bodyArea}
        onChangeText={(bodyArea) => set({ bodyArea })}
        placeholder="For example, left ankle"
        maxLength={100}
      />
      <TextField
        label="What happened?"
        value={draft.description}
        onChangeText={(description) => set({ description })}
        placeholder={describePlaceholder}
        multiline
        maxLength={4000}
      />
      <DateField
        label="When did it happen?"
        value={draft.injuredOn}
        onChange={(value) => set({ injuredOn: value })}
        quickPicks={[
          { label: 'Today', days: 0 },
          { label: 'Yesterday', days: -1 },
        ]}
        latest={today}
      />
      <TextField
        label="Restrictions (optional)"
        value={draft.restrictions}
        onChangeText={(restrictions) => set({ restrictions })}
        placeholder="For example, no jumping or tumbling"
        maxLength={1000}
      />
      {expectedBackRequired ? (
        <DateField {...expectedBack} />
      ) : (
        <DateField {...expectedBack} emptyLabel="Not sure yet" clearLabel="Not sure yet" />
      )}
      <View style={styles.group}>
        <Card style={styles.switchRow}>
          <ThemedText type="small" style={styles.grow}>
            Possible concussion: a knock to the head, face or neck, or any sign of concussion
          </ThemedText>
          <Switch
            accessibilityLabel="Possible concussion"
            value={draft.concussion}
            onValueChange={(concussion) => set({ concussion })}
            trackColor={{ true: theme.accent, false: theme.backgroundSelected }}
            thumbColor={theme.text}
            {...(Platform.OS === 'web' ? { activeThumbColor: theme.onAccent } : {})}
          />
        </Card>
        {draft.concussion ? (
          <ThemedText type="small" themeColor="textSecondary">
            If in doubt, sit them out. They need to see a doctor. Clearance needs a doctor’s
            clearance, can’t be asked for until the club’s minimum days have passed, and only a
            physio can endorse it.
          </ThemedText>
        ) : null}
      </View>
    </>
  );
}

/**
 * Whether the athlete has seen a physio about the injury and, when it wasn't
 * the club's or team's physio, who: their name and practice.
 */
export function PhysioSeenFields({
  value,
  onChange,
}: {
  value: PhysioSeen;
  onChange: (value: PhysioSeen) => void;
}) {
  const theme = useTheme();
  const set = (patch: Partial<PhysioSeen>) => onChange({ ...value, ...patch });
  return (
    <View style={styles.group}>
      <Card style={styles.switchRow}>
        <ThemedText type="small" style={styles.grow}>
          Seen a physio about it
        </ThemedText>
        <Switch
          accessibilityLabel="Seen a physio about it"
          value={value.seen}
          onValueChange={(seen) => set({ seen })}
          trackColor={{ true: theme.accent, false: theme.backgroundSelected }}
          thumbColor={theme.text}
          {...(Platform.OS === 'web' ? { activeThumbColor: theme.onAccent } : {})}
        />
      </Card>
      {value.seen ? (
        <ChipGroup
          label="Who did they see?"
          options={[
            { value: 'club', label: 'The club’s or team’s physio' },
            { value: 'other', label: 'Someone else' },
          ]}
          selected={value.club === null ? [] : [value.club ? 'club' : 'other']}
          onToggle={(choice) => set({ club: choice === 'club' })}
        />
      ) : null}
      {value.seen && value.club === false ? (
        <>
          <TextField
            label="Their name"
            value={value.name}
            onChangeText={(name) => set({ name })}
            placeholder="For example, Dr Sam Lee"
            maxLength={200}
          />
          <TextField
            label="Practice"
            value={value.practice}
            onChangeText={(practice) => set({ practice })}
            placeholder="For example, City Sports Physio"
            maxLength={200}
          />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.two },
  grow: { flex: 1 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
});
