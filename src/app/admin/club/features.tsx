import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { LoadMonitoringSettings } from '@/components/load-monitoring-settings';
import { Screen } from '@/components/screen';
import { SettingSwitch } from '@/components/setting-switch';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ChipGroup, ErrorText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { FEATURES, useClub, type ChatReactionSettings, type FeatureKey } from '@/lib/club';
import {
  CLUB_REACTION_CHOICES,
  CLUB_REACTION_DETAIL,
  type ClubReaction,
  REACTIONS_DETAIL,
  REACTIONS_UNDER_18_DETAIL,
} from '@/lib/chat-reactions';
import {
  NOT_LOADED_ERROR,
  saveClubProfile,
  SAVED_NOTICE,
  savedLook,
  useLatestClubSettings,
} from '@/lib/club-settings';
import {
  checkInsOffNote,
  injuriesOffWarning,
  liveStreamsOffNote,
  openInjuryCounts,
} from '@/lib/feature-switches';
import {
  AUDIENCES,
  loadPilot,
  pilotFeaturesToSave,
  pilotGroupOptions,
  pilotSummary,
  savePilot,
} from '@/lib/pilot';
import { supabase } from '@/lib/supabase';
import type { InjuryStatus } from '@/lib/types';
import { useTeams } from '@/lib/use-teams';

/**
 * Administration > Club features: which features are on, who sees each one
 * (everyone or pilot teams only), the squads and teams in the pilot, and the
 * training load flags while training load is on.
 */
export default function ClubFeaturesScreen() {
  const club = useClub();
  const saved = club.profile;

  const [features, setFeatures] = useState<Record<FeatureKey, boolean>>(club.features);
  /** Reactions in chat groups, a part of Chat groups with its own switches. */
  const [reactions, setReactions] = useState<ChatReactionSettings>(club.chatReactions);
  /** The club's own reaction: as saved, and as chosen on this page. */
  const [savedClubReaction, setSavedClubReaction] = useState<ClubReaction>(null);
  const [clubReaction, setClubReaction] = useState<ClubReaction>(null);
  /** Features that are on for pilot teams only, and the squads and teams in the pilot. */
  const [pilotOnly, setPilotOnly] = useState<FeatureKey[]>([]);
  const [pilotTeams, setPilotTeams] = useState<string[]>([]);
  const teams = useTeams();
  const settings = useLatestClubSettings(club.reload);
  const loaded = settings !== 'loading';
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // The rest of the form, once; the club's settings load in useLatestClubSettings.
  useEffect(() => {
    loadPilot().then((pilot) => {
      setPilotOnly(pilot.features);
      setPilotTeams(pilot.teamIds);
    });
    supabase.rpc('chat_club_reaction').then(({ data }) => {
      const emoji = (data as ClubReaction | undefined) ?? null;
      setSavedClubReaction(emoji);
      setClubReaction(emoji);
    });
  }, []);
  const [filledFrom, setFilledFrom] = useState<typeof saved | undefined>(undefined);
  if (loaded && filledFrom !== saved) {
    setFilledFrom(saved);
    setFeatures(club.features);
    setReactions(club.chatReactions);
  }

  async function save() {
    if (settings !== 'loaded') return;
    setSaving(true);
    setError(null);
    setNotice(null);
    // The name, colours, logo and squads switch go back as saved: this page doesn't change them.
    const saveError = await saveClubProfile(savedLook(saved), features, club.squads, reactions);
    if (saveError) {
      setSaving(false);
      setError(saveError);
      return;
    }
    const pilotError = await savePilot(pilotFeaturesToSave(features, pilotOnly), pilotTeams);
    if (pilotError) {
      setSaving(false);
      setError(pilotError);
      return;
    }
    if (clubReaction !== savedClubReaction) {
      const { error: reactionError } = await supabase.rpc('admin_set_chat_club_reaction', {
        p_emoji: clubReaction,
      });
      if (reactionError) {
        setSaving(false);
        setError(reactionError.message);
        return;
      }
      setSavedClubReaction(clubReaction);
    }
    await club.reload();
    setSaving(false);
    setNotice(SAVED_NOTICE);
  }

  const summary = pilotSummary(pilotFeaturesToSave(features, pilotOnly), pilotTeams);

  return (
    <Screen>
      <ThemedText type="small" themeColor="textSecondary">
        Turned-off features disappear from everyone’s app, including the tabs and to-dos.
        Nothing is deleted, so turning one back on brings its records back. A feature that’s on
        can show for everyone or only for pilot teams, to try it with one team first.
      </ThemedText>

      <View style={styles.section}>
        <ThemedText type="smallBold">Features</ThemedText>
        {FEATURES.map((f) => (
          <Card key={f.key} style={styles.featureCard}>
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
                onValueChange={(on) => setFeatures({ ...features, [f.key]: on })}
              />
            </View>
            {club.features[f.key] && !features[f.key] ? <FeatureOffNote feature={f.key} /> : null}
            {features[f.key] ? (
              <View accessibilityLabel={`Who sees ${f.label}`}>
                <ChipGroup
                  options={AUDIENCES}
                  selected={[pilotOnly.includes(f.key) ? 'pilot' : 'everyone']}
                  onToggle={(audience) =>
                    setPilotOnly(
                      audience === 'pilot'
                        ? [...pilotOnly.filter((k) => k !== f.key), f.key]
                        : pilotOnly.filter((k) => k !== f.key),
                    )
                  }
                />
              </View>
            ) : null}
            {f.key === 'chatGroups' && features.chatGroups ? (
              <ChatReactionSwitches
                value={reactions}
                onChange={setReactions}
                clubReaction={clubReaction}
                onClubReaction={setClubReaction}
              />
            ) : null}
          </Card>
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
              setPilotTeams(
                pilotTeams.includes(id) ? pilotTeams.filter((t) => t !== id) : [...pilotTeams, id],
              )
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

      <ErrorText>{settings === 'failed' ? NOT_LOADED_ERROR : error}</ErrorText>
      {notice ? (
        <ThemedText type="small" themeColor="textSecondary">
          {notice}
        </ThemedText>
      ) : null}
      <Button title="Save club features" onPress={save} busy={saving} disabled={settings !== 'loaded'} />

      {club.features.checkIns && club.features.trainingLoad ? <LoadMonitoringSettings /> : null}
    </Screen>
  );
}

const NO_CLUB_REACTION = 'None';
const CLUB_REACTION_OPTIONS: { value: string; label: string }[] = [
  { value: NO_CLUB_REACTION, label: NO_CLUB_REACTION },
  ...CLUB_REACTION_CHOICES.map((emoji) => ({ value: emoji, label: emoji })),
];

/**
 * The two switches for reactions, inside the Chat groups card: reactions on,
 * and (while they are) whether to leave them out of groups with a member under
 * 18. Leaving them out is on until an admin turns it off.
 */
function ChatReactionSwitches({
  value,
  onChange,
  clubReaction,
  onClubReaction,
}: {
  value: ChatReactionSettings;
  onChange: (next: ChatReactionSettings) => void;
  clubReaction: ClubReaction;
  onClubReaction: (emoji: ClubReaction) => void;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.subSettings, { borderTopColor: theme.backgroundSelected }]}>
      <View style={styles.featureRow}>
        <View style={styles.featureText}>
          <ThemedText type="smallBold">Reactions</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {REACTIONS_DETAIL}
          </ThemedText>
        </View>
        <SettingSwitch
          label="Reactions"
          value={value.on}
          onValueChange={(on) => onChange({ ...value, on })}
        />
      </View>
      {value.on ? (
        <View accessibilityLabel="Club reaction" style={styles.featureText}>
          <ThemedText type="smallBold">Club reaction</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {CLUB_REACTION_DETAIL}
          </ThemedText>
          <View style={styles.emojiGrid}>
            {CLUB_REACTION_OPTIONS.map((option) => {
              const chosen = (clubReaction ?? NO_CLUB_REACTION) === option.value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: chosen }}
                  onPress={() =>
                    onClubReaction(option.value === NO_CLUB_REACTION ? null : option.value)
                  }
                  style={[
                    styles.emojiChoice,
                    option.value === NO_CLUB_REACTION ? styles.noneChoice : null,
                    {
                      borderColor: chosen ? theme.accent : 'transparent',
                      backgroundColor: chosen ? theme.backgroundSelected : 'transparent',
                    },
                  ]}>
                  <ThemedText
                    type={option.value === NO_CLUB_REACTION ? 'small' : undefined}
                    style={option.value === NO_CLUB_REACTION ? undefined : styles.emoji}>
                    {option.label}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
      {value.on ? (
        <View style={styles.featureRow}>
          <View style={styles.featureText}>
            <ThemedText type="smallBold">Leave out groups with under 18s</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {REACTIONS_UNDER_18_DETAIL}
            </ThemedText>
          </View>
          <SettingSwitch
            label="Leave out groups with under 18s"
            value={!value.under18}
            onValueChange={(leaveOut) => onChange({ ...value, under18: !leaveOut })}
          />
        </View>
      ) : null}
    </View>
  );
}

/**
 * Shown under a switch an admin has just turned off, before they save: what
 * turning it off does to work already under way.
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
  emojiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one,
  },
  emojiChoice: {
    minWidth: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noneChoice: {
    paddingHorizontal: Spacing.three,
  },
  emoji: {
    fontSize: 22,
    lineHeight: 28,
  },
  subSettings: {
    gap: Spacing.three,
    paddingTop: Spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  featureText: {
    flex: 1,
    gap: Spacing.half,
  },
});
