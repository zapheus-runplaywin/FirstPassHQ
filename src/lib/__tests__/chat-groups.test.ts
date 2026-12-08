import {
  CLUB_POSTS,
  CLUB_ROLES,
  clubRolesOf,
  COACH_TITLES,
  DELETE_GROUP_WARNING,
  groupRuleSummary,
  lastPostLine,
  mergePosts,
  peopleCount,
  splitGroupRoles,
  squadRolesHint,
  postingNote,
  readOnlyNote,
  hiddenLine,
  SWIPE_ACTION_WIDTH,
  swipeStaysOpen,
  TEAM_ROLES,
  under18Note,
  useChatGroupsOn,
  type ChatPost,
  type AdminTeamChatGroup,
  GUARDIAN_READ_ONLY_NOTE,
  teamGroupLine,
  teamGroupsOnLine,
  turnOffWarning,
  turnOnWarning,
  wholeGroupName,
} from '@/lib/chat-groups';
import { useFeature } from '@/lib/club';
import { hiddenNote } from '@/lib/inbox';

jest.mock('@/lib/club', () => ({ useFeature: jest.fn() }));

describe('readOnlyNote', () => {
  it('explains each reason a member can’t post', () => {
    expect(readOnlyNote('under_18')).toMatch(
      /Members under 18 post only in their own squad’s or team’s groups/,
    );
    expect(readOnlyNote('under_18')).toMatch(/parents or guardians see everything posted here/);
    expect(readOnlyNote('left')).toMatch(/no longer in this group/);
    expect(readOnlyNote('closed')).toMatch(/closed this group/);
    expect(readOnlyNote('no_coach')).toMatch(/posts start once a coach or admin is in it/);
    expect(readOnlyNote(null)).toBeNull();
  });
});

describe('a group’s row', () => {
  it('describes the latest post', () => {
    expect(lastPostLine({ last_post: null, last_sender: null })).toBe('No posts yet');
    expect(lastPostLine({ last_post: 'Hi', last_sender: null })).toBe('Club: Hi');
    expect(lastPostLine({ last_post: 'Hi', last_sender: 'Casey' })).toBe('Casey: Hi');
  });
});

describe('notes', () => {
  it('counts people', () => {
    expect(peopleCount(1)).toBe('1 person');
    expect(peopleCount(0)).toBe('0 people');
    expect(peopleCount(4)).toBe('4 people');
  });

  it('tells adults when parents are copied', () => {
    expect(postingNote(true)).toMatch(/parents or guardians see every post/);
    expect(postingNote(false)).not.toMatch(/parents/);
  });

  it('names who removed a post, in the group and on the message', () => {
    expect(hiddenLine('Casey Coach')).toBe(
      'Hidden by Casey Coach. Only its author, the group’s coaches and the author’s parents see it.',
    );
    expect(hiddenLine(null)).toMatch(/^Hidden by a coach\./);
    expect(hiddenNote({ removed_at: '2026-11-24T00:00:00Z', removed_by_name: 'Casey' })).toBe(
      'Hidden from the group by Casey. Only its author, the group’s coaches and the author’s parents see it.',
    );
    expect(hiddenNote({ removed_at: '2026-11-24T00:00:00Z', removed_by_name: null })).toMatch(
      /^Hidden from the group by a coach\./,
    );
    expect(hiddenNote({ removed_at: null, removed_by_name: null })).toBeNull();
  });

  it('tells an admin about the under-18s a group takes in', () => {
    expect(under18Note(0)).toBeNull();
    expect(under18Note(1)).toMatch(/^1 member is under 18\. .*not post in an admin’s group/);
    expect(under18Note(3)).toMatch(/^3 members are under 18/);
    expect(under18Note(2)).toMatch(/Nobody can post until a coach or admin is in the group\. Check that a child needs to be in it\.$/);
  });
});

describe('who an admin’s group takes in', () => {
  it('offers club roles and squad and team roles, without guests, helpers or Studio', () => {
    // Matt, 8 December 2026: squad or team roles are filtered by the squads
    // and teams chosen; admin, committee and the titled roles are club-wide.
    expect(CLUB_ROLES).toEqual(['admin', 'committee', 'statistician']);
    expect(TEAM_ROLES).toEqual(['coach', 'manager', 'physio', 'athlete', 'guardian']);
    for (const r of ['guest', 'volunteer', 'studio'] as const) {
      expect([...CLUB_ROLES, ...TEAM_ROLES]).not.toContain(r);
    }
  });

  it('offers the safeguarding posts and Head Physio', () => {
    expect(CLUB_POSTS.map((p) => p.label)).toEqual([
      'Child Safety Officer',
      'Complaints Manager',
      'WWC Registration Officer',
      'Head Physio',
    ]);
  });

  it('reads every role a group was saved with as one choice', () => {
    // No squads: roles were the club roles.
    expect(clubRolesOf(['committee'])).toEqual(['committee']);
    expect(clubRolesOf(['committee'], ['admin', 'committee'])).toEqual(['committee', 'admin']);
    // With squads, roles chosen under the old "Only these roles in them"
    // show among the rest (Matt, 8 December 2026); they still mean those in
    // the squads and teams.
    expect(clubRolesOf(['coach'], ['admin'])).toEqual(['coach', 'admin']);
    expect(clubRolesOf(['coach'])).toEqual(['coach']);
  });

  it('narrows squads and teams by squad roles, and keeps other roles club-wide', () => {
    expect(splitGroupRoles(['admin', 'coach', 'manager'], true)).toEqual({
      inTeams: ['coach', 'manager'],
      clubWide: ['admin'],
    });
    expect(splitGroupRoles(['admin', 'coach', 'manager'], false)).toEqual({
      inTeams: [],
      clubWide: ['admin', 'coach', 'manager'],
    });
    expect(splitGroupRoles(['guardian', 'committee', 'statistician'], true)).toEqual({
      inTeams: ['guardian'],
      clubWide: ['committee', 'statistician'],
    });
    // Matt's group: Admins, Coaches and Managers, with OpenA.
    expect(groupRuleSummary([], ['OpenA'], 0, { clubRoles: ['admin', 'coach', 'manager'] })).toBe(
      'Coaches and managers in OpenA and all admins',
    );
    expect(groupRuleSummary([], ['OpenA'], 0, { clubRoles: ['admin'] })).toBe(
      'Everyone in OpenA and all admins',
    );
    expect(groupRuleSummary(['athlete'], ['OpenA'], 0, { clubRoles: ['coach'] })).toBe(
      'Coaches and athletes in OpenA',
    );
    expect(groupRuleSummary([], ['OpenA'], 0, { clubRoles: ['guardian'] })).toBe(
      'Guardians in OpenA',
    );
    // Head or assistant coaches only (Matt, 8 December 2026).
    expect(
      groupRuleSummary([], [], 0, { clubRoles: ['admin', 'coach'], coachTitles: ['head_coach'] }),
    ).toBe('All admins and head coaches');
    expect(
      groupRuleSummary([], ['OpenA'], 0, {
        clubRoles: ['coach', 'manager'],
        coachTitles: ['assistant_coach'],
      }),
    ).toBe('Assistant coaches and managers in OpenA');
    expect(
      groupRuleSummary([], ['OpenA'], 0, {
        clubRoles: ['coach'],
        coachTitles: ['head_coach', 'assistant_coach'],
      }),
    ).toBe('Coaches in OpenA');
    expect(COACH_TITLES.map((t) => t.value)).toEqual(['head_coach', 'assistant_coach']);
    expect(DELETE_GROUP_WARNING).toMatch(/^There’s no undo\./);
    expect(DELETE_GROUP_WARNING).toMatch(/posts are kept in the club’s records/);
    expect(squadRolesHint(0)).toMatch(/across the club/);
    expect(squadRolesHint(1)).toMatch(/^Only those in this squad or team/);
    expect(squadRolesHint(2)).toMatch(/^Only those in these squads and teams/);
  });

  it('describes the choice in words', () => {
    expect(groupRuleSummary([], [], 0)).toBe('Nobody chosen yet');
    expect(groupRuleSummary(['coach'], [], 0)).toBe('All coaches');
    expect(groupRuleSummary(['coach', 'manager'], [], 0)).toBe('All coaches and managers');
    expect(groupRuleSummary(['committee'], [], 0)).toBe('The committee');
    expect(groupRuleSummary([], ['Open A', '20 & Under'], 0)).toBe(
      'Everyone in Open A and 20 & Under',
    );
    expect(groupRuleSummary(['coach', 'manager'], ['Open A'], 2)).toBe(
      'Coaches and managers in Open A, plus 2 people',
    );
    expect(groupRuleSummary([], [], 1)).toBe('1 person');
  });

  it('adds club roles and posts to squads and teams', () => {
    expect(groupRuleSummary(['coach'], ['Open Squad'], 1, { clubRoles: ['admin'] })).toBe(
      'Coaches in Open Squad and all admins, plus 1 person',
    );
    expect(
      groupRuleSummary([], [], 0, {
        clubRoles: ['admin', 'committee'],
        posts: ['complaints_manager', 'child_safety_officer'],
      }),
    ).toBe('All admins and committee, the Child Safety Officer and the Complaints Manager');
    expect(groupRuleSummary([], [], 0, { posts: ['head_physio'] })).toBe('The Head Physio');
    expect(groupRuleSummary([], [], 0, { clubRoles: ['committee'] })).toBe('The committee');
    expect(groupRuleSummary(['committee'], [], 0, { clubRoles: ['admin'] })).toBe(
      'All committee and admins',
    );
  });
});

describe('useChatGroupsOn', () => {
  it('needs Messages and Chat groups both on', () => {
    const feature = useFeature as jest.Mock;
    feature.mockImplementation(() => true);
    expect(useChatGroupsOn()).toBe(true);
    feature.mockImplementation((key: string) => key !== 'chatGroups');
    expect(useChatGroupsOn()).toBe(false);
    feature.mockImplementation((key: string) => key !== 'messages');
    expect(useChatGroupsOn()).toBe(false);
  });
});

describe('mergePosts', () => {
  const post = (id: string, minute: number, body = id): ChatPost => ({
    id,
    sender_id: 's',
    sender_name: 'Sam',
    body,
    created_at: new Date(Date.UTC(2026, 10, 24, 9, minute)).toISOString(),
    mine: false,
    body_removed: false,
    removed_by_name: null,
    read_count: null,
    recipient_count: null,
  });

  it('puts the newest first, each post once', () => {
    const merged = mergePosts([post('b', 2), post('a', 1)], [post('c', 3), post('b', 2)]);
    expect(merged.map((p) => p.id)).toEqual(['c', 'b', 'a']);
  });

  it('adds an older page below what is shown', () => {
    const merged = mergePosts([post('c', 3), post('b', 2)], [post('a', 1)]);
    expect(merged.map((p) => p.id)).toEqual(['c', 'b', 'a']);
  });

  it('takes the newer copy of a post, so a removal shows', () => {
    const merged = mergePosts([post('a', 1, 'Hello')], [post('a', 1, 'Removed by Cam')]);
    expect(merged).toHaveLength(1);
    expect(merged[0].body).toBe('Removed by Cam');
  });

  it('orders posts sent in the same minute by id', () => {
    expect(mergePosts([], [post('a', 1), post('b', 1)]).map((p) => p.id)).toEqual(['b', 'a']);
  });
});

describe('swipeStaysOpen', () => {
  it('stays open past half the action, or on a flick left', () => {
    expect(swipeStaysOpen(-SWIPE_ACTION_WIDTH / 2 - 1, 0)).toBe(true);
    expect(swipeStaysOpen(-SWIPE_ACTION_WIDTH / 2, 0)).toBe(false);
    expect(swipeStaysOpen(-10, -0.6)).toBe(true);
    expect(swipeStaysOpen(-10, -0.5)).toBe(false);
    expect(swipeStaysOpen(0, 0)).toBe(false);
  });
});

describe('whole squad and team groups', () => {
  const base: AdminTeamChatGroup = {
    team_id: 't',
    team_name: 'Open A',
    team_kind: 'team',
    squad_id: null,
    group_id: null,
    is_on: false,
    include_guardians: true,
    turned_on_at: null,
    turned_on_by_name: null,
    member_count: 1,
    under_18_count: 0,
    guardian_count: 0,
    coach_count: 1,
    post_count: 0,
    unread_posts: 0,
    unread_people: 0,
  };

  it('names the group as members see it', () => {
    expect(wholeGroupName(base)).toBe('Open A whole team');
    expect(wholeGroupName({ team_name: '20 & Under', team_kind: 'squad' })).toBe('20 & Under whole squad');
  });

  it('says who would be in it, and posts only once there are some', () => {
    expect(teamGroupLine(base)).toBe('1 person');
    expect(teamGroupLine({ ...base, member_count: 8, under_18_count: 1, guardian_count: 1, post_count: 1 })).toBe(
      '8 people, 1 under 18, 1 parent · 1 post',
    );
  });

  it('counts how many are on', () => {
    expect(teamGroupsOnLine([])).toBe('No current squads or teams yet');
    expect(teamGroupsOnLine([base, { ...base, is_on: true }])).toBe('1 of 2 on');
  });

  it('warns about under 18s only when there are some', () => {
    expect(turnOnWarning(base)).toBeNull();
    const left = turnOnWarning({ ...base, under_18_count: 2, include_guardians: false });
    expect(left).toContain('2 members are under 18.');
    expect(left).toContain('Under 18s post only while a coach is in it, and its coaches can hide any post.');
    expect(left).toContain('Their parents and guardians get a copy of every post in their inbox.');
  });

  it('warns about unread posts only when there are some', () => {
    expect(turnOffWarning(base)).toBeNull();
    expect(turnOffWarning({ unread_posts: 1, unread_people: 1 })).toMatch(/^1 unread post for 1 person\./);
  });

  it('tells a parent who reads only why', () => {
    expect(readOnlyNote('guardian')).toBe(GUARDIAN_READ_ONLY_NOTE);
  });
});
