import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { LookChooser } from '@/components/messages/look-chooser';
import { PeoplePicker } from '@/components/people-picker';
import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ChipGroup, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import {
  type AdminChatGroup,
  CLUB_POSTS,
  DELETE_GROUP_WARNING,
  type ClubPost,
  CLUB_ROLES,
  COACH_TITLES,
  type CoachTitle,
  clubRolesOf,
  groupRuleSummary,
  peopleCount,
  squadRolesHint,
  TEAM_ROLES,
  under18Note,
} from '@/lib/chat-groups';
import { DEFAULT_LOOK, groupLooks, type GroupLook } from '@/lib/chat-group-icons';
import { pluralRoleLabels } from '@/lib/labels';
import { type PickablePerson, withoutPerson, withPerson } from '@/lib/people-picker';
import { memberName } from '@/lib/reports';
import { supabase } from '@/lib/supabase';
import type { AppRole } from '@/lib/types';
import { teamLabel, useTeams } from '@/lib/use-teams';

type Person = { id: string; full_name: string | null; email: string | null };

/**
 * Sets up or changes an admin's chat group: a name, and who is in it. Club
 * roles, club posts (Child Safety Officer and the like), squads and teams,
 * squad and team roles, and named people. With squads or teams chosen, the
 * squad and team roles chosen are only those in them (Matt, 8 December
 * 2026); club roles and posts stay the whole club's. Who is in it
 * is worked out when each post is sent, so it follows squad, team and post
 * changes.
 */
export default function EditChatGroupScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { session } = useAuth();
  const theme = useTheme();
  const teams = useTeams();
  const [loaded, setLoaded] = useState(!id);
  const [name, setName] = useState('');
  // Club roles, and squad and team roles (which narrow the chosen squads and
  // teams), kept in one list; and club posts.
  const [clubRoles, setClubRoles] = useState<AppRole[]>([]);
  const [posts, setPosts] = useState<ClubPost[]>([]);
  // Only head or assistant coaches, when Coaches is chosen; empty for all.
  const [coachTitles, setCoachTitles] = useState<CoachTitle[]>([]);
  // Titles only count while Coaches is chosen.
  const coachesChosen = clubRoles.includes('coach');
  const titlesChosen = useMemo(
    () => (coachesChosen ? coachTitles : []),
    [coachesChosen, coachTitles],
  );
  const [teamIds, setTeamIds] = useState<string[]>([]);
  const [people, setPeople] = useState<PickablePerson[]>([]);
  const [everyone, setEveryone] = useState<PickablePerson[]>([]);
  const [closedAt, setClosedAt] = useState<string | null>(null);
  // The icon and colour of the group's circle, saved as soon as one is tapped.
  const [look, setLook] = useState<GroupLook>(DEFAULT_LOOK);
  const [preview, setPreview] = useState<{
    member_count: number;
    under_18_count: number;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  // The admin has seen the under-18 warning and pressed Save again.
  const [under18Confirmed, setUnder18Confirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The admin pressed Delete once and sees the warning; a second press deletes.
  const [deleteAsked, setDeleteAsked] = useState(false);

  const load = useCallback(async () => {
    const [{ data: members }, groupsResult, looksResult] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, full_name, email')
        .eq('status', 'approved')
        .order('full_name'),
      id ? supabase.rpc('admin_chat_groups') : Promise.resolve({ data: [] }),
      id ? supabase.rpc('my_chat_group_icons') : Promise.resolve({ data: [] }),
    ]);
    const pickable = ((members as Person[] | null) ?? []).map((m) => ({
      id: m.id,
      name: memberName(m),
      email: m.email,
    }));
    setEveryone(pickable);
    if (id) {
      const group = ((groupsResult.data as AdminChatGroup[] | null) ?? []).find((g) => g.id === id);
      if (group) {
        setName(group.name);
        // Roles saved under "Only these roles in them" show among the rest.
        setClubRoles(clubRolesOf(group.roles, group.club_roles));
        setPosts(group.posts ?? []);
        setCoachTitles(group.coach_titles ?? []);
        setTeamIds(group.team_ids);
        setPeople(pickable.filter((p) => group.people.includes(p.id)));
        setClosedAt(group.closed_at);
        setLook(groupLooks(looksResult.data).get(group.id) ?? DEFAULT_LOOK);
      }
      setLoaded(true);
    } else {
      // The admin setting it up is in it, so they can post; they can take
      // themselves off if they're only setting it up for others.
      const me = pickable.find((p) => p.id === session?.user.id);
      if (me) setPeople((list) => (list.length ? list : [me]));
    }
  }, [id, session]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // How many people it takes in, as chosen so far.
  useEffect(() => {
    let current = true;
    supabase
      .rpc('admin_chat_group_preview', {
        p_roles: [],
        p_team_ids: teamIds,
        p_people: people.map((p) => p.id),
        p_club_roles: clubRoles,
        p_posts: posts,
        p_coach_titles: titlesChosen,
      })
      .then(({ data }) => {
        if (!current) return;
        const row = (data as { member_count: number; under_18_count: number }[] | null)?.[0];
        setPreview(row ?? null);
        setUnder18Confirmed(false);
      });
    return () => {
      current = false;
    };
  }, [teamIds, people, clubRoles, posts, titlesChosen]);

  function toggleTeam(teamId: string) {
    setTeamIds((list) => toggled(list, teamId));
  }

  async function save() {
    // A group with members under 18 asks once more (Matt, 24 November 2026).
    if (preview && preview.under_18_count > 0 && !under18Confirmed) {
      setUnder18Confirmed(true);
      return;
    }
    setBusy(true);
    setError(null);
    const { error: saveError } = await supabase.rpc('admin_save_chat_group', {
      p_id: id ?? null,
      p_name: name,
      p_roles: [],
      p_team_ids: teamIds,
      p_people: people.map((p) => p.id),
      p_club_roles: clubRoles,
      p_posts: posts,
      p_coach_titles: titlesChosen,
    });
    setBusy(false);
    if (saveError) {
      setError(saveError.message);
      return;
    }
    router.back();
  }

  // The choice shows at once, and goes back if it didn't save.
  async function saveLook(next: GroupLook) {
    const before = look;
    setLook(next);
    setError(null);
    const { error: lookError } = await supabase.rpc('admin_set_chat_group_icon', {
      p_group_id: id,
      p_icon: next.icon,
      p_colour: next.colour,
    });
    if (lookError) {
      setLook(before);
      setError(lookError.message);
    }
  }

  async function setClosed(closed: boolean) {
    if (!id) return;
    setBusy(true);
    const { error: closeError } = await supabase.rpc('admin_set_chat_group_closed', {
      p_id: id,
      p_closed: closed,
    });
    setBusy(false);
    if (closeError) {
      setError(closeError.message);
      return;
    }
    router.back();
  }

  // Deleting is for good (Matt, 8 December 2026): asks once more first.
  async function deleteGroup() {
    if (!id) return;
    if (!deleteAsked) {
      setDeleteAsked(true);
      return;
    }
    setBusy(true);
    setError(null);
    const { error: deleteError } = await supabase.rpc('admin_delete_chat_group', { p_id: id });
    setBusy(false);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    router.back();
  }

  if (!loaded) return <Screen>{null}</Screen>;

  const teamNames = teams.filter((t) => teamIds.includes(t.id)).map((t) => teamLabel(t, teams));
  const note = preview ? under18Note(preview.under_18_count) : null;

  return (
    <Screen>
      <Stack.Screen options={{ title: id ? 'Chat group' : 'New chat group' }} />
      <TextField
        label="Name"
        value={name}
        onChangeText={setName}
        placeholder="Such as Selectors"
        maxLength={80}
      />

      <ChipGroup
        label="Club roles (optional)"
        options={CLUB_ROLES.map((r) => ({ value: r, label: pluralRoleLabels[r] }))}
        selected={clubRoles}
        onToggle={(r) => setClubRoles((list) => toggled(list, r))}
      />
      <ChipGroup
        label="Club posts (optional)"
        options={CLUB_POSTS}
        selected={posts}
        onToggle={(p) => setPosts((list) => toggled(list, p))}
      />
      <ChipGroup
        label="Squads and teams (optional)"
        options={teams.map((t) => ({
          value: t.id,
          label: teamLabel(t, teams),
        }))}
        selected={teamIds}
        onToggle={toggleTeam}
      />
      <ChipGroup
        label="Squad and team roles (optional)"
        options={TEAM_ROLES.map((r) => ({ value: r, label: pluralRoleLabels[r] }))}
        selected={clubRoles}
        onToggle={(r) => setClubRoles((list) => toggled(list, r))}
      />
      <ThemedText type="small" themeColor="textSecondary">
        {squadRolesHint(teamIds.length)}
      </ThemedText>
      {coachesChosen ? (
        <ChipGroup
          label="Which coaches (optional)"
          options={COACH_TITLES}
          selected={coachTitles}
          onToggle={(t) => setCoachTitles((list) => toggled(list, t))}
        />
      ) : null}
      <PeoplePicker
        label="People"
        hint="Anyone else to add by name."
        people={everyone}
        selected={people}
        onAdd={(p) => setPeople((list) => withPerson(list, p))}
        onRemove={(p) => setPeople((list) => withoutPerson(list, p.id))}
        placeholder="Name or email"
      />

      <View style={styles.summary}>
        <ThemedText type="smallBold">
          {groupRuleSummary([], teamNames, people.length, {
            clubRoles,
            posts,
            coachTitles: titlesChosen,
          })}
        </ThemedText>
        {preview ? (
          <ThemedText type="small" themeColor="textSecondary">
            {peopleCount(preview.member_count)} now. It follows squad, team and post changes.
          </ThemedText>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary">
          Admins don’t read groups they aren’t in. Guests and temporary helpers are never included.
        </ThemedText>
      </View>

      {note ? (
        <Card style={[styles.warning, { borderColor: theme.attention }]}>
          <StatusLine text="This group includes members under 18" tone="attention" />
          <ThemedText type="small">{note}</ThemedText>
          {under18Confirmed ? (
            <ThemedText type="smallBold">Tap Save again to set it up with them in it.</ThemedText>
          ) : null}
        </Card>
      ) : null}

      {id ? (
        <Card style={styles.summary}>
          <ThemedText type="smallBold">Icon and colour</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            How the group’s circle looks for everyone in it. Saved as soon as you tap one.
          </ThemedText>
          <LookChooser look={look} onChange={saveLook} />
        </Card>
      ) : null}

      <ErrorText>{error}</ErrorText>
      <Button
        title={under18Confirmed ? 'Save with under 18s in it' : 'Save'}
        onPress={save}
        busy={busy}
      />
      {id ? (
        <Button
          title={closedAt ? 'Open the group again' : 'Close the group'}
          variant="secondary"
          onPress={() => setClosed(!closedAt)}
          busy={busy}
        />
      ) : null}
      {id ? (
        <ThemedText type="small" themeColor="textSecondary">
          Closing keeps every post. Nobody can add to a closed group until it’s opened again.
        </ThemedText>
      ) : null}
      {id && deleteAsked ? (
        <Card style={[styles.warning, { borderColor: theme.attention }]}>
          <StatusLine text="Deleting is permanent" tone="attention" />
          <ThemedText type="small">{DELETE_GROUP_WARNING}</ThemedText>
        </Card>
      ) : null}
      {id ? (
        <Button
          title={deleteAsked ? 'Delete for good' : 'Delete the group'}
          variant={deleteAsked ? 'danger' : 'dangerOutline'}
          onPress={deleteGroup}
          busy={busy}
        />
      ) : null}
      {id && deleteAsked ? (
        <Button title="Keep the group" variant="secondary" onPress={() => setDeleteAsked(false)} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: {
    gap: Spacing.one,
  },
  warning: {
    gap: Spacing.one,
    borderWidth: 2,
  },
});

function toggled<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
}
