import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { recordGroups, useClubRecords } from '@/lib/fitness-tests';

/**
 * The club's open records, one for each test (a lift has the heaviest and
 * the most for body weight), kept like an honour board: the holder's initial
 * and surname, the result and the year. Only results a coach recorded for an
 * adult count. No ranking or list of anyone else, no body weight, and nobody
 * under 18 is on it or sees it (docs/specs/fitness-tests.md, FIT-10 to FIT-13).
 */
export default function ClubRecordsScreen() {
  const { records, reloadRecords } = useClubRecords();
  const [refreshing, setRefreshing] = useState(false);

  async function onRefresh() {
    setRefreshing(true);
    await reloadRecords();
    setRefreshing(false);
  }

  if (records === undefined) return <Screen>{null}</Screen>;
  const groups = recordGroups(records);

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <ThemedText type="small" themeColor="textSecondary">
        The best result a coach has recorded for an adult in each of the club’s tests.
      </ThemedText>

      {groups.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.empty}>
          No records yet. The first result a coach records for an adult sets each one.
        </ThemedText>
      ) : null}

      {groups.map((g) => (
        <View key={g.title} style={styles.group}>
          <ThemedText type="smallBold">{g.title}</ThemedText>
          <Card>
            <View style={styles.list}>
              {g.rows.map((row) => (
                <View key={row.test_id} style={styles.row}>
                  <ThemedText type="smallBold">{row.test_name}</ThemedText>
                  {row.lines.map((line) => (
                    <View key={line.label ?? 'best'}>
                      <ThemedText type="small">
                        {line.label ? `${line.label}: ` : ''}
                        {line.result}
                      </ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        {line.holder}, {line.year}
                      </ThemedText>
                    </View>
                  ))}
                </View>
              ))}
            </View>
          </Card>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.two },
  list: { gap: Spacing.three },
  row: { gap: Spacing.one },
  empty: { textAlign: 'center', paddingVertical: Spacing.four },
});
