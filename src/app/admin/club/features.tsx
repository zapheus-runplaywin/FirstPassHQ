import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { SaveStateLine } from '@/components/chat-group-settings';
import { LoadMonitoringSettings } from '@/components/load-monitoring-settings';
import { Screen } from '@/components/screen';
import { SettingSwitch } from '@/components/setting-switch';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Card, ChipGroup, PressableCard } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { FEATURES, useClub, type FeatureKey } from '@/lib/club';
import { useFeatureSettings } from '@/lib/feature-settings';
import {
  checkInsOffNote,
  injuriesOffWarning,
  liveStreamsOffNote,
  openInjuryCounts,
} from '@/lib/feature-switches';
import { AUDIENCES, pilotFeaturesToSave, pilotGroupOptions, pilotSummary } from '@/lib/pilot';
import { supabase } from '@/lib/supabase';
import type { InjuryStatus } from '@/lib/types';
import { useTeams } from '@/lib/use-teams';

/**
 * Chat groups and reactions are set in Club setup > Chat groups, beside the
 * groups themselves (Matt, 1 December 2026); this page links there.
 */
const LISTED = FEATURES.filter((f) => f.key !== 'chatGroups');

/**
 * Administration > Club features: which features are on, who sees each one
 * (everyone or pilot teams only), the squads and teams in the pilot, and the
 * training load flags while training load is on. Every change saves at once.
 */
export default function ClubFeaturesScreen() {
  const club = useClub();
  const teams = useTeams();
  const { ready, settings, features, pilotOnly, pilotTeams, state, change, turnedOff } =
    useFeatureSettings();

  const summary = pilotSummary(pilotFeaturesToSave(features, pilotOnly), pilotTeams);

  return (
    <Screen header={<SaveStateLine state={state} settings={settings} />}>
      <ThemedText type="small" themeColor="textSecondary">
        Turned-off features disappear from everyone’s app, including the tabs and to-dos.
        Nothing is deleted, so turning one back on brings its records back. A feature that’s on
        can show for everyone or only for pilot teams, to try it with one team first.
      </ThemedText>

      <View style={styles.section}>
        <ThemedText type="smallBold">Features</ThemedText>
        {LISTED.map((f) => (
          <View key={f.key} style={styles.section}>
            <Card style={styles.featureCard}>
              <View style={styles.featureRow}>
                <View style={styles.featureText}>
                  <ThemedText type="smallBold">{f.label}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {f.detail}
                  </ThemedText>
                </View>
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
            </Card>
            {f.key === 'messages' && features.messages ? (
              <PressableCard onPress={() => router.push('/admin/chat-groups')}>
                <ThemedText type="smallBold">Chat groups</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {features.chatGroups
                    ? `On${club.chatReactions.on ? ', with reactions' : ''}. Turn off, or set up groups and reactions, in Club setup › Chat groups.`
                    : 'Off. Turn on, and set up groups and reactions, in Club setup › Chat groups.'}
                </ThemedText>
              </PressableCard>
            ) : null}
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <ThemedText type="smallBold">Pilot squads and teams</ThemedText>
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
        {summary ? (
          <ThemedText type="small" themeColor="textSecondary">
            {summary}
          </ThemedText>
        ) : null}
      </View>

      {club.features.checkIns && club.features.trainingLoad ? <LoadMonitoringSettings /> : null}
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
  return (
    <StatusLine text={text} tone={feature === 'injuries' ? 'attention' : 'quiet'} />
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
  featureCard: {
    gap: Spacing.two,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  featureText: {
    flex: 1,
    gap: Spacing.half,
  },
});
