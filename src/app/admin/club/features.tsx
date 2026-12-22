import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { SaveStateLine } from '@/components/chat-group-settings';
import { Fold } from '@/components/fold';
import { LoadMonitoringSettings } from '@/components/load-monitoring-settings';
import { RowGroup } from '@/components/row-group';
import { Screen } from '@/components/screen';
import { SettingRow } from '@/components/setting-row';
import { SettingSwitch } from '@/components/setting-switch';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { ChipGroup, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { FEATURES, useClub, type FeatureKey } from '@/lib/club';
import { useFeatureSettings } from '@/lib/feature-settings';
import {
  checkInsOffNote,
  featuresAToZ,
  findFeatures,
  injuriesOffWarning,
  liveStreamsOffNote,
  openInjuryCounts,
} from '@/lib/feature-switches';
import { AUDIENCES, pilotFeaturesToSave, pilotGroupOptions, pilotSummary } from '@/lib/pilot';
import { supabase } from '@/lib/supabase';
import type { InjuryStatus } from '@/lib/types';
import { useTeams } from '@/lib/use-teams';

/** A to Z by label. Chat groups is a row that opens its own page (CLUB-1). */
const FEATURES_A_TO_Z = featuresAToZ(FEATURES);

/**
 * Administration > Club features: which features are on, who sees each one
 * (everyone or pilot teams only), the squads and teams in the pilot, and when
 * a training load flag shows while training load is on. Every change saves at once.
 */
export default function ClubFeaturesScreen() {
  const club = useClub();
  const teams = useTeams();
  const { ready, settings, features, pilotOnly, pilotTeams, state, change, turnedOff } =
    useFeatureSettings();

  const [query, setQuery] = useState('');
  // Which list each feature is in is settled when the page has loaded, so a
  // feature stays under the admin's finger when its switch changes (UI-12).
  const [startedOn, setStartedOn] = useState<Record<string, boolean> | null>(null);
  if (ready && !startedOn) setStartedOn({ ...features });
  const placed: Record<string, boolean> = startedOn ?? features;

  const summary = pilotSummary(pilotFeaturesToSave(features, pilotOnly), pilotTeams);
  // Chat groups has its own page, and belongs to Messages.
  const listed = FEATURES_A_TO_Z.filter((f) => f.key !== 'chatGroups' || features.messages);
  const found = findFeatures(listed, query);
  const pilotNames = pilotGroupOptions(teams).filter((o) => pilotTeams.includes(o.value));

  function valueOf(key: FeatureKey) {
    if (!features[key]) return 'Off';
    if (key === 'chatGroups') return club.chatReactions.on ? 'On, with reactions' : 'On';
    return pilotOnly.includes(key) ? 'Pilot teams' : 'Everyone';
  }

  const row = (f: (typeof FEATURES_A_TO_Z)[number]) =>
    f.key === 'chatGroups' ? (
      <SettingRow
        key={f.key}
        label={f.label}
        value={valueOf(f.key)}
        onPress={() => router.push('/admin/chat-groups')}
      />
    ) : (
      <SettingRow key={f.key} label={f.label} value={valueOf(f.key)}>
        <View style={styles.featureRow}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.featureText}>
            {f.detail}
          </ThemedText>
          <SettingSwitch
            label={f.label}
            value={features[f.key]}
            disabled={!ready}
            onValueChange={(on) => change({ features: { [f.key]: on } })}
          />
        </View>
        {turnedOff(f.key) && !features[f.key] ? <FeatureOffNote feature={f.key} /> : null}
        {features[f.key] ? (
          <View accessibilityLabel={`Who sees ${f.label}`}>
            <ChipGroup
              options={AUDIENCES}
              selected={[pilotOnly.includes(f.key) ? 'pilot' : 'everyone']}
              onToggle={(audience) => change({ pilotOnly: { [f.key]: audience === 'pilot' } })}
            />
          </View>
        ) : null}
        {f.key === 'trainingLoad' && club.features.checkIns && club.features.trainingLoad ? (
          <LoadMonitoringSettings />
        ) : null}
      </SettingRow>
    );

  const list = (title: string, on: boolean) => {
    const rows = found.filter((f) => (placed[f.key] ?? features[f.key]) === on);
    if (rows.length === 0) return null;
    return (
      <View style={styles.section}>
        <View style={styles.head}>
          <ThemedText type="section">{title}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {rows.length === 1 ? '1 feature' : `${rows.length} features`}
          </ThemedText>
        </View>
        <RowGroup testID={on ? 'features-on' : 'features-off'}>{rows.map(row)}</RowGroup>
      </View>
    );
  };

  return (
    <Screen header={<SaveStateLine state={state} settings={settings} />}>
      <View style={styles.section}>
        <TextField
          label="Find a feature"
          value={query}
          onChangeText={setQuery}
          placeholder="For example, goals"
          autoCorrect={false}
        />
        <Fold title="What turning a feature off does">
          <ThemedText type="small" themeColor="textSecondary">
            Turned-off features disappear from everyone’s app, including the tabs and to-dos.
            Nothing is deleted, so turning one back on brings its records back. A feature that’s on
            can show for everyone or only for pilot teams, to try it with one team first.
          </ThemedText>
        </Fold>
      </View>

      {list('On', true)}
      {list('Off', false)}
      {found.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          No feature matches “{query.trim()}”.
        </ThemedText>
      ) : null}

      {query.trim() ? null : (
        <View style={styles.section}>
          <ThemedText type="section">Trying features out</ThemedText>
          <RowGroup>
            <SettingRow
              label="Pilot squads and teams"
              value={
                pilotNames.length === 0
                  ? 'None'
                  : pilotNames.length === 1
                    ? pilotNames[0].label
                    : `${pilotNames.length} chosen`
              }>
              <ThemedText type="small" themeColor="textSecondary">
                Choose who tries features set to Pilot teams only. A squad brings its teams with it.
                Admins and committee always see them, so they can help.
              </ThemedText>
              {teams.length ? (
                <ChipGroup
                  options={pilotGroupOptions(teams)}
                  selected={pilotTeams}
                  onToggle={(id) =>
                    change({
                      pilotTeams: pilotTeams.includes(id)
                        ? pilotTeams.filter((t) => t !== id)
                        : [...pilotTeams, id],
                    })
                  }
                />
              ) : (
                <ThemedText type="small" themeColor="textSecondary">
                  Add squads or teams first: in the Club tab, under People.
                </ThemedText>
              )}
            </SettingRow>
          </RowGroup>
          {summary ? (
            <ThemedText type="small" themeColor="textSecondary">
              {summary}
            </ThemedText>
          ) : null}
        </View>
      )}
    </Screen>
  );
}

/**
 * Shown under a switch an admin has just turned off: what turning it off
 * does to work already under way.
 */
function FeatureOffNote({ feature }: { feature: FeatureKey }) {
  const [counts, setCounts] = useState<{ open: number; clearances: number } | null>(null);
  useEffect(() => {
    if (feature !== 'injuries') return;
    let current = true;
    supabase.rpc('visible_injuries').then(({ data }) => {
      if (current) setCounts(openInjuryCounts((data as { status: InjuryStatus }[] | null) ?? []));
    });
    return () => {
      current = false;
    };
  }, [feature]);
  const text =
    feature === 'injuries'
      ? injuriesOffWarning(counts)
      : feature === 'checkIns'
        ? checkInsOffNote
        : feature === 'liveStreams'
          ? liveStreamsOffNote
          : null;
  if (!text) return null;
  return <StatusLine text={text} tone={feature === 'injuries' ? 'attention' : 'quiet'} />;
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  featureText: {
    flex: 1,
  },
});
