import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { groupsWithSteps, type Criteria, type ReleaseParts, type ReleaseSummary } from '@/lib/assessments';

/** A tick row, like the admin's "Who it's for". */
export function Tick({
  label,
  ticked,
  onPress,
  disabled = false,
  note,
}: {
  label: string;
  ticked: boolean;
  onPress: () => void;
  disabled?: boolean;
  note?: string | null;
}) {
  return (
    <View>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={label}
        accessibilityState={{ checked: ticked, disabled }}
        disabled={disabled}
        onPress={onPress}
        style={[styles.box, disabled && styles.dim]}>
        <Icon name={ticked ? 'check-square' : 'square'} size={18} />
        <ThemedText type="small">{label}</ThemedText>
      </Pressable>
      {note ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
          {note}
        </ThemedText>
      ) : null}
    </View>
  );
}

/** Which parts of the head coach's own signed summary the athlete sees. A part left empty can't be ticked. */
export function ShareParts({
  criteria,
  summary,
  parts,
  onChange,
}: {
  criteria: Criteria;
  summary: ReleaseSummary;
  parts: ReleaseParts;
  onChange: (parts: ReleaseParts) => void;
}) {
  const [choosingGroups, setChoosingGroups] = useState(false);
  const total = criteria.groups.length;
  const rated = groupsWithSteps(criteria, summary);
  const noStep = total - rated.length;
  const toggleGroup = (key: string) =>
    onChange({ ...parts, groups: parts.groups.includes(key) ? parts.groups.filter((g) => g !== key) : [...parts.groups, key] });
  const text: [keyof Omit<ReleaseParts, 'groups'>, string, string | null][] = [
    ['strengths', 'Strengths', summary.strengths],
    ['priorities', 'Development priorities', summary.priorities],
    ['comments', 'Comments', summary.comments],
    ['recommendation', 'Recommendation', summary.recommendation],
  ];
  return (
    <View style={styles.parts}>
      <Tick
        label="Ratings"
        ticked={parts.groups.length > 0}
        disabled={rated.length === 0}
        onPress={() => onChange({ ...parts, groups: parts.groups.length > 0 ? [] : rated })}
        note={
          rated.length === 0
            ? 'Nothing rated'
            : parts.groups.length === total
              ? `All ${total} groups`
              : `${parts.groups.length} of ${total} groups`
        }
      />
      {rated.length > 0 ? (
        choosingGroups ? (
          <View style={styles.parts}>
            {criteria.groups
              .filter((g) => rated.includes(g.key))
              .map((g) => (
                <Tick key={g.key} label={g.name} ticked={parts.groups.includes(g.key)} onPress={() => toggleGroup(g.key)} />
              ))}
            {noStep > 0 ? (
              <ThemedText type="small" themeColor="textSecondary">
                {noStep === 1 ? '1 group has' : `${noStep} groups have`} no step in your summary
              </ThemedText>
            ) : null}
          </View>
        ) : (
          <Button title="Choose groups" variant="secondary" onPress={() => setChoosingGroups(true)} />
        )
      ) : null}
      {text.map(([key, label, value]) => {
        const empty = !value || !value.trim();
        return (
          <Tick
            key={key}
            label={label}
            ticked={!empty && parts[key]}
            disabled={empty}
            onPress={() => onChange({ ...parts, [key]: !parts[key] })}
            note={empty ? 'Nothing written' : key === 'recommendation' && !parts[key] ? 'Off unless you tick it' : null}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', gap: Spacing.two, paddingVertical: Spacing.one },
  dim: { opacity: 0.6 },
  note: { paddingLeft: Spacing.four },
  parts: { paddingLeft: Spacing.four, gap: Spacing.one },
});
