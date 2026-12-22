/**
 * A parent's child in Family (one card, with what needs the parent on it) and
 * the child's own page (everything the parent opens for that child). What
 * each says is worked out in src/lib/children.ts.
 */
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { CardGrid, useInCardGrid } from '@/components/columns';
import { FeatureCard, StatusLine } from '@/components/home/feature-card';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import {
  childLinks,
  childStatus,
  type ChildFacts,
  type ChildWeekLine,
  type MyChild,
} from '@/lib/children';
import { useClub } from '@/lib/club';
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
        <View key={line.key} style={styles.line}>
          <ThemedText type="small" themeColor="textSecondary">
            {line.label}
          </ThemedText>
          {/* A space while it loads, so the card doesn't grow under the parent's thumb. */}
          <ThemedText type="smallBold" style={styles.value}>
            {line.value ?? ' '}
          </ThemedText>
        </View>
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

/** Everything a parent opens for one child, in the same order every time. */
export function ChildLinks({ child, facts }: { child: MyChild; facts: ChildFacts }) {
  const { profile } = useAuth();
  const { features } = useClub();
  const canSeeInjuries = useCanSeeInjuries();
  const links = childLinks(child, {
    features,
    injuries: features.injuries && canSeeInjuries,
    verified: !!profile?.verified_at,
    facts,
  });
  return (
    <CardGrid gap={Spacing.two}>
      {links.map((link) => (
        <FeatureCard
          key={link.key}
          icon={link.icon}
          title={link.title}
          detail={link.detail}
          detailTone={link.attention ? 'attention' : 'quiet'}
          badge={link.badge}
          onPress={() => router.push(link.href)}
        />
      ))}
    </CardGrid>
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
  // The label keeps its width; a long event name wraps on the right. At the
  // largest text sizes the value goes under its label.
  line: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: Spacing.three,
  },
  value: { flexGrow: 1, flexShrink: 1, textAlign: 'right' },
  status: { gap: Spacing.one },
  divided: { borderTopWidth: 1, paddingTop: Spacing.two },
});
