import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ChatGroupSettings, SaveStateLine } from '@/components/chat-group-settings';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, PressableCard } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import {
  type AdminChatGroup,
  type AdminTeamChatGroup,
  groupRuleSummary,
  peopleCount,
  teamGroupsOnLine,
} from '@/lib/chat-groups';
import { useFeatureSettings } from '@/lib/feature-settings';
import { supabase } from '@/lib/supabase';
import { teamLabel, useTeamList } from '@/lib/use-teams';

/**
 * Club setup > Chat groups: chat groups on or off, reactions in them, and the
 * groups admins set up. Admins see who is in each group and how many posts it
 * has, never the posts, unless they're in the group themselves. The switches
 * save as they change.
 */
export default function AdminChatGroupsScreen() {
  const feature = useFeatureSettings();
  const { teams, reload: reloadTeams } = useTeamList();
  const [groups, setGroups] = useState<AdminChatGroup[] | null>(null);
  const [teamGroups, setTeamGroups] = useState<AdminTeamChatGroup[] | null>(null);
  const on = feature.features.chatGroups;

  const load = useCallback(async () => {
    const [{ data }, { data: teamData }] = await Promise.all([
      supabase.rpc('admin_chat_groups'),
      supabase.rpc('admin_team_chat_groups'),
    ]);
    setGroups((data as AdminChatGroup[] | null) ?? []);
    setTeamGroups((teamData as AdminTeamChatGroup[] | null) ?? []);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      reloadTeams();
    }, [load, reloadTeams]),
  );

  return (
    <Screen header={<SaveStateLine state={feature.state} settings={feature.settings} />}>
      <ChatGroupSettings feature={feature} />
      {on && teamGroups !== null ? (
        <PressableCard onPress={() => router.push('/admin/chat-groups/teams')}>
          <ThemedText type="smallBold">Squad and team groups</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            A group for everyone in a squad or team, athletes too, turned on one at a time.{' '}
            {teamGroupsOnLine(teamGroups)}.
          </ThemedText>
        </PressableCard>
      ) : null}
      {on && groups !== null ? <Groups groups={groups} teams={teams} /> : null}
    </Screen>
  );
}

/** The groups admins set up, and the button to set up another. */
function Groups({
  groups,
  teams,
}: {
  groups: AdminChatGroup[];
  teams: ReturnType<typeof useTeamList>['teams'];
}) {
  return (
    <View style={styles.list}>
      <ThemedText type="smallBold">Groups</ThemedText>
      <Button title="New group" onPress={() => router.push('/admin/chat-groups/edit')} />
      <ThemedText type="small" themeColor="textSecondary">
        Every squad and team also has automatic groups for its coaches and managers, its coaches and
        physios (with any Head Physio), and each team’s coaches and captains, plus one for all
        managers, and the whole squad and team groups you turn on. Members find them in their
        Messages inbox, and can mute or archive any they don’t need.
      </ThemedText>
      {groups.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          No groups set up yet.
        </ThemedText>
      ) : (
        <View style={styles.list}>
          {groups.map((g) => {
            const teamNames = teams
              .filter((t) => g.team_ids.includes(t.id))
              .map((t) => teamLabel(t, teams));
            return (
              <PressableCard
                key={g.id}
                onPress={() =>
                  router.push({
                    pathname: '/admin/chat-groups/edit',
                    params: { id: g.id },
                  })
                }>
                <ThemedText type="smallBold">
                  {g.name}
                  {g.closed_at ? ' (closed)' : ''}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {groupRuleSummary(g.roles, teamNames, g.people.length, {
                    clubRoles: g.club_roles,
                    posts: g.posts,
                    coachTitles: g.coach_titles,
                  })}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {peopleCount(g.member_count)}
                  {g.under_18_count > 0 ? `, ${g.under_18_count} under 18` : ''} ·{' '}
                  {g.post_count === 1 ? '1 post' : `${g.post_count} posts`}
                </ThemedText>
              </PressableCard>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: Spacing.two,
  },
});
