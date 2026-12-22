import { createContext, isValidElement, use, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { flattenChildren } from '@/components/columns';
import { useTheme } from '@/hooks/use-theme';

const InRowGroup = createContext(false);

/** True for a card inside a RowGroup, which draws itself as a row of one card. */
export function useInRowGroup() {
  return use(InRowGroup);
}

/**
 * Related things in one card with a thin line between them, in place of a card
 * for each. Give it the Cards and PressableCards the list would have had: each
 * becomes a row, and one that opens something gets a chevron.
 */
export function RowGroup({ children, testID }: { children: ReactNode; testID?: string }) {
  const theme = useTheme();
  const rows = flattenChildren(children);
  if (rows.length === 0) return null;
  return (
    <InRowGroup value>
      <View testID={testID} style={[styles.group, { backgroundColor: theme.backgroundElement }]}>
        {rows.map((row, i) => (
          <View
            key={isValidElement(row) ? row.key : i}
            style={i > 0 && { borderTopWidth: 1, borderTopColor: theme.backgroundSelected }}>
            {row}
          </View>
        ))}
      </View>
    </InRowGroup>
  );
}

const styles = StyleSheet.create({
  group: {
    borderRadius: 12,
    // Keeps a pressed row inside the rounded corners.
    overflow: 'hidden',
  },
});
