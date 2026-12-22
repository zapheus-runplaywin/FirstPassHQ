import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { View, StyleSheet } from 'react-native';

import MemberScreen from '@/app/admin/[id]';
import { FormSection } from '@/components/form-section';
import { ListDetail, useListDetail } from '@/components/list-detail';
import { RowGroup } from '@/components/row-group';
import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ChipGroup, PressableCard, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { formatDate, isMinor } from '@/lib/age';
import { clubToday } from '@/lib/club-time';
import { formatMonth } from '@/lib/format';
import { PROFILE_COLUMNS, useAuth } from '@/lib/auth';
import { useSquads } from '@/lib/club';
import { athletesWithVerifiedGuardian } from '@/lib/guardian-links';
import { rejectionReasonLabels, roleLabels, rolesLabel, staffTitle } from '@/lib/labels';
import {
  ageFilterLabels,
  ageFilters,
  filterCount,
  filtersSummary,
  memberMatchesFilters,
  NO_FILTERS,
  NO_GROUP,
  roleFilterOptions,
  statusFilterLabels,
  statusFilters,
  toggleFilter,
  type MemberFilters,
} from '@/lib/member-filters';
import {
  firstMemberTodo,
  isMemberTodoKind,
  memberMatchesTodo,
  type MemberTodoContext,
  memberPageHref,
  memberTodoCopy,
  type MemberTodoKind,
} from '@/lib/member-todos';
import { barringNotices, safetyIssues } from '@/lib/safety';
import { type NoAppChildRequest, withNoAppLabel } from '@/lib/no-app-child';
import type { PostHolder } from '@/lib/reports';
import { supabase } from '@/lib/supabase';
import type {
  CoachTitle,
  Profile,
  Team,
  TeamRole,
  VolunteerExemption,
  WwccApplication,
  WwccSubmission,
} from '@/lib/types';
import { rolesOf } from '@/lib/roles';
import { teamLabel, useTeams } from '@/lib/use-teams';

/** What a member's page is opened with: the member, and the to-do it was opened from. */
type MemberParams = { id: string; todo?: string };

/** How a list of members opens one: `chosenId` is the member open beside the list, if one is. */
type Opening = { chosenId: string | null; onOpen: (params: MemberParams) => void };

/** One squad or team a member is in, in any role. */
type StaffRow = {
  profile_id: string;
  team_id: string;
  team_role: TeamRole;
  coach_title: CoachTitle | null;
  team: Pick<Team, 'name' | 'kind' | 'sort_order'>;
};

export default function MembersScreen() {
  // Opened from a home screen to-do: only the people it is about.
  const params = useLocalSearchParams<{ todo?: string }>();
  const { session } = useAuth();
  const todo = isMemberTodoKind(params.todo) ? params.todo : null;
  // On a tablet a member's page opens beside the list; otherwise on its own screen.
  const detail = useListDetail<MemberParams>((chosen) =>
    router.push({ pathname: '/admin/[id]', params: chosen }),
  );
  const chosenId = detail.chosen?.id ?? null;
  const [loaded, setLoaded] = useState(false);
  const [notices, setNotices] = useState<Set<string>>(new Set());
  const [postHolders, setPostHolders] = useState<Set<string>>(new Set());
  const [stuckAthletes, setStuckAthletes] = useState<string[]>([]);
  const [members, setMembers] = useState<Profile[]>([]);
  const [links, setLinks] = useState<Pair[]>([]);
  const [requests, setRequests] = useState<Pair[]>([]);
  const [noAppRequests, setNoAppRequests] = useState<NoAppChildRequest[]>([]);
  const [exemptions, setExemptions] = useState<Map<string, VolunteerExemption>>(new Map());
  const [applications, setApplications] = useState<Map<string, WwccApplication>>(new Map());
  // Cards members sent in themselves, waiting for an admin.
  const [submitted, setSubmitted] = useState<Map<string, WwccSubmission>>(new Map());
  const [groupTitles, setGroupTitles] = useState<Map<string, string>>(new Map());
  const [inactive, setInactive] = useState<Map<string, string>>(new Map());
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<MemberFilters>(NO_FILTERS);
  // Ids of the current squads and teams each member is in, for the filters.
  const [memberGroups, setMemberGroups] = useState<Map<string, string[]>>(new Map());
  const teams = useTeams();
  const usesSquads = useSquads();
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [
      profilesResult,
      guardiansResult,
      exemptionsResult,
      staffResult,
      inactiveResult,
      applicationsResult,
      requestsResult,
      noticesResult,
      unendorsableResult,
      noAppResult,
      submittedResult,
      postsResult,
    ] = await Promise.all([
      supabase.from('profiles').select(PROFILE_COLUMNS).order('full_name', { nullsFirst: false }),
      supabase.from('guardianships').select('guardian_id, athlete_id'),
      supabase.rpc('admin_volunteer_exemptions'),
      // Everyone in this season's squads and teams: coaches' and managers'
      // titles, and the squad or team filter.
      supabase
        .from('team_members')
        .select(
          'profile_id, team_id, team_role, coach_title, team:teams!inner (name, kind, sort_order)',
        )
        .eq('team.archived', false),
      // Members with no squad, team or club role for 2 years.
      supabase.rpc('admin_inactive_members'),
      supabase.rpc('admin_wwcc_applications'),
      // Parents and guardians who entered a child's link code.
      supabase.from('guardian_link_requests').select('guardian_id, athlete_id'),
      // Barring notices the governing body hasn't been told about yet.
      supabase
        .from('screening_notices')
        .select('profile_id')
        .in('kind', barringNotices)
        .is('governing_body_told_on', null),
      // Athletes asking for clearance whom nobody can endorse, for that to-do.
      todo === 'unendorsable'
        ? supabase.rpc('admin_unendorsable_clearances')
        : Promise.resolve({ data: null }),
      // Children parents asked the club to add, who won't use the app.
      supabase.rpc('admin_no_app_child_requests'),
      supabase.rpc('admin_wwcc_submissions'),
      // Who holds a safeguarding post: they need a check whatever their role.
      supabase.rpc('safeguarding_post_members'),
    ]);
    setPostHolders(
      new Set(((postsResult.data as PostHolder[] | null) ?? []).map((h) => h.profile_id)),
    );
    setNotices(
      new Set(
        ((noticesResult.data as { profile_id: string }[] | null) ?? []).map((n) => n.profile_id),
      ),
    );
    setStuckAthletes(
      ((unendorsableResult.data as { athlete_name: string | null }[] | null) ?? []).map(
        (row) => row.athlete_name ?? 'An athlete',
      ),
    );
    setInactive(
      new Map(
        ((inactiveResult.data as { profile_id: string; last_active: string }[] | null) ?? []).map(
          (row) => [row.profile_id, row.last_active],
        ),
      ),
    );
    const places = (staffResult.data as unknown as StaffRow[] | null) ?? [];
    const groupsOf = new Map<string, string[]>();
    for (const row of places) {
      groupsOf.set(row.profile_id, [...(groupsOf.get(row.profile_id) ?? []), row.team_id]);
    }
    setMemberGroups(groupsOf);
    const staff = places.filter((row) => row.team_role === 'coach' || row.team_role === 'manager');
    const byMember = new Map<string, StaffRow[]>();
    for (const row of staff)
      byMember.set(row.profile_id, [...(byMember.get(row.profile_id) ?? []), row]);
    setGroupTitles(new Map([...byMember].map(([id, rows]) => [id, staffTitle(rows)])));
    const open = ((exemptionsResult.data as VolunteerExemption[] | null) ?? []).filter(
      (e) => !e.ended_at,
    );
    setExemptions(new Map(open.map((e) => [e.profile_id, e])));
    const openApplications = ((applicationsResult.data as WwccApplication[] | null) ?? []).filter(
      (a) => !a.ended_at,
    );
    setApplications(new Map(openApplications.map((a) => [a.profile_id, a])));
    setSubmitted(
      new Map(
        ((submittedResult.data as WwccSubmission[] | null) ?? []).map((sub) => [
          sub.profile_id,
          sub,
        ]),
      ),
    );
    setMembers((profilesResult.data as Profile[] | null) ?? []);
    setLinks((guardiansResult.data as Pair[] | null) ?? []);
    setRequests((requestsResult.data as Pair[] | null) ?? []);
    setNoAppRequests((noAppResult.data as NoAppChildRequest[] | null) ?? []);
    setLoaded(true);
  }, [todo]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const byId = new Map(members.map((m) => [m.id, m]));
  const nameOf = (id: string) => byId.get(id)?.full_name || 'someone';
  // Children with an approved, verified parent or guardian: the rest are locked.
  const withGuardian = athletesWithVerifiedGuardian(links, (id) => byId.get(id));
  const codeEnteredFor = (guardianId: string) =>
    requests.filter((r) => r.guardian_id === guardianId).map((r) => nameOf(r.athlete_id));
  const noAppText = (guardianId: string) => {
    const names = noAppRequests.filter((r) => r.guardian_id === guardianId).map((r) => r.full_name);
    return names.length > 0 ? `Asked to add ${names.join(' and ')}, who won’t use the app` : '';
  };
  const codeEnteredBy = (athleteId: string) =>
    requests.filter((r) => r.athlete_id === athleteId).map((r) => nameOf(r.guardian_id));

  const query = search.trim().toLowerCase();
  const matching = members.filter(
    (m) =>
      !query ||
      [m.full_name, m.preferred_name, m.email, m.playhq_email].some((v) =>
        v?.toLowerCase().includes(query),
      ),
  );
  const waiting = matching
    .filter((m) => m.status === 'pending' && m.join_requested_at)
    .sort((a, b) => (a.join_requested_at ?? '').localeCompare(b.join_requested_at ?? ''));
  const approved = matching.filter((m) => m.status === 'approved');
  // Approved parents and guardians who entered another child's code.
  const askingToLink = approved.filter(
    (m) =>
      requests.some((r) => r.guardian_id === m.id) ||
      noAppRequests.some((r) => r.guardian_id === m.id),
  );
  // The people behind the child-safety to-dos on the home screen, with why.
  const issues = new Map(
    approved.map((m) => [
      m.id,
      safetyIssues(
        m,
        withGuardian.has(m.id),
        exemptions.get(m.id),
        applications.get(m.id),
        postHolders.has(m.id),
      ),
    ]),
  );
  const needsChecking = approved.filter((m) => issues.get(m.id)?.length);
  // The Members list, narrowed by the filters (the sections above it are work to do, so stay whole).
  const filtering = filterCount(filters) > 0;
  const shown = filtering
    ? approved.filter((m) =>
        memberMatchesFilters(m, filters, {
          groupIds: memberGroups.get(m.id) ?? [],
          needsChecking: !!issues.get(m.id)?.length,
          holdsPost: postHolders.has(m.id),
        }),
      )
    : approved;
  const groupOptions = [
    ...teams
      .filter((t) => [...memberGroups.values()].some((ids) => ids.includes(t.id)))
      .map((t) => ({ value: t.id, label: teamLabel(t, teams) })),
    { value: NO_GROUP, label: usesSquads ? 'No squad or team' : 'No team' },
  ];
  const groupName = (id: string) =>
    groupOptions.find((o) => o.value === id)?.label ?? 'A squad or team';
  const gone = approved.filter((m) => inactive.has(m.id));
  const notRequested = matching.filter((m) => m.status === 'pending' && !m.join_requested_at);
  const rejected = matching.filter((m) => m.status === 'rejected');

  const today = clubToday();
  const todoContext = (m: Profile): MemberTodoContext => ({
    hasVerifiedGuardian: withGuardian.has(m.id),
    exemption: exemptions.get(m.id),
    application: applications.get(m.id),
    noticeToReport: notices.has(m.id),
    holdsPost: postHolders.has(m.id),
    submitted: submitted.has(m.id),
    inactive: inactive.has(m.id),
    today,
    self: m.id === session?.user.id,
  });
  const focused = todo
    ? members
        .filter((m) => memberMatchesTodo(todo, m, todoContext(m)))
        .sort((a, b) =>
          todo === 'join'
            ? (a.join_requested_at ?? '').localeCompare(b.join_requested_at ?? '')
            : 0,
        )
    : [];

  const opening: Opening = { chosenId, onOpen: detail.open };
  const beside = {
    chosen: detail.chosen,
    detail: <MemberScreen />,
    title: 'Member',
    hint: 'Choose a member to open their page here.',
    onLeave: () => {
      detail.close();
      load();
    },
    onChanged: load,
  };

  if (todo) {
    const list = (
      <TodoMembers
        {...opening}
        split={detail.split}
        kind={todo}
        loaded={loaded}
        members={focused}
        stuckAthletes={stuckAthletes}
        refreshing={refreshing}
        onRefresh={onRefresh}
        describe={(m) => {
          if (todo === 'join') {
            return `Asked to join as ${m.requested_role ? roleLabels[m.requested_role] : 'a member'}${saysUnder18(m) ? ' · Says they’re under 18' : ''}${m.verified_at ? ' · Verified in person' : ''}${linkLabel(m, codeEnteredFor(m.id), codeEnteredBy(m.id))}${noAppText(m.id) ? ` · ${noAppText(m.id)}` : ''}`;
          }
          if (todo === 'inactive') {
            return `${rolesLabel(rolesOf(m))} · Last active ${formatMonth(new Date(inactive.get(m.id) ?? ''))}`;
          }
          if (todo === 'unendorsable') {
            return rolesLabel(rolesOf(m), m.title, m.head_physio, groupTitles.get(m.id));
          }
          if (todo === 'notice') return `${rolesLabel(rolesOf(m))} · Notice not reported yet`;
          if (todo === 'wwcc-sent') {
            const sub = submitted.get(m.id);
            return `${rolesLabel(rolesOf(m))} · Sent in card ${sub?.card_number ?? ''}, expires ${formatDate(sub?.expires_on)}`;
          }
          const why = issues.get(m.id) ?? [];
          return [rolesLabel(rolesOf(m)), ...why].join(' · ');
        }}
      />
    );
    return <ListDetail {...beside}>{list}</ListDetail>;
  }

  const list = (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <TextField
        label="Search"
        value={search}
        onChangeText={setSearch}
        placeholder="Name, preferred name or email"
        autoCapitalize="none"
      />
      <Section
        {...opening}
        // Opens their page at what needs doing, as the to-do on Today would.
        todoFor={(m) => firstMemberTodo(m, todoContext(m))}
        title="Needs checking"
        members={needsChecking}
        describe={(m) =>
          `${rolesLabel(rolesOf(m))} · ${issues.get(m.id)?.join(' · ')}${
            submitted.has(m.id) ? ' · Sent in a card to check' : ''
          }`
        }
        warn
      />
      <Section
        {...opening}
        todoFor={() => 'join'}
        title="Waiting for approval"
        empty="No requests waiting."
        members={waiting}
        describe={(m) =>
          `Asked to join as ${m.requested_role ? roleLabels[m.requested_role] : 'a member'}${saysUnder18(m) ? ' · Says they’re under 18' : ''}${m.verified_at ? ' · Verified in person' : ''}${linkLabel(m, codeEnteredFor(m.id), codeEnteredBy(m.id))}${noAppText(m.id) ? ` · ${noAppText(m.id)}` : ''}`
        }
      />
      <Section
        {...opening}
        title="Parents asking to be linked"
        members={askingToLink}
        describe={(m) =>
          [
            codeEnteredFor(m.id).length > 0
              ? `Entered ${codeEnteredFor(m.id).join(' and ')}’s code`
              : '',
            noAppText(m.id),
            'Link them on their page',
          ]
            .filter(Boolean)
            .join(' · ')
        }
        warn
      />
      {/* Just above the list it narrows, so what it shows is right under it. */}
      <FormSection
        title={filtering ? `Filters (${filterCount(filters)})` : 'Filters'}
        summary={filtersSummary(filters, groupName)}>
        <ChipGroup
          label="Role"
          options={roleFilterOptions(approved)}
          selected={filters.roles}
          onToggle={(v) => setFilters((f) => toggleFilter(f, 'roles', v))}
        />
        <ChipGroup
          label={usesSquads ? 'Squad or team' : 'Team'}
          options={groupOptions}
          selected={filters.groups}
          onToggle={(v) => setFilters((f) => toggleFilter(f, 'groups', v))}
        />
        <ChipGroup
          label="Age"
          options={ageFilters.map((a) => ({ value: a, label: ageFilterLabels[a] }))}
          selected={filters.age}
          onToggle={(v) => setFilters((f) => toggleFilter(f, 'age', v))}
        />
        <ChipGroup
          label="Checks and app"
          options={statusFilters.map((s) => ({ value: s, label: statusFilterLabels[s] }))}
          selected={filters.status}
          onToggle={(v) => setFilters((f) => toggleFilter(f, 'status', v))}
        />
        {filtering ? (
          <Button
            title="Clear filters"
            variant="secondary"
            onPress={() => setFilters(NO_FILTERS)}
          />
        ) : null}
      </FormSection>
      <Section
        {...opening}
        title="Members"
        count={filtering ? `${shown.length} of ${approved.length}` : undefined}
        empty={filtering ? 'Nobody matches these filters.' : 'No approved members yet.'}
        members={shown}
        describe={(m) =>
          issues.get(m.id)?.length
            ? `${rolesLabel(rolesOf(m))} · Needs checking`
            : rolesLabel(rolesOf(m), m.title, m.head_physio, groupTitles.get(m.id))
        }
      />
      <Section
        {...opening}
        title="No team or role for 2 years"
        members={gone}
        describe={(m) =>
          `${rolesLabel(rolesOf(m))} · Last active ${formatMonth(new Date(inactive.get(m.id) ?? ''))} · Delete them if they’ve left`
        }
      />
      <Section
        {...opening}
        title="Signed in, no request yet"
        members={notRequested}
        describe={(m) => m.email ?? ''}
      />
      <Section
        {...opening}
        title="Not approved"
        members={rejected}
        describe={(m) =>
          m.rejection_reason ? rejectionReasonLabels[m.rejection_reason] : (m.email ?? '')
        }
      />
    </Screen>
  );
  return <ListDetail {...beside}>{list}</ListDetail>;
}

/**
 * The people a home screen to-do is about. With only one, their page opens
 * straight away at the action; with none left, it says so.
 */
function TodoMembers({
  kind,
  loaded,
  members,
  stuckAthletes,
  refreshing,
  onRefresh,
  describe,
  split,
  chosenId,
  onOpen,
}: {
  /** True on a window where a member's page opens beside this list. */
  split: boolean;
  kind: MemberTodoKind;
  loaded: boolean;
  members: Profile[];
  stuckAthletes: string[];
  refreshing: boolean;
  onRefresh: () => void;
  describe: (member: Profile) => string;
} & Opening) {
  const copy = memberTodoCopy[kind];
  // Opens the only person once. Coming back here afterwards shows the list.
  // Beside the list it opens there, and the list stays.
  const checked = useRef(false);
  useEffect(() => {
    if (!loaded || checked.current) return;
    checked.current = true;
    if (members.length !== 1) return;
    if (split) onOpen({ id: members[0].id, todo: kind });
    else router.replace(memberPageHref(members[0].id, kind));
  }, [loaded, members, kind, split, onOpen]);

  const intro =
    kind === 'unendorsable' && stuckAthletes.length > 0
      ? `Nobody can endorse the clearance for ${stuckAthletes.join(', ')}. ${copy.action}`
      : copy.action;

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <Stack.Screen options={{ title: copy.heading }} />
      {!loaded ? (
        <ThemedText type="small" themeColor="textSecondary">
          Loading…
        </ThemedText>
      ) : members.length === 0 ? (
        <Card>
          <ThemedText type="cardTitle">All done</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {copy.empty}
          </ThemedText>
        </Card>
      ) : (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            {intro}
          </ThemedText>
          <View style={styles.section}>
            <RowGroup>
              {members.map((m) => (
                <PressableCard
                  key={m.id}
                  selected={chosenId === null ? undefined : m.id === chosenId}
                  onPress={() => onOpen({ id: m.id, todo: kind })}>
                  <ThemedText type="cardTitle">
                    {withNoAppLabel(m.full_name || m.email || 'Unnamed member', m.no_sign_in)}
                  </ThemedText>
                  <StatusLine text={describe(m)} tone="attention" />
                </PressableCard>
              ))}
            </RowGroup>
          </View>
        </>
      )}
      <Button
        title="Show all members"
        variant="secondary"
        onPress={() => router.replace('/admin')}
      />
    </Screen>
  );
}

function Section({
  title,
  count,
  empty,
  members,
  describe,
  warn,
  todoFor,
  chosenId,
  onOpen,
}: Opening & {
  title: string;
  /** Said beside the title, such as "4 of 30" while filtered. */
  count?: string;
  /** The to-do a member's page opens at, so a tap goes straight to the action. */
  todoFor?: (member: Profile) => MemberTodoKind | null;
  empty?: string;
  members: Profile[];
  describe: (member: Profile) => string;
  /** Show the description in the club's highlight colour. */
  warn?: boolean;
}) {
  if (members.length === 0 && !empty) return null;
  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <ThemedText type="section">{title}</ThemedText>
        {count ? (
          <ThemedText type="small" themeColor="textSecondary">
            {count}
          </ThemedText>
        ) : null}
      </View>
      {members.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          {empty}
        </ThemedText>
      ) : (
        <RowGroup>
          {members.map((m) => (
            <PressableCard
              key={m.id}
              selected={chosenId === null ? undefined : m.id === chosenId}
              onPress={() => {
                const kind = todoFor?.(m);
                onOpen(kind ? { id: m.id, todo: kind } : { id: m.id });
              }}>
              <ThemedText type="cardTitle">
                {withNoAppLabel(m.full_name || m.email || 'Unnamed member', m.no_sign_in)}
              </ThemedText>
              <StatusLine text={describe(m)} tone={warn ? 'attention' : 'quiet'} />
            </PressableCard>
          ))}
        </RowGroup>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
  heading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: Spacing.two,
  },
});

/** A parent or guardian and the child they are linked to, or asked to be. */
type Pair = { guardian_id: string; athlete_id: string };

/** Who entered whose link code, for a request waiting for approval. */
function linkLabel(m: Profile, children: string[], parents: string[]) {
  if (m.requested_role === 'guardian') {
    return children.length > 0
      ? ` · Entered ${children.join(' and ')}’s code`
      : ' · Hasn’t entered a child’s code yet';
  }
  if (parents.length > 0) return ` · ${parents.join(' and ')} entered their code`;
  return saysUnder18(m) ? ' · No parent has entered their code yet' : '';
}

/** An athlete whose date of birth at Join makes them under 18. Not checked yet. */
function saysUnder18(m: Profile) {
  return (
    m.requested_role === 'athlete' &&
    !!m.declared_date_of_birth &&
    isMinor(m.declared_date_of_birth, false)
  );
}
