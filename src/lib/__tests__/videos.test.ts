/**
 * The video tutorials under Help (src/lib/videos.ts; docs/specs/docs-and-pdfs.md,
 * DOC-10): admins always see every one, everyone else always the groups for a
 * role or title they hold, with no club switch (Matt, 7 December 2026).
 */
import type { AppRole } from '@/lib/types';
import {
  VIDEO_AUDIENCES,
  VIDEO_FILES,
  VIDEO_TUTORIALS,
  videoCount,
  videosDetail,
  videosFor,
  videoUrl,
  type VideoTitle,
  type VideoTutorial,
} from '@/lib/videos';

const sample = (file: string, audience: VideoTutorial['audience']): VideoTutorial => ({
  file,
  title: file,
  detail: `About ${file}.`,
  length: '2 minutes',
  audience,
});

/** One video for everyone and two for coaches, as the coaches' videos will be. */
const SAMPLE = [
  sample('injuries', 'everyone'),
  sample('attendance', 'coaches'),
  sample('session-plans', 'coaches'),
];

const files = (roles: AppRole[], admin: boolean) =>
  videosFor(roles, { admin }, SAMPLE).map((group) => [
    group.title,
    group.videos.map((video) => video.file),
  ]);

const EVERYONE: [string, string[]] = ['For everyone', ['injuries']];
const COACHES: [string, string[]] = ['For coaches', ['attendance', 'session-plans']];

describe('videosFor', () => {
  it('always gives an admin every video', () => {
    expect(files(['admin'], true)).toEqual([EVERYONE, COACHES]);
  });

  const MEMBERS: AppRole[][] = [
    ['athlete'],
    ['guardian'],
    ['coach'],
    ['manager'],
    ['physio'],
    ['statistician'],
    ['committee'],
    ['guest'],
    ['volunteer'],
    ['coach', 'guardian'],
  ];

  // No switch for the videos themselves (Matt, 7 December 2026: "We should
  // always show the appropriate video guides").
  it.each(MEMBERS)('always gives a member (%s) the videos for their roles', (...roles) => {
    expect(files(roles, false)).toEqual(
      roles.includes('coach') ? [EVERYONE, COACHES] : [EVERYONE],
    );
  });

  it('holds back the coaches’ videos from managers, committee and parents', () => {
    for (const role of ['manager', 'committee', 'guardian', 'athlete'] as AppRole[]) {
      expect(files([role], false)).not.toContainEqual(COACHES);
    }
  });

  it('leaves out a group with no videos in it', () => {
    expect(files(['coach'], false)).toEqual([EVERYONE, COACHES]);
    expect(
      videosFor(['coach'], { admin: false }, [sample('injuries', 'everyone')]).map(
        (group) => group.title,
      ),
    ).toEqual(['For everyone']);
  });

  it('counts the videos across the groups', () => {
    expect(videoCount(videosFor(['admin'], { admin: true }, SAMPLE))).toBe(3);
    expect(videoCount(videosFor(['athlete'], { admin: false }, SAMPLE))).toBe(1);
  });
});

describe('videosFor, by title as well as role (Matt, 7 December 2026)', () => {
  const WITH_TITLES = [
    sample('injuries', 'everyone'),
    sample('attendance', 'coaches'),
    sample('check-in', 'athletes'),
    sample('being-a-captain', 'captains'),
  ];
  const groupsOf = (roles: AppRole[], titles: VideoTitle[], admin = false) =>
    videosFor(roles, { admin, titles }, WITH_TITLES).map((group) => group.title);

  it('gives athletes their own group, and nobody else', () => {
    expect(groupsOf(['athlete'], [])).toEqual(['For everyone', 'For athletes']);
    for (const role of ['guardian', 'coach', 'manager', 'physio', 'committee', 'guest'] as AppRole[]) {
      expect(groupsOf([role], [])).not.toContain('For athletes');
    }
  });

  it('gives the captains’ group only to a member who holds the captain title', () => {
    expect(groupsOf(['athlete'], ['captain'])).toEqual([
      'For everyone',
      'For athletes',
      'For captains',
    ]);
    expect(groupsOf(['athlete'], [])).not.toContain('For captains');
    expect(groupsOf(['coach'], [])).not.toContain('For captains');
  });

  it('isn’t opened by a different title', () => {
    for (const title of [
      'child_safety_officer',
      'complaints_manager',
      'wwc_registration_officer',
      'head_physio',
    ] as VideoTitle[]) {
      expect(groupsOf(['athlete'], [title])).not.toContain('For captains');
    }
  });

  it('gives admins every group without a title', () => {
    expect(groupsOf(['admin'], [], true)).toEqual([
      'For everyone',
      'For coaches',
      'For athletes',
      'For captains',
    ]);
  });

  it('treats no titles given as none held', () => {
    expect(videosFor(['athlete'], { admin: false }, WITH_TITLES).map((g) => g.title)).toEqual([
      'For everyone',
      'For athletes',
    ]);
  });
});

describe('the published videos', () => {
  it('starts with the injury reporting and clearance video, for everyone', () => {
    expect(VIDEO_TUTORIALS[0]).toMatchObject({
      file: 'injury-process-explainer',
      title: 'Reporting an injury, through to clearance',
      audience: 'everyone',
    });
  });

  it('has five more videos for everyone, the Inbox one not for a guest (Matt, 7 December 2026)', () => {
    const everyone = VIDEO_TUTORIALS.filter((video) => video.audience === 'everyone');
    expect(everyone.map((video) => video.file)).toEqual([
      'injury-process-explainer',
      'everyone-01-your-to-do-list',
      'everyone-02-your-inbox',
      'everyone-03-notifications-and-your-details',
      'everyone-04-raising-a-concern',
      'everyone-05-more-than-one-club-and-deleting-your-account',
      'help-01-help-the-guides-and-these-videos',
      // How injuries work, from the report to clearance (Matt, 29 December 2026).
      'injuries-01-how-injuries-work',
      // One team's five days away (Matt, 29 December 2026).
      'tours-01-running-a-team-tour',
      // How session plans work, from the first draft to the club's record (Matt, 29 December 2026).
      'session-plans-01-how-session-plans-work',
      // How season KPIs work, from the first talk to the result (Matt, 29 December 2026).
      'kpis-01-how-season-kpis-work',
      // One team's week of game goals (Matt, 29 December 2026).
      'game-goals-01-how-game-goals-work',
      // Working With Children Checks, then keeping children safe (Matt, 31 December 2026).
      'safeguarding-01-working-with-children-checks',
      'safeguarding-02-keeping-children-safe',
      // How selections work, in three versions (Matt, 27 and 29 December 2026).
      'selections-01-how-selections-work',
      'selections-02-after-your-trials',
      'selections-03-from-expressions-of-interest',
      // The milestones wall, on real screenshots (Matt, 11 December 2026): not for guests.
      'milestones-01-the-club-milestones-wall',
      // Award nominations, on real screenshots (Matt, 12 December 2026): for those who can nominate.
      'newer-everyone-01-nominating-for-an-award',
    ]);
    const forEveryone = (roles: AppRole[], admin = false) =>
      videosFor(roles, { admin })[0].videos.map((video) => video.title);
    for (const role of ['athlete', 'guardian', 'coach', 'manager', 'physio', 'committee', 'statistician'] as AppRole[]) {
      expect(forEveryone([role])).toContain('Your Inbox');
    }
    // Guests get no messages, so no video on the Inbox; a guest who also
    // holds a role that does, and an admin, still get it.
    expect(forEveryone(['guest'])).not.toContain('Your Inbox');
    expect(forEveryone(['guest'])).toHaveLength(6 + 2);
    expect(forEveryone(['guest', 'statistician'])).toContain('Your Inbox');
    expect(forEveryone(['guest'], true)).toContain('Your Inbox');
    // With Messages off it goes for everyone.
    expect(
      videosFor(['athlete'], { admin: false, features: { injuries: true } })[0].videos.map((video) => video.title),
    ).not.toContain('Your Inbox');
  });

  it('has the 2 staff videos, for every role that needs a check (Matt, 7 December 2026)', () => {
    const staff = VIDEO_TUTORIALS.filter((video) => video.audience === 'staff');
    expect(staff.map((video) => video.file)).toEqual([
      'staff-01-your-working-with-children-check',
      'staff-02-integrity-training-code-of-conduct-and-conflicts',
      'safe-staff-01-keeping-children-safe-as-staff',
    ]);
    const titles = (roles: AppRole[]) => videosFor(roles, { admin: false }).map((group) => group.title);
    for (const role of ['coach', 'manager', 'physio', 'committee', 'statistician'] as AppRole[]) {
      expect(titles([role])).toContain('For staff and volunteers');
    }
    for (const role of ['athlete', 'guardian', 'guest'] as AppRole[]) {
      expect(titles([role])).not.toContain('For staff and volunteers');
    }
    expect(videosFor(['admin'], { admin: true }).map((group) => group.title)).toContain(
      'For staff and volunteers',
    );
  });

  it('gives statisticians and guests a video each, for them only (Matt, 7 December 2026)', () => {
    const count = (roles: AppRole[]) =>
      videosFor(roles, { admin: false }).map((group) => [group.title, group.videos.length]);
    expect(count(['statistician'])).toEqual([
      ['For everyone', 10],
      ['For staff and volunteers', 3],
      ['For statisticians', 2],
    ]);
    expect(count(['guest'])).toEqual([
      ['For everyone', 8],
      ['For guests', 1],
    ]);
    for (const role of ['coach', 'athlete', 'manager', 'guardian', 'physio', 'committee'] as AppRole[]) {
      const titles = count([role]).map(([title]) => title);
      expect(titles).not.toContain('For statisticians');
      expect(titles).not.toContain('For guests');
    }
    expect(VIDEO_TUTORIALS.filter((video) => video.audience === 'statisticians').map((video) => video.file)).toEqual([
      'statistician-01-your-role-as-statistician',
      'vantage-01-recording-a-game-in-vantage',
    ]);
    expect(VIDEO_TUTORIALS.filter((video) => video.audience === 'guests').map((video) => video.file)).toEqual([
      'guest-01-hq-as-a-guest',
    ]);
  });

  it('has the 16 coaches’ videos in order, one job each, for coaches only (Matt, 7 December 2026)', () => {
    const coaches = VIDEO_TUTORIALS.filter((video) => video.file.startsWith('coach-'));
    expect(coaches).toHaveLength(16);
    expect(coaches.map((video) => video.file.slice(0, 9))).toEqual(
      Array.from({ length: 16 }, (_, i) => `coach-${String(i + 1).padStart(2, '0')}-`),
    );
    expect(coaches[0].title).toBe('Your team after selections');
    const groups = videosFor(['coach'], { admin: false });
    expect(groups.map((group) => [group.title, group.videos.length])).toEqual([
      ['For everyone', 19],
      ['For staff and volunteers', 3],
      ['For coaches', 16 + 3 + 3],
    ]);
    expect(videosFor(['manager'], { admin: false }).map((group) => group.title)).toEqual([
      'For everyone',
      'For staff and volunteers',
      'For managers',
    ]);
  });

  it('has the 16 athletes’ videos in order, the captain one for captains only (Matt, 7 December 2026)', () => {
    const athletes = VIDEO_TUTORIALS.filter((video) => video.file.startsWith('athlete-'));
    expect(athletes).toHaveLength(16);
    expect(athletes.map((video) => video.file.slice(0, 11))).toEqual(
      Array.from({ length: 16 }, (_, i) => `athlete-${String(i + 1).padStart(2, '0')}-`),
    );
    expect(athletes.slice(0, 15).every((video) => video.audience === 'athletes')).toBe(true);
    expect(athletes[15]).toMatchObject({ title: 'Being a captain', audience: 'captains' });
    const count = (roles: AppRole[], titles: VideoTitle[] = []) =>
      videosFor(roles, { admin: false, titles }).map((group) => [
        group.title,
        group.videos.length,
      ]);
    expect(count(['athlete'])).toEqual([
      ['For everyone', 18],
      ['For athletes and parents', 1],
      ['For athletes', 16 + 5],
    ]);
    expect(count(['athlete'], ['captain'])).toEqual([
      ['For everyone', 18],
      ['For athletes and parents', 1],
      ['For athletes', 16 + 5],
      ['For captains', 1],
    ]);
    // Parents and coaches don't get the athletes' set.
    expect(count(['guardian']).map(([title]) => title)).not.toContain('For athletes');
    expect(count(['coach']).map(([title]) => title)).toEqual([
      'For everyone',
      'For staff and volunteers',
      'For coaches',
    ]);
  });

  it('has the 10 managers’ videos in order, for managers only (Matt, 7 December 2026)', () => {
    const managers = VIDEO_TUTORIALS.filter((video) => video.file.startsWith('manager-'));
    expect(managers).toHaveLength(10);
    expect(managers.map((video) => video.file.slice(0, 11))).toEqual(
      Array.from({ length: 10 }, (_, i) => `manager-${String(i + 1).padStart(2, '0')}-`),
    );
    expect(managers.every((video) => video.audience === 'managers')).toBe(true);
    expect(managers[0].title).toBe('Your role as manager');
    const count = (roles: AppRole[]) =>
      videosFor(roles, { admin: false }).map((group) => [group.title, group.videos.length]);
    expect(count(['manager'])).toEqual([
      ['For everyone', 17],
      ['For staff and volunteers', 3],
      ['For managers', 10 + 3],
    ]);
    for (const role of ['coach', 'athlete', 'guardian', 'physio', 'committee', 'guest'] as AppRole[]) {
      expect(count([role]).map(([title]) => title)).not.toContain('For managers');
    }
    expect(count(['manager', 'coach']).map(([title]) => title)).toEqual([
      'For everyone',
      'For staff and volunteers',
      'For coaches',
      'For managers',
    ]);
  });

  it('has the 13 parents’ and guardians’ videos in order, for them only (Matt, 7 December 2026)', () => {
    const parents = VIDEO_TUTORIALS.filter((video) => video.file.startsWith('parent-'));
    expect(parents).toHaveLength(13);
    expect(parents.map((video) => video.file.slice(0, 10))).toEqual(
      Array.from({ length: 13 }, (_, i) => `parent-${String(i + 1).padStart(2, '0')}-`),
    );
    expect(parents.every((video) => video.audience === 'guardians')).toBe(true);
    const count = (roles: AppRole[]) =>
      videosFor(roles, { admin: false }).map((group) => [group.title, group.videos.length]);
    expect(count(['guardian'])).toEqual([
      ['For everyone', 18],
      ['For athletes and parents', 1],
      ['For parents and guardians', 15 + 5],
    ]);
    for (const role of ['coach', 'athlete', 'manager', 'physio', 'committee', 'guest'] as AppRole[]) {
      expect(count([role]).map(([title]) => title)).not.toContain('For parents and guardians');
    }
    expect(count(['coach', 'guardian']).map(([title]) => title)).toEqual([
      'For everyone',
      'For athletes and parents',
      'For staff and volunteers',
      'For coaches',
      'For parents and guardians',
    ]);
  });

  it('gives the short injury video to athletes and parents only (Matt, 7 December 2026)', () => {
    const short = VIDEO_TUTORIALS.filter((video) => video.audience === 'athletesAndParents');
    expect(short.map((video) => video.file)).toEqual(['injury-short-athletes-parents']);
    expect(short[0].features).toEqual(['injuries']);
    const titles = (roles: AppRole[]) =>
      videosFor(roles, { admin: false }).map((group) => group.title);
    expect(titles(['athlete'])).toContain('For athletes and parents');
    expect(titles(['guardian'])).toContain('For athletes and parents');
    for (const role of ['coach', 'manager', 'physio', 'committee', 'guest'] as AppRole[]) {
      expect(titles([role])).not.toContain('For athletes and parents');
    }
    // With Injuries off it goes, like the full injury video.
    expect(
      videosFor(['athlete'], { admin: false, features: {} }).map((group) => group.title),
    ).not.toContain('For athletes and parents');
  });

  it('has the 10 physios’ videos in order, for physios only (Matt, 7 December 2026)', () => {
    const physios = VIDEO_TUTORIALS.filter((video) => video.file.startsWith('physio-'));
    expect(physios).toHaveLength(10);
    expect(physios.map((video) => video.file.slice(0, 10))).toEqual(
      Array.from({ length: 10 }, (_, i) => `physio-${String(i + 1).padStart(2, '0')}-`),
    );
    expect(physios.every((video) => video.audience === 'physios')).toBe(true);
    const count = (roles: AppRole[]) =>
      videosFor(roles, { admin: false }).map((group) => [group.title, group.videos.length]);
    expect(count(['physio'])).toEqual([
      ['For everyone', 12],
      ['For staff and volunteers', 3],
      ['For physios', 10],
    ]);
    for (const role of ['coach', 'athlete', 'manager', 'guardian', 'committee', 'guest'] as AppRole[]) {
      expect(count([role]).map(([title]) => title)).not.toContain('For physios');
    }
    // With Injuries off, the five injury videos go, for physios too: their other
    // five, the six for everyone and the three for staff are left.
    expect(
      videoCount(videosFor(['physio'], { admin: false, features: { checkIns: true, messages: true } })),
    ).toBe(5 + 6 + 3 + 2);
  });

  it('has the 3 Head Physio videos in order, for the Head Physio only (Matt, 7 December 2026)', () => {
    const head = VIDEO_TUTORIALS.filter((video) => video.file.startsWith('headphysio-'));
    expect(head).toHaveLength(3);
    expect(head.map((video) => video.file.slice(0, 14))).toEqual(['headphysio-01-', 'headphysio-02-', 'headphysio-03-']);
    expect(head.every((video) => video.audience === 'headPhysios')).toBe(true);
    const groups = (titles: VideoTitle[]) =>
      videosFor(['physio'], { admin: false, titles }).map((group) => [group.title, group.videos.length]);
    // Listed straight after the physios' videos, which the Head Physio gets too.
    expect(groups(['head_physio'])).toEqual([
      ['For everyone', 12],
      ['For staff and volunteers', 3],
      ['For physios', 10],
      ['For the Head Physio', 3],
    ]);
    // A physio who isn't Head Physio, and every other role, never gets them.
    expect(groups([]).map(([title]) => title)).not.toContain('For the Head Physio');
    for (const role of ['coach', 'athlete', 'manager', 'guardian', 'committee', 'guest'] as AppRole[]) {
      expect(videosFor([role], { admin: false }).map((group) => group.title)).not.toContain(
        'For the Head Physio',
      );
    }
    // With Injuries off, the clearance backstop goes.
    expect(
      videoCount(videosFor(['physio'], { admin: false, titles: ['head_physio'], features: {} }).slice(-1)),
    ).toBe(2);
  });

  it('has the 5 WWC Registration Officers’ videos in order, for that post only (Matt, 7 December 2026)', () => {
    const officers = VIDEO_TUTORIALS.filter((video) => video.file.startsWith('wwc-officer-'));
    expect(officers).toHaveLength(5);
    expect(officers.map((video) => video.file.slice(0, 15))).toEqual(
      Array.from({ length: 5 }, (_, i) => `wwc-officer-0${i + 1}-`),
    );
    expect(officers.every((video) => video.audience === 'wwcOfficers')).toBe(true);
    const groups = (roles: AppRole[], titles: VideoTitle[] = []) =>
      videosFor(roles, { admin: false, titles }).map((group) => [group.title, group.videos.length]);
    // A post, not a role: a committee member who holds it gets both sets.
    expect(groups(['committee'], ['wwc_registration_officer'])).toEqual([
      ['For everyone', 16],
      ['For staff and volunteers', 3],
      ['For WWC Registration Officers', 5],
      ['For the committee', 12 + 4],
    ]);
    // The other posts, the Head Physio and every role on its own don't.
    for (const title of ['child_safety_officer', 'complaints_manager', 'captain', 'head_physio'] as VideoTitle[]) {
      expect(groups(['committee'], [title]).map(([t]) => t)).not.toContain('For WWC Registration Officers');
    }
    for (const role of ['coach', 'athlete', 'manager', 'guardian', 'physio', 'committee', 'guest'] as AppRole[]) {
      expect(groups([role]).map(([t]) => t)).not.toContain('For WWC Registration Officers');
    }
  });

  it('has the 10 Child Safety Officers’ videos in order, for that title only (Matt, 7 December 2026)', () => {
    const officers = VIDEO_TUTORIALS.filter((video) => video.file.startsWith('cso-'));
    expect(officers).toHaveLength(10);
    expect(officers.map((video) => video.file.slice(0, 7))).toEqual(
      Array.from({ length: 10 }, (_, i) => `cso-${String(i + 1).padStart(2, '0')}-`),
    );
    expect(officers.every((video) => video.audience === 'childSafetyOfficers')).toBe(true);
    const count = (roles: AppRole[], titles: VideoTitle[] = []) =>
      videosFor(roles, { admin: false, titles }).map((group) => [group.title, group.videos.length]);
    // A post, not a role: a manager who is the Child Safety Officer gets both sets.
    expect(count(['manager'], ['child_safety_officer'])).toEqual([
      ['For everyone', 17],
      ['For staff and volunteers', 3],
      ['For managers', 10 + 3],
      ['For Child Safety Officers', 10],
    ]);
    // The other safeguarding posts and every role on its own don't.
    for (const title of ['complaints_manager', 'wwc_registration_officer', 'captain', 'head_physio'] as VideoTitle[]) {
      expect(count(['committee'], [title]).map(([t]) => t)).not.toContain('For Child Safety Officers');
    }
    for (const role of ['coach', 'athlete', 'manager', 'guardian', 'physio', 'committee', 'guest'] as AppRole[]) {
      expect(count([role]).map(([t]) => t)).not.toContain('For Child Safety Officers');
    }
    // Admins see them, as every set.
    expect(
      videosFor(['admin'], { admin: true }).map((group) => group.title),
    ).toContain('For Child Safety Officers');
    // Wellbeing flags and training load go with Daily check-ins; message access
    // with Messages; blocks with Chat groups.
    expect(
      videoCount(
        videosFor(['guest'], {
          admin: false,
          titles: ['child_safety_officer'],
          features: { injuries: true },
        }),
      ),
    ).toBe(6 + 8 + 1); // their six, eight for everyone (no Inbox for a guest) and the guests' one
  });

  it('has the 7 Complaints Managers’ videos in order, for that title only (Matt, 7 December 2026)', () => {
    const managers = VIDEO_TUTORIALS.filter((video) => video.file.startsWith('complaints-'));
    expect(managers).toHaveLength(7);
    expect(managers.map((video) => video.file.slice(0, 14))).toEqual(
      Array.from({ length: 7 }, (_, i) => `complaints-${String(i + 1).padStart(2, '0')}-`),
    );
    expect(managers.every((video) => video.audience === 'complaintsManagers')).toBe(true);
    const groups = (roles: AppRole[], titles: VideoTitle[] = []) =>
      videosFor(roles, { admin: false, titles }).map((group) => group.title);
    expect(groups(['coach'], ['complaints_manager'])).toEqual([
      'For everyone',
      'For staff and volunteers',
      'For coaches',
      'For Complaints Managers',
    ]);
    for (const title of ['child_safety_officer', 'wwc_registration_officer', 'captain', 'head_physio'] as VideoTitle[]) {
      expect(groups(['coach'], [title])).not.toContain('For Complaints Managers');
    }
    // Message access needs Messages, and blocks need Chat groups too.
    expect(
      videoCount(videosFor(['guest'], { admin: false, titles: ['complaints_manager'], features: {} })),
    ).toBe(5 + 7 + 1); // their five, seven for everyone and the guests' one
  });

  it('has the 10 committee videos in order, for the committee only (Matt, 7 December 2026)', () => {
    const committee = VIDEO_TUTORIALS.filter((video) => video.file.startsWith('committee-'));
    expect(committee).toHaveLength(10);
    expect(committee.map((video) => video.file.slice(0, 13))).toEqual(
      Array.from({ length: 10 }, (_, i) => `committee-${String(i + 1).padStart(2, '0')}-`),
    );
    expect(committee.every((video) => video.audience === 'committee')).toBe(true);
    const groups = (roles: AppRole[]) =>
      videosFor(roles, { admin: false }).map((group) => group.title);
    expect(groups(['committee'])).toEqual([
      'For everyone',
      'For staff and volunteers',
      'For the committee',
    ]);
    for (const role of ['coach', 'athlete', 'manager', 'guardian', 'physio', 'guest'] as AppRole[]) {
      expect(groups([role])).not.toContain('For the committee');
    }
    // With every feature off, the role video, Reports and registers and the two
    // board videos stay, with seven of the videos for everyone and the three for staff.
    expect(videoCount(videosFor(['committee'], { admin: false, features: {} }))).toBe(4 + 7 + 3);
  });

  it('has the 19 admins’ videos in order, for admins only (Matt, 7 December 2026)', () => {
    const admins = VIDEO_TUTORIALS.filter((video) => video.file.startsWith('admin-'));
    expect(admins).toHaveLength(19);
    expect(admins.map((video) => video.file.slice(0, 9))).toEqual(
      Array.from({ length: 19 }, (_, i) => `admin-${String(i + 1).padStart(2, '0')}-`),
    );
    expect(admins.every((video) => video.audience === 'admins')).toBe(true);
    expect(videosFor(['admin'], { admin: true }).map((group) => group.title)).toContain('For admins');
    // Nobody else, whatever they hold.
    for (const role of ['coach', 'athlete', 'manager', 'guardian', 'physio', 'committee', 'guest'] as AppRole[]) {
      const titles = videosFor([role], {
        admin: false,
        titles: ['child_safety_officer', 'complaints_manager', 'wwc_registration_officer', 'captain', 'head_physio'],
      }).map((group) => group.title);
      expect(titles).not.toContain('For admins');
    }
  });

  it('has the newer features’ videos for each role, each only while its feature is on (Matt, 11 December 2026)', () => {
    const series = (prefix: string) => VIDEO_TUTORIALS.filter((video) => video.file.startsWith(prefix));
    const shape = (prefix: string) => series(prefix).map((video) => [video.audience, (video.features ?? []).join()]);
    expect(shape('more-athletes-')).toEqual([
      ['athletes', 'gameDayCard'], ['athletes', 'fitnessTests'], ['athletes', 'communityHours'], ['athletes', 'communityHours'],
    ]);
    expect(shape('more-parents-')).toEqual([
      ['guardians', 'gameDayCard'], ['guardians', 'milestones'], ['guardians', 'fitnessTests'], ['guardians', 'communityHours'],
    ]);
    expect(shape('more-coaches-')).toEqual([['coaches', 'gameDayCard'], ['coaches', 'fitnessTests'], ['coaches', 'communityHours']]);
    expect(shape('more-managers-')).toEqual([['managers', 'gameDayCard'], ['managers', 'communityHours']]);
    expect(shape('more-committee-')).toEqual([
      ['committee', 'communityHours'], ['committee', 'communityHours'], ['committee', 'communityHours'],
    ]);
    expect(shape('more-admins-')).toEqual([
      ['admins', ''], ['admins', 'milestones'], ['admins', 'fitnessTests'], ['admins', 'communityHours'],
      // The reminder and club records (Matt, 12 December 2026): records need Tests and records too.
      ['admins', 'communityHours'], ['admins', 'fitnessTests,clubRecords'],
    ]);
    // All four off: an athlete has none of them, and an admin keeps only the one on turning them on.
    const files = (roles: AppRole[], admin: boolean, features: Record<string, boolean>) =>
      videosFor(roles, { admin, features }).flatMap((group) => group.videos).map((video) => video.file);
    const allOn = Object.fromEntries(VIDEO_TUTORIALS.flatMap((video) => video.features ?? []).map((key) => [key, true]));
    const off = { ...allOn, milestones: false, fitnessTests: false, gameDayCard: false, communityHours: false };
    expect(files(['athlete'], false, off).filter((f) => /^(more|milestones)-/.test(f))).toEqual([]);
    expect(files(['admin'], true, off).filter((f) => /^(more|milestones)-/.test(f))).toEqual([
      'more-admins-01-turning-on-the-new-features',
    ]);
    // Only community hours on: the athlete gets its two, and the wall stays hidden.
    const athlete = files(['athlete'], false, { ...off, communityHours: true });
    expect(athlete).toContain('more-athletes-03-logging-community-hours');
    expect(athlete).not.toContain('milestones-01-the-club-milestones-wall');
    // Club records off: the admins' club records video hides, the season report stays (CH-19, FIT-10).
    const admin = files(['admin'], true, { ...allOn, clubRecords: false });
    expect(admin).not.toContain('more-admins-06-club-records');
    expect(admin).toContain('more-committee-03-the-community-hours-season-report');
    expect(files(['admin'], true, allOn)).toContain('more-admins-06-club-records');
    // The season report is the committee's, not a coach's or an athlete's.
    expect(files(['committee'], false, allOn)).toContain('more-committee-03-the-community-hours-season-report');
    for (const role of ['coach', 'athlete', 'guardian'] as AppRole[]) {
      expect(files([role], false, allOn)).not.toContain('more-committee-03-the-community-hours-season-report');
    }
    // The wall isn't for guests, temporary helpers or Studio only (MILE-5).
    for (const role of ['guest', 'volunteer', 'studio'] as AppRole[]) {
      expect(files([role], false, allOn)).not.toContain('milestones-01-the-club-milestones-wall');
    }
    for (const role of ['athlete', 'guardian', 'coach', 'manager', 'physio', 'committee', 'statistician'] as AppRole[]) {
      expect(files([role], false, allOn)).toContain('milestones-01-the-club-milestones-wall');
    }
  });

  it('gives the injuries process guide to everyone with a part in an injury, while Injuries is on (Matt, 29 December 2026)', () => {
    const file = 'injuries-01-how-injuries-work';
    const shown = (role: AppRole, on: boolean) =>
      videosFor([role], { admin: role === 'admin', features: { injuries: on } })
        .flatMap((group) => group.videos)
        .some((video) => video.file === file);
    for (const role of ['athlete', 'guardian', 'coach', 'manager', 'physio', 'committee', 'admin'] as AppRole[]) {
      expect(shown(role, true)).toBe(true);
      expect(shown(role, false)).toBe(false);
    }
    for (const role of ['statistician', 'guest', 'volunteer', 'studio'] as AppRole[]) {
      expect(shown(role, true)).toBe(false);
    }
  });

  it('gives the tours process guide to everyone who can be part of a tour, while Tours is on (Matt, 29 December 2026)', () => {
    const file = 'tours-01-running-a-team-tour';
    const shown = (role: AppRole, on: boolean) =>
      videosFor([role], { admin: role === 'admin', features: { tours: on } })
        .flatMap((group) => group.videos)
        .some((video) => video.file === file);
    for (const role of ['athlete', 'guardian', 'coach', 'manager', 'physio', 'admin'] as AppRole[]) {
      expect(shown(role, true)).toBe(true);
      expect(shown(role, false)).toBe(false);
    }
    for (const role of ['committee', 'statistician', 'guest', 'volunteer', 'studio'] as AppRole[]) {
      expect(shown(role, true)).toBe(false);
    }
  });

  it('gives the session plans process guide to those who write or read plans, while Session plans is on (Matt, 29 December 2026)', () => {
    const file = 'session-plans-01-how-session-plans-work';
    const shown = (role: AppRole, on: boolean) =>
      videosFor([role], { admin: role === 'admin', features: { sessionPlans: on } })
        .flatMap((group) => group.videos)
        .some((video) => video.file === file);
    for (const role of ['athlete', 'guardian', 'coach', 'admin'] as AppRole[]) {
      expect(shown(role, true)).toBe(true);
      expect(shown(role, false)).toBe(false);
    }
    // A plan is never shared with these roles.
    for (const role of ['manager', 'physio', 'committee', 'statistician', 'guest', 'volunteer', 'studio'] as AppRole[]) {
      expect(shown(role, true)).toBe(false);
    }
  });

  it('gives the season KPIs process guide to everyone with a part in them, while Season KPIs is on (Matt, 29 December 2026)', () => {
    const file = 'kpis-01-how-season-kpis-work';
    const shown = (role: AppRole, on: boolean) =>
      videosFor([role], { admin: role === 'admin', features: { kpis: on } })
        .flatMap((group) => group.videos)
        .some((video) => video.file === file);
    for (const role of ['athlete', 'guardian', 'coach', 'manager', 'committee', 'admin'] as AppRole[]) {
      expect(shown(role, true)).toBe(true);
      expect(shown(role, false)).toBe(false);
    }
    // Nobody sets KPIs for these roles, and they set none.
    for (const role of ['physio', 'statistician', 'guest', 'volunteer', 'studio'] as AppRole[]) {
      expect(shown(role, true)).toBe(false);
    }
  });

  it('gives the game goals process guide to those who set or read goals, while Game goals is on (Matt, 29 December 2026)', () => {
    const file = 'game-goals-01-how-game-goals-work';
    const shown = (role: AppRole, on: boolean) =>
      videosFor([role], { admin: role === 'admin', features: { goals: on } })
        .flatMap((group) => group.videos)
        .some((video) => video.file === file);
    for (const role of ['athlete', 'guardian', 'coach', 'admin'] as AppRole[]) {
      expect(shown(role, true)).toBe(true);
      expect(shown(role, false)).toBe(false);
    }
    // These roles don't see game goals (GOAL-3).
    for (const role of ['manager', 'physio', 'committee', 'statistician', 'guest', 'volunteer', 'studio'] as AppRole[]) {
      expect(shown(role, true)).toBe(false);
    }
  });

  it('gives the child safety process guides to every member, the checks one not to athletes, whatever is on (Matt, 31 December 2026)', () => {
    const shown = (role: AppRole, features = {}) =>
      videosFor([role], { admin: role === 'admin', features })
        .flatMap((group) => group.videos)
        .map((video) => video.file)
        .filter((file) => file.startsWith('safeguarding-'));
    const both = ['safeguarding-01-working-with-children-checks', 'safeguarding-02-keeping-children-safe'];
    // Parents and guests too: they can volunteer, or hold a safeguarding post (SG-1, SG-2).
    for (const role of ['guardian', 'coach', 'manager', 'physio', 'committee', 'statistician', 'guest', 'admin'] as AppRole[]) {
      expect(shown(role)).toEqual(both);
    }
    expect(shown('athlete')).toEqual(both.slice(1));
    for (const role of ['volunteer', 'studio'] as AppRole[]) expect(shown(role)).toEqual([]);
  });

  it('gives the selections process guides to everyone with a part in selections, while Selections is on (Matt, 27 December 2026)', () => {
    const guides = [
      'selections-01-how-selections-work',
      'selections-02-after-your-trials',
      'selections-03-from-expressions-of-interest',
    ];
    const shown = (role: AppRole, on: boolean) =>
      videosFor([role], { admin: role === 'admin', features: { selectionAssessments: on } })
        .flatMap((group) => group.videos)
        .map((video) => video.file)
        .filter((file) => /^selections-\d/.test(file));
    for (const role of ['athlete', 'guardian', 'coach', 'manager', 'committee', 'admin'] as AppRole[]) {
      expect(shown(role, true)).toEqual(guides);
      expect(shown(role, false)).toEqual([]);
    }
    for (const role of ['physio', 'statistician', 'guest', 'volunteer', 'studio'] as AppRole[]) {
      expect(shown(role, true)).toEqual([]);
    }
  });

  it('gives the selector mode video to admins only, while Selections is on (Matt, 29 December 2026)', () => {
    const file = 'selections-admins-01-setting-up-a-tablet-for-a-guest-selector';
    const shown = (role: AppRole, on: boolean) =>
      videosFor([role], { admin: role === 'admin', features: { selectionAssessments: on } })
        .flatMap((group) => group.videos)
        .some((video) => video.file === file);
    expect(shown('admin', true)).toBe(true);
    expect(shown('admin', false)).toBe(false);
    for (const role of ['athlete', 'guardian', 'coach', 'manager', 'physio', 'committee', 'statistician', 'guest', 'volunteer', 'studio'] as AppRole[]) {
      expect(shown(role, true)).toBe(false);
    }
  });

  it('offers a video only while the club has its features on, admins included (Matt, 7 December 2026)', () => {
    const titles = (features: Record<string, boolean>, admin = false) =>
      videosFor(['coach'], { admin, features })
        .flatMap((group) => group.videos)
        .map((video) => video.title);
    const allOn = Object.fromEntries(
      VIDEO_TUTORIALS.flatMap((video) => video.features ?? []).map((key) => [key, true]),
    );
    // The last 3 + 1 + 1 + 1 + 1 are the selections process guides, and the injuries, tours, session plans
    // and game goals ones. One more is the season KPIs one, which goes with the feature.
    expect(titles(allOn)).toHaveLength(16 + 3 + 3 + 9 + 3 + 3 + 1 + 1 + 1 + 1 + 1 + 2);
    const noKpis = titles({ ...allOn, kpis: false });
    expect(noKpis).not.toContain('Season KPIs');
    expect(noKpis).toHaveLength(15 + 3 + 3 + 9 + 3 + 3 + 1 + 1 + 1 + 1 + 2);
    expect(titles({ ...allOn, kpis: false }, true)).not.toContain('Season KPIs');
    // Needs both: chat groups is off, messages on.
    expect(titles({ ...allOn, chatGroups: false })).not.toContain('Chat groups');
    expect(titles({ ...allOn, chatGroups: false })).toContain('Messages');
    // A video about no feature always shows.
    expect(titles({})).toEqual([
      'Your to-do list',
      'Notifications and your details',
      'Raising a concern',
      'More than one club, and deleting your account',
      'Help, the guides and these videos',
      'Working With Children Checks',
      'Keeping children safe',
      'Your Working With Children Check',
      'Integrity training, the code of conduct and conflicts',
      'Keeping children safe as staff',
      'Your team after selections',
      'Choosing captains',
      'Match awards and live stats',
      'Medical and emergency details',
    ]);
  });

  it('fills each gap the role guides had: getting help, child safety for each audience, Vantage and two more for admins (Matt, 7 December 2026)', () => {
    const byFile = (prefix: string) =>
      VIDEO_TUTORIALS.filter((video) => video.file.startsWith(prefix)).map((video) => [
        video.file.slice(0, prefix.length + 3),
        video.audience,
        video.features ?? [],
      ]);
    // Installing HQ and your version was removed (Matt, 7 December 2026: not needed).
    expect(byFile('help-')).toEqual([['help-01-', 'everyone', []]]);
    expect(byFile('safe-parents-')).toEqual([
      ['safe-parents-01-', 'guardians', []],
      ['safe-parents-02-', 'guardians', ['injuries']],
    ]);
    expect(byFile('safe-athletes-')).toEqual([['safe-athletes-01-', 'athletes', []]]);
    expect(byFile('safe-staff-')).toEqual([['safe-staff-01-', 'staff', []]]);
    expect(byFile('board-')).toEqual([
      ['board-01-', 'committee', []],
      ['board-02-', 'committee', []],
    ]);
    expect(byFile('vantage-')).toEqual([['vantage-01-', 'statisticians', []]]);
    expect(byFile('admins-more-')).toEqual([
      ['admins-more-01-', 'admins', ['sessionPlans']],
      ['admins-more-02-', 'admins', ['injuries']],
    ]);
    const titles = (roles: AppRole[]) =>
      videosFor(roles, { admin: false }).flatMap((group) => group.videos).map((video) => video.title);
    // Each audience gets its own child safety video, and nobody else's.
    expect(titles(['guardian'])).toContain('How HQ keeps your child safe');
    expect(titles(['athlete'])).toContain('How HQ keeps you safe');
    expect(titles(['athlete'])).not.toContain('How HQ keeps your child safe');
    for (const role of ['coach', 'manager', 'physio', 'committee', 'statistician'] as AppRole[]) {
      expect(titles([role])).toContain('Keeping children safe as staff');
    }
    expect(titles(['guardian'])).not.toContain('Keeping children safe as staff');
    expect(titles(['committee'])).toContain('Child safety for the committee');
    expect(titles(['coach'])).not.toContain('Child safety for the committee');
    expect(titles(['statistician'])).toContain('Recording a game in Vantage');
    expect(titles(['coach'])).not.toContain('Recording a game in Vantage');
    for (const role of ['athlete', 'guardian', 'coach', 'guest'] as AppRole[]) {
      expect(titles([role])).toContain('Help, the guides and these videos');
      expect(titles([role])).not.toContain('Installing HQ and your version');
      expect(titles([role])).not.toContain('The injury report');
    }
  });

  it('only ever links to the published videos, over https', () => {
    for (const video of VIDEO_TUTORIALS) {
      expect(videoUrl(video)).toBe(
        `https://zapheus-runplaywin.github.io/FirstPassHQ/videos/${video.file}.mp4`,
      );
    }
  });

  it('names every video once, in a form the address can carry', () => {
    expect(new Set(VIDEO_FILES).size).toBe(VIDEO_FILES.length);
    for (const file of VIDEO_FILES) expect(file).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('gives every video an audience the list knows, a title, a line and a length', () => {
    for (const video of VIDEO_TUTORIALS) {
      expect(Object.keys(VIDEO_AUDIENCES)).toContain(video.audience);
      expect(video.title).not.toBe('');
      expect(video.detail).toMatch(/\.$/);
      expect(video.length).toMatch(/minute/);
    }
  });
});

describe('videosDetail', () => {
  it('says how many there are', () => {
    expect(videosDetail(1)).toBe(
      'A short video that walks through how something is done, step by step.',
    );
    expect(videosDetail(17)).toBe(
      '17 short videos that walk through how things are done, step by step.',
    );
  });
});
