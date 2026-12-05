import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { SettingSwitch } from '@/components/setting-switch';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  type AdminTeamChatGroup,
  teamGroupLine,
  turnOffWarning,
  turnOnWarning,
  wholeGroupName,
} from '@/lib/chat-groups';
import { supabase } from '@/lib/supabase';

/** A change waiting for the admin to read its warning and confirm. */
type Pending = { teamId: string; on: boolean; text: string };

/**
 * Club setup > Chat groups > Squad and team groups: a chat group for everyone
 * in one squad or team, turned on and off one at a time (Matt, 5 December
 * 2026). Turning on a group with members under 18 in it, or off a group with
 * unread posts, asks first. Everything else saves as it changes.
 */
export default function TeamChatGroupsScreen() {
  const [groups, setGroups] = useState<AdminTeamChatGroup[] | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase.rpc('admin_team_chat_groups');
    if (loadError) setError(loadError.message);
    setGroups((data as AdminTeamChatGroup[] | null) ?? []);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function save(teamId: string, on: boolean, includeGuardians?: boolean) {
    setBusy(teamId);
    setError(null);
    setPending(null);
    const { error: saveError } = await supabase.rpc('admin_set_team_chat_group', {
      p_team_id: teamId,
      p_on: on,
      p_include_guardians: includeGuardians ?? null,
    });
    if (saveError) setError(saveError.message);
    await load();
    setBusy(null);
  }

  function toggle(group: AdminTeamChatGroup, on: boolean) {
    const text = on ? turnOnWarning(group) : turnOffWarning(group);
    if (text) setPending({ teamId: group.team_id, on, text });
    else save(group.team_id, on);
  }

  const squads = groups?.filter((g) => g.team_kind === 'squad') ?? [];
  const teams = groups?.filter((g) => g.team_kind === 'team') ?? [];

  return (
    <Screen>
      <ThemedText type="small" themeColor="textSecondary">
        Turn on a group for everyone in a squad or team: its athletes, coaches, managers and
        physios. Under 18s post only while a coach is in it. Parents and guardians read, and post
        only for a child with no account of their own.
      </ThemedText>
      <ErrorText>{error}</ErrorText>
      {groups === null ? null : groups.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          No current squads or teams yet. Add them in Squads and teams.
        </ThemedText>
      ) : null}
      {[
        { title: 'Squads', list: squads },
        { title: 'Teams', list: teams },
      ].map(({ title, list }) =>
        list.length === 0 ? null : (
          <View key={title} style={styles.list}>
            <ThemedText type="smallBold">{title}</ThemedText>
            {list.map((g) => (
              <TeamGroupCard
                key={g.team_id}
                group={g}
                pending={pending?.teamId === g.team_id ? pending : null}
                busy={busy === g.team_id}
                onToggle={(on) => toggle(g, on)}
                onConfirm={() => save(g.team_id, pending!.on)}
                onCancel={() => setPending(null)}
                onGuardians={(include) => save(g.team_id, g.is_on, include)}
              />
            ))}
          </View>
        ),
      )}
    </Screen>
  );
}

function TeamGroupCard({
  group,
  pending,
  busy,
  onToggle,
  onConfirm,
  onCancel,
  onGuardians,
}: {
  group: AdminTeamChatGroup;
  pending: Pending | null;
  busy: boolean;
  onToggle: (on: boolean) => void;
  onConfirm: () => void;
  onCancel: () => void;
  onGuardians: (include: boolean) => void;
}) {
  const theme = useTheme();
  const shownOn = pending ? pending.on : group.is_on;
  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <View style={styles.text}>
          <ThemedText type="smallBold">{group.team_name}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {teamGroupLine(group)}
          </ThemedText>
          {group.is_on && group.unread_posts > 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              {group.unread_posts === 1 ? '1 unread post' : `${group.unread_posts} unread posts`}
            </ThemedText>
          ) : null}
        </View>
        <SettingSwitch
          label={wholeGroupName(group)}
          value={shownOn}
          disabled={busy || !!pending}
          onValueChange={onToggle}
        />
      </View>

      {pending ? (
        <View style={[styles.warning, { borderColor: theme.attention }]}>
          <StatusLine
            text={pending.on ? 'This group has members under 18' : 'Members have unread posts'}
            tone="attention"
          />
          <ThemedText type="small">{pending.text}</ThemedText>
          <Button
            title={pending.on ? 'Turn on with under 18s in it' : 'Turn off'}
            variant={pending.on ? 'primary' : 'danger'}
            onPress={onConfirm}
            busy={busy}
          />
          <Button title="Cancel" variant="secondary" onPress={onCancel} />
        </View>
      ) : null}

      {group.is_on && !pending && group.under_18_count > 0 ? (
        <View style={[styles.row, styles.sub, { borderTopColor: theme.backgroundSelected }]}>
          <View style={styles.text}>
            <ThemedText type="smallBold">Parents and guardians in the group</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {group.include_guardians
                ? 'Verified parents and guardians of its under 18s read every post here.'
                : 'They get a copy of every post in their inbox instead. Parents of a child with no account stay in to post for them.'}
            </ThemedText>
          </View>
          <SettingSwitch
            label={`Parents and guardians in ${wholeGroupName(group)}`}
            value={group.include_guardians}
            disabled={busy}
            onValueChange={onGuardians}
          />
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: Spacing.two,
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
    paddingTop: Spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  warning: {
    gap: Spacing.two,
    borderWidth: 2,
    borderRadius: Spacing.two,
    padding: Spacing.three,
  },
});
