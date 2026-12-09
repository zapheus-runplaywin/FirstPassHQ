import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { SettingSwitch } from '@/components/setting-switch';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Card, ChipGroup } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  CLUB_REACTION_CHOICES,
  CLUB_REACTION_DETAIL,
  type ClubReaction,
  REACTIONS_DETAIL,
  REACTIONS_UNDER_18_DETAIL,
} from '@/lib/chat-reactions';
import {
  type ChatFilesSettings,
  type ChatFilesUnder18,
  FILES_DETAIL,
  FILES_UNDER_18_DETAIL,
  UNDER_18_FILE_CHOICES,
} from '@/lib/chat-files';
import { FEATURES } from '@/lib/club';
import { NOT_LOADED_ERROR } from '@/lib/club-settings';
import { saveStateText, type SaveState, useFeatureSettings } from '@/lib/feature-settings';
import { AUDIENCES } from '@/lib/pilot';
import { supabase } from '@/lib/supabase';

/**
 * The line at the top of a page whose switches save as they change: that they
 * do, then Saving… and Saved, or why a change didn't save.
 */
export function SaveStateLine({
  state,
  settings = 'loaded',
  savedText,
}: {
  state: SaveState;
  /** Whether the club's settings loaded, on a page that saves them. */
  settings?: 'loading' | 'loaded' | 'failed';
  /** Said once a change has saved, in place of the usual line. */
  savedText?: string;
}) {
  if (settings === 'failed') return <StatusLine text={NOT_LOADED_ERROR} tone="attention" />;
  const { text, failed } = saveStateText(state, savedText);
  return <StatusLine text={text} tone={failed ? 'attention' : 'quiet'} />;
}

const CHAT_GROUPS = FEATURES.find((f) => f.key === 'chatGroups')!;
const NO_CLUB_REACTION = 'None';
const CLUB_REACTION_OPTIONS: { value: string; label: string }[] = [
  { value: NO_CLUB_REACTION, label: NO_CLUB_REACTION },
  ...CLUB_REACTION_CHOICES.map((emoji) => ({ value: emoji, label: emoji })),
];

/**
 * Club setup > Chat groups: chat groups on or off and who sees them, and
 * reactions in them (Matt, 1 December 2026: "move Chat Groups toggle on/off
 * and reactions into the Chat Groups admin item"). Every change saves at once.
 */
export function ChatGroupSettings({ feature }: { feature: ReturnType<typeof useFeatureSettings> }) {
  const theme = useTheme();
  const { ready, features, reactions, pilotOnly, change } = feature;
  const on = features.chatGroups;
  const pilot = pilotOnly.includes('chatGroups');

  // The club's own reaction saves on its own, as soon as it's picked.
  const [clubReaction, setClubReaction] = useState<ClubReaction>(null);
  const [reactionError, setReactionError] = useState<string | null>(null);
  useEffect(() => {
    supabase.rpc('chat_club_reaction').then(({ data }) => {
      setClubReaction((data as ClubReaction | undefined) ?? null);
    });
  }, []);
  async function pickClubReaction(emoji: ClubReaction) {
    if (emoji === clubReaction) return;
    const before = clubReaction;
    setClubReaction(emoji);
    setReactionError(null);
    const { error } = await supabase.rpc('admin_set_chat_club_reaction', { p_emoji: emoji });
    if (error) {
      setClubReaction(before);
      setReactionError(error.message);
    }
  }

  return (
    <View style={styles.settings}>
      <Card style={styles.card}>
        <View style={styles.row}>
          <View style={styles.text}>
            <ThemedText type="smallBold">Chat groups</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {CHAT_GROUPS.detail}
            </ThemedText>
          </View>
          <SettingSwitch
            label="Chat groups"
            value={on}
            disabled={!ready}
            onValueChange={(next) => change({ features: { chatGroups: next } })}
          />
        </View>
        {on ? (
          <View accessibilityLabel="Who sees Chat groups">
            <ChipGroup
              options={AUDIENCES}
              selected={[pilot ? 'pilot' : 'everyone']}
              onToggle={(audience) => change({ pilotOnly: { chatGroups: audience === 'pilot' } })}
            />
            {pilot ? (
              <ThemedText type="small" themeColor="textSecondary">
                Choose the pilot squads and teams in Club features.
              </ThemedText>
            ) : null}
          </View>
        ) : null}
      </Card>

      {on ? (
        <Card style={styles.card}>
          <View style={styles.row}>
            <View style={styles.text}>
              <ThemedText type="smallBold">Reactions</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {REACTIONS_DETAIL}
              </ThemedText>
            </View>
            <SettingSwitch
              label="Reactions"
              value={reactions.on}
              disabled={!ready}
              onValueChange={(next) => change({ reactions: { on: next } })}
            />
          </View>
          {reactions.on ? (
            <View
              style={[styles.sub, { borderTopColor: theme.backgroundSelected }]}
              accessibilityLabel="Club reaction">
              <ThemedText type="smallBold">Club reaction</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {CLUB_REACTION_DETAIL}
              </ThemedText>
              <View style={styles.emojiGrid}>
                {CLUB_REACTION_OPTIONS.map((option) => {
                  const chosen = (clubReaction ?? NO_CLUB_REACTION) === option.value;
                  const none = option.value === NO_CLUB_REACTION;
                  return (
                    <Pressable
                      key={option.value}
                      accessibilityRole="button"
                      accessibilityState={{ selected: chosen }}
                      onPress={() => pickClubReaction(none ? null : option.value)}
                      style={[
                        styles.emojiChoice,
                        none ? styles.noneChoice : null,
                        {
                          borderColor: chosen ? theme.accent : 'transparent',
                          backgroundColor: chosen ? theme.backgroundSelected : 'transparent',
                        },
                      ]}>
                      <ThemedText type={none ? 'small' : undefined} style={none ? undefined : styles.emoji}>
                        {option.label}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </View>
              {reactionError ? <StatusLine text={reactionError} tone="attention" /> : null}
            </View>
          ) : null}
          {reactions.on ? (
            <View style={[styles.row, styles.sub, { borderTopColor: theme.backgroundSelected }]}>
              <View style={styles.text}>
                <ThemedText type="smallBold">Leave out groups with under 18s</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {REACTIONS_UNDER_18_DETAIL}
                </ThemedText>
              </View>
              <SettingSwitch
                label="Leave out groups with under 18s"
                value={!reactions.under18}
                disabled={!ready}
                onValueChange={(leaveOut) => change({ reactions: { under18: !leaveOut } })}
              />
            </View>
          ) : null}
        </Card>
      ) : null}
      {on ? <ChatFileSettings ready={ready} /> : null}
    </View>
  );
}

/**
 * Files and photos in chat groups (MSG-17): on or off, and what happens in
 * groups with members under 18. Saved on their own, as soon as they change,
 * outside the club's features so no other page's save can undo them.
 */
export function ChatFileSettings({ ready }: { ready: boolean }) {
  const theme = useTheme();
  const [settings, setSettings] = useState<ChatFilesSettings | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.rpc('chat_files_settings').then(({ data }) => {
      const row = (Array.isArray(data) ? data[0] : data) as
        | { files_on: boolean; under_18: ChatFilesUnder18 }
        | null;
      setSettings({ on: !!row?.files_on, under18: row?.under_18 ?? 'left_out' });
    });
  }, []);

  async function save(next: Partial<ChatFilesSettings>) {
    if (!settings) return;
    const before = settings;
    setSettings({ ...settings, ...next });
    setError(null);
    const { error: saveError } = await supabase.rpc('admin_set_chat_files', {
      p_on: next.on ?? null,
      p_under_18: next.under18 ?? null,
    });
    if (saveError) {
      setSettings(before);
      setError(saveError.message);
    }
  }

  const choice = UNDER_18_FILE_CHOICES.find((c) => c.value === settings?.under18);
  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <View style={styles.text}>
          <ThemedText type="smallBold">Files and photos</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {FILES_DETAIL}
          </ThemedText>
        </View>
        <SettingSwitch
          label="Files and photos"
          value={!!settings?.on}
          disabled={!ready || !settings}
          onValueChange={(next) => save({ on: next })}
        />
      </View>
      {settings?.on ? (
        <View
          style={[styles.sub, { borderTopColor: theme.backgroundSelected }]}
          accessibilityLabel="Files and photos in groups with under 18s">
          <ThemedText type="smallBold">Groups with under 18s</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {FILES_UNDER_18_DETAIL}
          </ThemedText>
          <ChipGroup
            options={UNDER_18_FILE_CHOICES}
            selected={[settings.under18]}
            onToggle={(value) => save({ under18: value })}
          />
          {choice ? (
            <ThemedText type="small" themeColor="textSecondary">
              {choice.detail}
            </ThemedText>
          ) : null}
        </View>
      ) : null}
      {error ? <StatusLine text={error} tone="attention" /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  settings: {
    gap: Spacing.three,
  },
  card: {
    gap: Spacing.three,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  text: {
    flex: 1,
    gap: Spacing.half,
  },
  sub: {
    gap: Spacing.half,
    paddingTop: Spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  emojiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one,
    marginTop: Spacing.two,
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
});
