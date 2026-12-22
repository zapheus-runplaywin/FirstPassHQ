import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText, PressableCard } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useBackCloses } from '@/hooks/use-back-closes';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import { useClub } from '@/lib/club';
import { clubToday } from '@/lib/club-time';
import {
  foldedLine,
  opensFromTiles,
  reportPdf,
  type Report,
  type ReportColumn,
  type ReportList,
  type ReportRow,
} from '@/lib/pdf';
import { fileSlug, sharePdf } from '@/lib/reports';

/** A tile's list, or a section under the tiles, opened on its own. */
type Opened = { kind: 'stat' | 'section'; index: number };

/**
 * A report on screen, with a button that saves the same report as a PDF. Each
 * table row shows as a card: its first column in bold, then the others.
 *
 * When the report's figures carry their lists (`ReportStat.list`), the screen
 * leads with the figures and no tables: tapping a figure opens the people or
 * records behind it, and the sections no figure covers are one line each that
 * open the same way. Admins tap a row to open it, such as the member's page.
 * The PDF is unchanged.
 */
export function ReportView({
  report,
  action,
  buttonOnly = false,
  folded = false,
  openRow,
}: {
  report: Report;
  /**
   * For a reader who isn't an admin: where a row they may follow leads instead,
   * or null where it doesn't open. The WWC Registration Officer opens a person's
   * card steps from the checks report, never their member page (SG-1).
   */
  openRow?: (to: NonNullable<ReportRow['open']>) => ReportRow['open'] | null;
  /** Shows only the PDF button, for a screen that lays the same facts out its own way. */
  buttonOnly?: boolean;
  /**
   * For a report with many sections: each section shows as one line (its title, how many
   * rows, how many are flagged) and opens when tapped, one at a time. The PDF is unchanged.
   */
  folded?: boolean;
  /** Replaces the Export PDF button, such as Send return. Runs after the PDF is shared. */
  action?: { title: string; note: string; disabled?: boolean; onShared: () => Promise<void> | void };
}) {
  const club = useClub();
  const theme = useTheme();
  const { isAdmin } = useAuth();
  const [opened, setOpened] = useState<Opened | null>(null);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  // Admins follow a row to where it leads; anyone else only where openRow allows.
  const linkFor: LinkFor = (row) =>
    !row.open ? null : isAdmin ? row.open : openRow ? (openRow(row.open) ?? null) : null;

  async function exportPdf() {
    setExporting(true);
    setError(null);
    try {
      const bytes = reportPdf(report, { clubName: club.name, accent: club.colors.accent });
      await sharePdf(
        `${fileSlug(club.shortName)}-${fileSlug(report.title)}-${clubToday()}.pdf`,
        bytes,
      );
      await action?.onShared();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The PDF didn’t save. Try again.');
    } finally {
      setExporting(false);
    }
  }

  const drill = !buttonOnly && opensFromTiles(report);
  // Back closes the list a figure opened, or the open section, before it leaves the report.
  useBackCloses(
    (drill && opened !== null) || (!drill && folded && open !== null),
    () => (drill ? setOpened(null) : setOpen(null)),
  );

  // A tile's list, or a section, opened on its own: the figures and the PDF button wait behind it.
  const shown = drill && opened ? openedList(report, opened) : null;
  if (shown) {
    return (
      <View style={styles.report}>
        <PressableCard onPress={() => setOpened(null)}>
          <View style={styles.line}>
            <Icon name="chevron-left" size={18} color={theme.textSecondary} />
            <ThemedText type="small" themeColor="textSecondary">
              Back to {report.title}
            </ThemedText>
          </View>
        </PressableCard>
        <ThemedText type="subtitle" accessibilityRole="header">{shown.title}</ThemedText>
        {shown.note ? (
          <ThemedText type="small" themeColor="textSecondary">
            {shown.note}
          </ThemedText>
        ) : null}
        <Rows list={shown} linkFor={linkFor} />
      </View>
    );
  }

  return (
    <View style={styles.report}>
      {report.subtitle && !buttonOnly ? (
        <ThemedText type="small" themeColor="textSecondary">
          {report.subtitle}
        </ThemedText>
      ) : null}

      {report.stats?.length && !buttonOnly ? (
        <View style={styles.stats}>
          {report.stats.map((stat, i) =>
            stat.list ? (
              <Pressable
                key={stat.label}
                accessibilityRole="button"
                accessibilityLabel={`${stat.value} ${stat.label}. Shows the list`}
                onPress={() => setOpened({ kind: 'stat', index: i })}
                style={({ pressed }) => [
                  styles.tile,
                  styles.stat,
                  {
                    backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement,
                  },
                ]}>
                <ThemedText type="subtitle">{stat.value}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={styles.centred}>
                  {stat.label}
                </ThemedText>
              </Pressable>
            ) : (
              <Card key={stat.label} style={styles.stat}>
                <ThemedText type="subtitle">{stat.value}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={styles.centred}>
                  {stat.label}
                </ThemedText>
              </Card>
            ),
          )}
        </View>
      ) : null}
      {drill ? (
        <ThemedText type="small" themeColor="textSecondary">
          Tap a figure to see who or what is behind it.
        </ThemedText>
      ) : null}

      <Button
        title={action?.title ?? 'Export PDF'}
        onPress={exportPdf}
        busy={exporting}
        disabled={action?.disabled}
      />
      <ThemedText type="small" themeColor="textSecondary">
        {action?.note ??
          'Opens the share sheet, so you can save it to OneDrive or attach it to an email.'}
      </ThemedText>
      <ErrorText>{error}</ErrorText>

      {drill
        ? // Under tappable figures, the lists no figure opens are one line each, and open the same way.
          report.sections.map((section, s) =>
            section.inTiles || section.only === 'pdf' ? null : (
              <PressableCard
                key={`${section.title}-${s}`}
                onPress={() => setOpened({ kind: 'section', index: s })}>
                <ThemedText type="cardTitle">{section.title}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {foldedLine(section)}
                </ThemedText>
              </PressableCard>
            ),
          )
        : (buttonOnly ? [] : report.sections).map((section, s) => {
            if (section.only === 'pdf') return null;
            if (folded && open !== s) {
              return (
                <PressableCard key={`${section.title}-${s}`} onPress={() => setOpen(s)}>
                  <ThemedText type="cardTitle">{section.title}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {foldedLine(section)}
                  </ThemedText>
                </PressableCard>
              );
            }
            return (
              <View key={`${section.title}-${s}`} style={styles.section}>
                {folded ? (
                  <PressableCard onPress={() => setOpen(null)}>
                    <ThemedText type="cardTitle">{section.title}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      Tap to close
                    </ThemedText>
                  </PressableCard>
                ) : (
                  <ThemedText type="section">{section.title}</ThemedText>
                )}
                {section.note ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {section.note}
                  </ThemedText>
                ) : null}
                <Rows list={section} linkFor={linkFor} />
              </View>
            );
          })}

      {report.footnote ? (
        <ThemedText type="small" themeColor="textSecondary">
          {report.footnote}
        </ThemedText>
      ) : null}
    </View>
  );
}

/** What a tile or a section opens: its heading, note and rows. */
export function openedList(
  report: Report,
  opened: Opened,
): (ReportList & { title: string }) | null {
  if (opened.kind === 'stat') {
    const stat = report.stats?.[opened.index];
    return stat?.list ? { ...stat.list, title: stat.label } : null;
  }
  return report.sections[opened.index] ?? null;
}

/**
 * A table's rows as cards: the first column in bold, then the others. A row
 * that opens a screen, such as the member's page, is tappable for admins only;
 * committee members reading a report get no member pages. A screen can let
 * another reader follow a row somewhere else (ReportView's openRow).
 */
type LinkFor = (row: ReportRow) => ReportRow['open'] | null;

function Rows({ list, linkFor }: { list: ReportList; linkFor: LinkFor }) {
  if (list.rows.length === 0) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        {list.empty ?? 'Nothing to show.'}
      </ThemedText>
    );
  }
  return (
    <>
      {list.rows.map((row, r) => (
        <RowCard key={r} row={row} columns={list.columns} to={linkFor(row)} />
      ))}
    </>
  );
}

function RowCard({
  row,
  columns,
  to,
}: {
  row: ReportRow;
  columns: ReportColumn[];
  to: ReportRow['open'] | null;
}) {
  const theme = useTheme();
  const words = (
    <>
      {row.flag ? (
        // A row that needs a look, such as a check that has run out.
        <StatusLine text={row.cells[0]} tone="attention" />
      ) : (
        <ThemedText type="smallBold">{row.cells[0]}</ThemedText>
      )}
      {columns.slice(1).map((column, c) => {
        const value = row.cells[c + 1];
        if (!value) return null;
        return (
          <ThemedText key={column.label} type="small" themeColor="textSecondary">
            {column.label ? `${column.label}: ` : ''}
            {value.replace(/\n/g, ', ')}
          </ThemedText>
        );
      })}
    </>
  );
  if (!to) return <Card>{words}</Card>;
  return (
    <PressableCard onPress={() => router.push(to as Href)}>
      <View style={styles.line}>
        <View style={styles.words}>{words}</View>
        <Icon name="chevron-right" size={18} color={theme.textSecondary} />
      </View>
    </PressableCard>
  );
}

const styles = StyleSheet.create({
  report: {
    gap: Spacing.three,
  },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  stat: {
    flexGrow: 1,
    flexBasis: '30%',
    alignItems: 'center',
  },
  // A tappable figure looks like the others (Card in src/components/ui.tsx).
  tile: {
    padding: Spacing.three,
    borderRadius: 12,
    gap: Spacing.one,
  },
  centred: {
    textAlign: 'center',
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  words: {
    flex: 1,
    gap: Spacing.one,
  },
  section: {
    gap: Spacing.two,
  },
});
