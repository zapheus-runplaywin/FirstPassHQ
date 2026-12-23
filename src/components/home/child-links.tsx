/**
 * A parent's child in Family (one card, with what needs the parent on it) and
 * the child's own page (everything the parent opens for that child). What
 * each says is worked out in src/lib/children.ts.
 */
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { CardGrid, useInCardGrid } from '@/components/columns';
import { WeekLine } from '@/components/home/child-week';
import { FeatureCard, StatusLine } from '@/components/home/feature-card';
import { Icon } from '@/components/icon';
import { RowGroup } from '@/components/row-group';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import {
  childLinks,
  childStatus,
  type ChildFacts,
  type ChildLink,
  type ChildWeekLine,
  type MyChild,
} from '@/lib/children';
import { useClub } from '@/lib/club';
import { firstName } from '@/lib/home-labels';
import { useCanSeeInjuries } from '@/lib/injuries';

/**
 * One child in Family: their name, how they're going (what's next, sessions,
 * check-ins, injuries), then anything that needs the parent. It opens their page.
 */
export function ChildCard({
  child,
  week,
  facts,
}: {
  child: MyChild;
  week: ChildWeekLine[];
  facts: ChildFacts;
}) {
  const theme = useTheme();
  // In a CardGrid row, every card is as tall as the tallest.
  const inGrid = useInCardGrid();
  const status = childStatus(child, facts);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() =>
        router.push({ pathname: '/child/[id]', params: { id: child.id, name: child.name } })
      }
      style={({ pressed }) => [
        styles.card,
        inGrid && styles.fill,
        { backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement },
      ]}>
      <View style={styles.name}>
        <ThemedText type="cardTitle" style={styles.grow}>
          {child.name}
        </ThemedText>
        <Icon name="chevron-right" size={18} color={theme.textSecondary} />
      </View>
      {week.map((line) => (
        <WeekLine key={line.key} line={line} />
      ))}
      {status.length > 0 ? (
        <View
          style={[
            styles.status,
            week.length > 0 && [styles.divided, { borderTopColor: theme.backgroundSelected }],
          ]}>
          {status.map((line) => (
            <StatusLine
              key={line.key}
              text={line.text}
              tone={line.attention ? 'attention' : 'quiet'}
            />
          ))}
        </View>
      ) : null}
    </Pressable>
  );
}

/** What the parent decides for the child, apart from the child's own records. */
const DECIDES: ChildLink['key'][] = ['consent', 'medical', 'records'];

/**
 * Everything a parent opens for one child, in the same order every time. In
 * the narrower of two columns (`grouped`) they are rows in two cards: the
 * child's records, then what the parent decides.
 */
export function ChildLinks({
  child,
  facts,
  grouped = false,
}: {
  child: MyChild;
  facts: ChildFacts;
  grouped?: boolean;
}) {
  const { profile } = useAuth();
  const { features } = useClub();
  const canSeeInjuries = useCanSeeInjuries();
  const links = childLinks(child, {
    features,
    injuries: features.injuries && canSeeInjuries,
    verified: !!profile?.verified_at,
    facts,
  });
  const row = (link: ChildLink) => (
    <FeatureCard
      key={link.key}
      icon={link.icon}
      title={link.title}
      detail={link.detail}
      detailTone={link.attention ? 'attention' : 'quiet'}
      badge={link.badge}
      onPress={() => router.push(link.href)}
    />
  );
  if (!grouped) return <CardGrid gap={Spacing.two}>{links.map(row)}</CardGrid>;
  return (
    <>
      <View style={styles.group}>
        <ThemedText type="section">{firstName(child.name)}’s records</ThemedText>
        <RowGroup>{links.filter((link) => !DECIDES.includes(link.key)).map(row)}</RowGroup>
      </View>
      <View style={styles.group}>
        <ThemedText type="section">What you decide</ThemedText>
        <RowGroup>{links.filter((link) => DECIDES.includes(link.key)).map(row)}</RowGroup>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: 12,
  },
  fill: { flexGrow: 1 },
  name: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  grow: { flex: 1, minWidth: 0 },
  status: { gap: Spacing.one },
  group: { gap: Spacing.two },
  divided: { borderTopWidth: 1, paddingTop: Spacing.two },
});
