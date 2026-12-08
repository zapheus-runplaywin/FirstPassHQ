/**
 * Chat groups: admins' groups for roles, squads and teams and named people,
 * and the automatic groups every squad and team gets. The database works out
 * who is in each group and who can post
 * (supabase/migrations/20261124600000_chat_groups.sql); these are the rules
 * the screens show.
 *
 * A post is an ordinary message sent to the people in the group at that
 * moment, so it is kept, archived and looked into like any other message.
 * Members under 18 post only in their own squad's or team's automatic groups
 * while a coach is in them, and read admins' groups; their parents and
 * guardians get a copy of every post. The group's coaches can remove a post.
 */
import { useFeature } from '@/lib/club';
import { pluralRoleLabels } from '@/lib/labels';
import type { AppRole } from '@/lib/types';

export type ChatGroupKind =
  | 'team_staff'
  | 'team_captains'
  | 'team_physio'
  | 'team_all'
  | 'managers'
  | 'custom';

/** Why a member can't post in a group. */
export type ReadOnlyReason = 'under_18' | 'left' | 'closed' | 'guardian' | 'no_coach';

/** One of the signed-in member's groups, from `my_chat_groups`. */
export type ChatGroup = {
  id: string;
  kind: ChatGroupKind;
  name: string;
  team_id: string | null;
  is_member: boolean;
  can_post: boolean;
  read_only_reason: ReadOnlyReason | null;
  /** The group's coaches can remove posts. */
  can_remove: boolean;
  member_count: number;
  hidden: boolean;
  unread_count: number;
  last_post_at: string | null;
  last_post: string | null;
  last_sender: string | null;
};

/** A post in a group, from `chat_group_posts`. */
export type ChatPost = {
  id: string;
  sender_id: string | null;
  sender_name: string;
  body: string;
  created_at: string;
  mine: boolean;
  body_removed: boolean;
  /** Who removed it, when one of the group's coaches did. Its text isn't shown. */
  removed_by_name: string | null;
  /** For the member's own posts only. */
  read_count: number | null;
  recipient_count: number | null;
};

/** Someone in a group, from `chat_group_members`. */
export type ChatGroupMember = {
  profile_id: string;
  full_name: string | null;
  detail: string | null;
  under_18: boolean;
};

/** An admin's group, from `admin_chat_groups`. */
export type AdminChatGroup = {
  id: string;
  name: string;
  roles: AppRole[];
  team_ids: string[];
  people: string[];
  member_count: number;
  under_18_count: number;
  post_count: number;
  created_by_name: string | null;
  created_at: string;
  closed_at: string | null;
  /** Roles across the club, whatever squads or teams are chosen. Missing before 20261125200000. */
  club_roles?: AppRole[];
  /** Club posts, which follow whoever is in them. Missing before 20261125200000. */
  posts?: ClubPost[];
  /** Only head or assistant coaches, when Coaches is chosen; empty for all. Missing before 20261208100000. */
  coach_titles?: CoachTitle[];
};

/** Which coaches an admin's group takes in, when Coaches is chosen. */
export type CoachTitle = 'head_coach' | 'assistant_coach';

export const COACH_TITLES: { value: CoachTitle; label: string }[] = [
  { value: 'head_coach', label: 'Head coaches' },
  { value: 'assistant_coach', label: 'Assistant coaches' },
];

/** Whether the club has chat groups on (Messages on too). Off until an admin turns it on. */
export function useChatGroupsOn() {
  const messages = useFeature('messages');
  const chatGroups = useFeature('chatGroups');
  return messages && chatGroups;
}

/** The note under a group a member can't post in. */
export function readOnlyNote(reason: ReadOnlyReason | null): string | null {
  switch (reason) {
    case 'under_18':
      return 'You can read this group. Members under 18 post only in their own squad’s or team’s groups while a coach is in them. Your parents or guardians see everything posted here.';
    case 'left':
      return 'You’re no longer in this group. You can still read what was posted while you were.';
    case 'closed':
      return 'An admin closed this group. Its posts are kept, but nobody can add to it.';
    case 'guardian':
      return GUARDIAN_READ_ONLY_NOTE;
    case 'no_coach':
      return NO_COACH_NOTE;
    default:
      return null;
  }
}

/** What a parent or guardian is told in a whole squad or team group they read only. */
export const GUARDIAN_READ_ONLY_NOTE =
  'You can read this group because your child is in it. Parents and guardians don’t post here, unless their child has no account of their own.';

/**
 * Why nobody posts in an admin's group that has members under 18 and no
 * coach or admin in it (Matt, 5 December 2026).
 */
export const NO_COACH_NOTE =
  'Members under 18 are in this group, so posts start once a coach or admin is in it. An admin can add one in Club › Club setup › Chat groups.';

/** A group an admin set up that nobody else is in yet. */
export const ALONE_NOTE =
  'Nobody else is in this group yet. An admin can add people in Club › Club setup › Chat groups, then you can start the conversation.';

/** What a member under 18 is told above the box they post in. */
export const UNDER_18_POSTING_NOTE =
  'Your parents or guardians see everything posted here, your own posts too. The group’s coaches can remove any post.';

/** The note under the box adults post in. */
export function postingNote(hasUnder18s: boolean) {
  return hasUnder18s
    ? 'Everyone in the group sees your post. Members under 18 are in it, so their parents or guardians see every post.'
    : 'Everyone in the group sees your post. Posts are kept like other messages.';
}

/** The line on a post a coach hid, for those who still see it. */
export function hiddenLine(name: string | null) {
  return `Hidden by ${name ?? 'a coach'}. Only its author, the group’s coaches and the author’s parents see it.`;
}

/** How far a post slides to show its action, in points. */
export const SWIPE_ACTION_WIDTH = 88;

/**
 * Whether a post let go after a swipe stays open on its action: dragged past
 * half the action's width, or flicked left.
 */
export function swipeStaysOpen(dx: number, vx: number) {
  return dx < -SWIPE_ACTION_WIDTH / 2 || vx < -0.5;
}

/** "3 people", "1 person". */
export function peopleCount(n: number) {
  return `${n} ${n === 1 ? 'person' : 'people'}`;
}

/**
 * Club roles: held across the club, outside squads and teams (Matt, 8
 * December 2026: "Admin, committee and the titled roles sit outside teams and
 * squads. Across club.").
 */
export const CLUB_ROLES: AppRole[] = ['admin', 'committee', 'statistician'];

/**
 * Squad and team roles. With squads or teams chosen they mean those in them
 * (guardians: the verified parents of their athletes); with none chosen,
 * everyone with the role across the club.
 */
export const TEAM_ROLES: AppRole[] = ['coach', 'manager', 'physio', 'athlete', 'guardian'];

function joinWords(words: string[]) {
  if (words.length <= 1) return words.join('');
  return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}

/** Club posts an admin can put in a group. Each follows whoever is in it now. */
export type ClubPost =
  | 'child_safety_officer'
  | 'complaints_manager'
  | 'wwc_officer'
  | 'head_physio';

export const CLUB_POSTS: { value: ClubPost; label: string }[] = [
  { value: 'child_safety_officer', label: 'Child Safety Officer' },
  { value: 'complaints_manager', label: 'Complaints Manager' },
  { value: 'wwc_officer', label: 'WWC Registration Officer' },
  { value: 'head_physio', label: 'Head Physio' },
];

function roleWords(roles: AppRole[], coachTitles: CoachTitle[] = []) {
  // One title chosen: "Head coaches"; both or none: "Coaches".
  const coachLabel =
    coachTitles.length === 1
      ? COACH_TITLES.find((t) => t.value === coachTitles[0])!.label
      : pluralRoleLabels.coach;
  return joinWords(
    roles.map((r, i) => {
      const label = r === 'coach' ? coachLabel : pluralRoleLabels[r];
      return i === 0 ? label : label.toLowerCase();
    }),
  );
}

/**
 * A group's roles, as the admin chose them: its club roles and any it keeps
 * in `roles` (groups saved before club roles could sit beside squads, and
 * roles chosen under the old "Only these roles in them").
 */
export function clubRolesOf(roles: AppRole[], clubRoles: AppRole[] = []) {
  return [...roles, ...clubRoles.filter((r) => !roles.includes(r))];
}

/**
 * With squads or teams chosen, the squad and team roles chosen are only those
 * in them; club roles stay the whole club's (Matt, 8 December 2026). Splits a
 * group's roles that way.
 */
export function splitGroupRoles(roles: AppRole[], teamsChosen: boolean) {
  if (!teamsChosen) return { inTeams: [] as AppRole[], clubWide: roles };
  return {
    inTeams: TEAM_ROLES.filter((r) => roles.includes(r)),
    clubWide: roles.filter((r) => !TEAM_ROLES.includes(r)),
  };
}

/** The line under Squad and team roles, for the squads and teams chosen so far. */
export function squadRolesHint(teamCount: number): string {
  if (teamCount === 0) {
    return 'With no squad or team chosen, these mean everyone with the role across the club.';
  }
  const them = teamCount === 1 ? 'this squad or team' : 'these squads and teams';
  return `Only those in ${them}; guardians are their athletes' verified parents. Choose none for everyone in ${teamCount === 1 ? 'it' : 'them'}.`;
}

/**
 * Who an admin's group takes in, in words, such as "Coaches in Open A, all
 * admins, the Child Safety Officer, plus 2 people".
 */
export function groupRuleSummary(
  roles: AppRole[],
  teamNames: string[],
  peopleCountChosen: number,
  club: { clubRoles?: AppRole[]; posts?: ClubPost[]; coachTitles?: CoachTitle[] } = {},
): string {
  const parts: string[] = [];
  const titles = club.coachTitles ?? [];
  const { inTeams, clubWide } = splitGroupRoles(
    clubRolesOf(roles, club.clubRoles),
    teamNames.length > 0,
  );
  if (teamNames.length > 0) {
    parts.push(
      inTeams.length > 0
        ? `${roleWords(inTeams, titles)} in ${joinWords(teamNames)}`
        : `Everyone in ${joinWords(teamNames)}`,
    );
  }
  if (clubWide.length > 0) {
    // "All committee" reads oddly; "All admins and committee" is fine.
    parts.push(
      clubWide.length === 1 && clubWide[0] === 'committee'
        ? 'the committee'
        : `all ${roleWords(clubWide, titles).toLowerCase()}`,
    );
  }
  for (const post of CLUB_POSTS) {
    if (club.posts?.includes(post.value)) parts.push(`the ${post.label}`);
  }
  const joined = joinWords(parts);
  const main = joined.charAt(0).toUpperCase() + joined.slice(1);
  if (peopleCountChosen === 0) return main || 'Nobody chosen yet';
  const people = peopleCount(peopleCountChosen);
  return main ? `${main}, plus ${people}` : people;
}

/** What an admin is told before deleting a group (Matt, 8 December 2026). */
export const DELETE_GROUP_WARNING =
  'There’s no undo. The group disappears for everyone, and it can’t be opened, changed or brought back. Its posts are kept in the club’s records, as every message is, for the Child Safety Officer and Complaints Manager if a concern needs them; parents keep their copies of their child’s posts. Tap Delete for good to go ahead.';

/** What an admin is told about the under-18s an unsaved group takes in. */
export function under18Note(count: number): string | null {
  if (count === 0) return null;
  return `${count === 1 ? '1 member is' : `${count} members are`} under 18. They can read the group but not post in an admin’s group, and their parents or guardians see every post, so write as you would to their parents. Nobody can post until a coach or admin is in the group. Check that a child needs to be in it.`;
}

/** The line under a group in the Inbox about its latest post. */
export function lastPostLine(group: Pick<ChatGroup, 'last_post' | 'last_sender'>) {
  if (!group.last_post) return 'No posts yet';
  return `${group.last_sender ?? 'Club'}: ${group.last_post}`;
}

/** How many posts `chat_group_posts` returns at a time. */
export const POSTS_PAGE = 50;

/**
 * Joins posts already on screen with a page just loaded (the latest, or an
 * older one), newest first for the conversation list, each post once. A post
 * in the new page replaces the one on screen, so a removal shows.
 */
export function mergePosts(shown: ChatPost[], page: ChatPost[]): ChatPost[] {
  const byId = new Map(shown.map((p) => [p.id, p]));
  for (const p of page) byId.set(p.id, p);
  return [...byId.values()].sort(
    (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) || b.id.localeCompare(a.id),
  );
}

/**
 * A squad or team and its whole group, from `admin_team_chat_groups`: whether
 * it's on, and who would be in it if it were on now.
 */
export type AdminTeamChatGroup = {
  team_id: string;
  team_name: string;
  team_kind: 'squad' | 'team';
  squad_id: string | null;
  group_id: string | null;
  is_on: boolean;
  include_guardians: boolean;
  turned_on_at: string | null;
  turned_on_by_name: string | null;
  member_count: number;
  under_18_count: number;
  /** In it only as a parent or guardian, reading or acting for a child with no account. */
  guardian_count: number;
  coach_count: number;
  post_count: number;
  /** Posts its members haven't read, and how many members have them. */
  unread_posts: number;
  unread_people: number;
};

/** "Sample Squad whole squad", as members see the group's name. */
export function wholeGroupName(t: Pick<AdminTeamChatGroup, 'team_name' | 'team_kind'>) {
  return `${t.team_name} whole ${t.team_kind === 'team' ? 'team' : 'squad'}`;
}

/** The line under a squad or team: who is in its group and how many posts. */
export function teamGroupLine(t: AdminTeamChatGroup) {
  const parts = [peopleCount(t.member_count)];
  if (t.under_18_count > 0) parts.push(`${t.under_18_count} under 18`);
  if (t.guardian_count > 0) {
    parts.push(t.guardian_count === 1 ? '1 parent' : `${t.guardian_count} parents`);
  }
  const posts = t.post_count === 1 ? '1 post' : `${t.post_count} posts`;
  return t.post_count > 0 ? `${parts.join(', ')} · ${posts}` : parts.join(', ');
}

/** How many squads and teams have their whole group on, for the link card. */
export function teamGroupsOnLine(groups: AdminTeamChatGroup[]) {
  const on = groups.filter((g) => g.is_on).length;
  if (groups.length === 0) return 'No current squads or teams yet';
  return `${on} of ${groups.length} on`;
}

/**
 * What an admin is told before turning on a group with members under 18 in
 * it, or null when there are none.
 */
export function turnOnWarning(
  t: Pick<AdminTeamChatGroup, 'under_18_count' | 'coach_count' | 'include_guardians'>,
): string | null {
  if (t.under_18_count === 0) return null;
  const who = t.under_18_count === 1 ? '1 member is' : `${t.under_18_count} members are`;
  const parents = t.include_guardians
    ? 'Their verified parents and guardians will be in it too, reading every post.'
    : 'Their parents and guardians get a copy of every post in their inbox.';
  const coach =
    t.coach_count === 0
      ? ' No coach is in it yet, so under 18s will only read it until one is.'
      : ' Under 18s post only while a coach is in it, and its coaches can hide any post.';
  return `${who} under 18. Athletes will talk to each other here.${coach} ${parents} Write as you would to their parents.`;
}

/**
 * What an admin is told before turning off a group whose members have posts
 * they haven't read, or null when there are none.
 */
export function turnOffWarning(
  t: Pick<AdminTeamChatGroup, 'unread_posts' | 'unread_people'>,
): string | null {
  if (t.unread_posts === 0) return null;
  const posts = t.unread_posts === 1 ? '1 unread post' : `${t.unread_posts} unread posts`;
  const people = t.unread_people === 1 ? '1 person' : `${t.unread_people} people`;
  return `${posts} for ${people}. Turning the group off hides it from everyone, so they won’t be able to read them. Every post is kept, and comes back if you turn the group on again.`;
}
