/**
 * The video tutorials under Help (src/lib/videos.ts; docs/specs/docs-and-pdfs.md,
 * DOC-10): admins always see every one, everyone else only once an admin turns
 * on Video tutorials, and then only the groups for a role or title they hold.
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

const files = (roles: AppRole[], admin: boolean, on: boolean) =>
  videosFor(roles, { admin, on }, SAMPLE).map((group) => [
    group.title,
    group.videos.map((video) => video.file),
  ]);

const EVERYONE: [string, string[]] = ['For everyone', ['injuries']];
const COACHES: [string, string[]] = ['For coaches', ['attendance', 'session-plans']];

describe('videosFor', () => {
  it('always gives an admin every video, switch on or off', () => {
    expect(files(['admin'], true, false)).toEqual([EVERYONE, COACHES]);
    expect(files(['admin'], true, true)).toEqual([EVERYONE, COACHES]);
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

  it.each(MEMBERS)('gives a member (%s) nothing while the switch is off', (...roles) => {
    expect(videosFor(roles, { admin: false, on: false }, SAMPLE)).toEqual([]);
  });

  it.each(MEMBERS)('gives a member (%s) the videos for their roles once it is on', (...roles) => {
    expect(files(roles, false, true)).toEqual(
      roles.includes('coach') ? [EVERYONE, COACHES] : [EVERYONE],
    );
  });

  it('holds back the coaches’ videos from managers, committee and parents', () => {
    for (const role of ['manager', 'committee', 'guardian', 'athlete'] as AppRole[]) {
      expect(files([role], false, true)).not.toContainEqual(COACHES);
    }
  });

  it('leaves out a group with no videos in it', () => {
    expect(files(['coach'], false, true)).toEqual([EVERYONE, COACHES]);
    expect(
      videosFor(['coach'], { admin: false, on: true }, [sample('injuries', 'everyone')]).map(
        (group) => group.title,
      ),
    ).toEqual(['For everyone']);
  });

  it('counts the videos across the groups', () => {
    expect(videoCount(videosFor(['admin'], { admin: true, on: false }, SAMPLE))).toBe(3);
    expect(videoCount(videosFor(['athlete'], { admin: false, on: true }, SAMPLE))).toBe(1);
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
    videosFor(roles, { admin, on: true, titles }, WITH_TITLES).map((group) => group.title);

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

  it('gives admins every group without a title, and nobody anything while it is off', () => {
    expect(groupsOf(['admin'], [], true)).toEqual([
      'For everyone',
      'For coaches',
      'For athletes',
      'For captains',
    ]);
    expect(videosFor(['athlete'], { admin: false, on: false, titles: ['captain'] }, WITH_TITLES)).toEqual([]);
  });

  it('treats no titles given as none held', () => {
    expect(videosFor(['athlete'], { admin: false, on: true }, WITH_TITLES).map((g) => g.title)).toEqual([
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

  it('has the 16 coaches’ videos in order, one job each, for coaches only (Matt, 7 December 2026)', () => {
    const coaches = VIDEO_TUTORIALS.filter((video) => video.audience === 'coaches');
    expect(coaches).toHaveLength(16);
    expect(coaches.map((video) => video.file.slice(0, 9))).toEqual(
      Array.from({ length: 16 }, (_, i) => `coach-${String(i + 1).padStart(2, '0')}-`),
    );
    expect(coaches[0].title).toBe('Your team after selections');
    const groups = videosFor(['coach'], { admin: false, on: true });
    expect(groups.map((group) => [group.title, group.videos.length])).toEqual([
      ['For everyone', 1],
      ['For coaches', 16],
    ]);
    expect(videosFor(['manager'], { admin: false, on: true }).map((group) => group.title)).toEqual([
      'For everyone',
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
      videosFor(roles, { admin: false, on: true, titles }).map((group) => [
        group.title,
        group.videos.length,
      ]);
    expect(count(['athlete'])).toEqual([
      ['For everyone', 1],
      ['For athletes and parents', 1],
      ['For athletes', 15],
    ]);
    expect(count(['athlete'], ['captain'])).toEqual([
      ['For everyone', 1],
      ['For athletes and parents', 1],
      ['For athletes', 15],
      ['For captains', 1],
    ]);
    // Parents and coaches don't get the athletes' set.
    expect(count(['guardian']).map(([title]) => title)).not.toContain('For athletes');
    expect(count(['coach']).map(([title]) => title)).toEqual(['For everyone', 'For coaches']);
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
      videosFor(roles, { admin: false, on: true }).map((group) => [group.title, group.videos.length]);
    expect(count(['manager'])).toEqual([
      ['For everyone', 1],
      ['For managers', 10],
    ]);
    for (const role of ['coach', 'athlete', 'guardian', 'physio', 'committee', 'guest'] as AppRole[]) {
      expect(count([role]).map(([title]) => title)).not.toContain('For managers');
    }
    expect(count(['manager', 'coach']).map(([title]) => title)).toEqual([
      'For everyone',
      'For coaches',
      'For managers',
    ]);
  });

  it('has the 12 parents’ and guardians’ videos in order, for them only (Matt, 7 December 2026)', () => {
    const parents = VIDEO_TUTORIALS.filter((video) => video.file.startsWith('parent-'));
    expect(parents).toHaveLength(12);
    expect(parents.map((video) => video.file.slice(0, 10))).toEqual(
      Array.from({ length: 12 }, (_, i) => `parent-${String(i + 1).padStart(2, '0')}-`),
    );
    expect(parents.every((video) => video.audience === 'guardians')).toBe(true);
    const count = (roles: AppRole[]) =>
      videosFor(roles, { admin: false, on: true }).map((group) => [group.title, group.videos.length]);
    expect(count(['guardian'])).toEqual([
      ['For everyone', 1],
      ['For athletes and parents', 1],
      ['For parents and guardians', 12],
    ]);
    for (const role of ['coach', 'athlete', 'manager', 'physio', 'committee', 'guest'] as AppRole[]) {
      expect(count([role]).map(([title]) => title)).not.toContain('For parents and guardians');
    }
    expect(count(['coach', 'guardian']).map(([title]) => title)).toEqual([
      'For everyone',
      'For athletes and parents',
      'For coaches',
      'For parents and guardians',
    ]);
  });

  it('gives the short injury video to athletes and parents only (Matt, 7 December 2026)', () => {
    const short = VIDEO_TUTORIALS.filter((video) => video.audience === 'athletesAndParents');
    expect(short.map((video) => video.file)).toEqual(['injury-short-athletes-parents']);
    expect(short[0].features).toEqual(['injuries']);
    const titles = (roles: AppRole[]) =>
      videosFor(roles, { admin: false, on: true }).map((group) => group.title);
    expect(titles(['athlete'])).toContain('For athletes and parents');
    expect(titles(['guardian'])).toContain('For athletes and parents');
    for (const role of ['coach', 'manager', 'physio', 'committee', 'guest'] as AppRole[]) {
      expect(titles([role])).not.toContain('For athletes and parents');
    }
    // With Injuries off it goes, like the full injury video.
    expect(
      videosFor(['athlete'], { admin: false, on: true, features: {} }).map((group) => group.title),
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
      videosFor(roles, { admin: false, on: true }).map((group) => [group.title, group.videos.length]);
    expect(count(['physio'])).toEqual([
      ['For everyone', 1],
      ['For physios', 10],
    ]);
    for (const role of ['coach', 'athlete', 'manager', 'guardian', 'committee', 'guest'] as AppRole[]) {
      expect(count([role]).map(([title]) => title)).not.toContain('For physios');
    }
    // With Injuries off, the five injury videos go, for physios too.
    expect(
      videoCount(videosFor(['physio'], { admin: false, on: true, features: { checkIns: true, messages: true } })),
    ).toBe(5);
  });

  it('has the 3 Head Physio videos in order, for the Head Physio only (Matt, 7 December 2026)', () => {
    const head = VIDEO_TUTORIALS.filter((video) => video.file.startsWith('headphysio-'));
    expect(head).toHaveLength(3);
    expect(head.map((video) => video.file.slice(0, 14))).toEqual(['headphysio-01-', 'headphysio-02-', 'headphysio-03-']);
    expect(head.every((video) => video.audience === 'headPhysios')).toBe(true);
    const groups = (titles: VideoTitle[]) =>
      videosFor(['physio'], { admin: false, on: true, titles }).map((group) => [group.title, group.videos.length]);
    // Listed straight after the physios' videos, which the Head Physio gets too.
    expect(groups(['head_physio'])).toEqual([
      ['For everyone', 1],
      ['For physios', 10],
      ['For the Head Physio', 3],
    ]);
    // A physio who isn't Head Physio, and every other role, never gets them.
    expect(groups([]).map(([title]) => title)).not.toContain('For the Head Physio');
    for (const role of ['coach', 'athlete', 'manager', 'guardian', 'committee', 'guest'] as AppRole[]) {
      expect(videosFor([role], { admin: false, on: true }).map((group) => group.title)).not.toContain(
        'For the Head Physio',
      );
    }
    // With Injuries off, the clearance backstop goes.
    expect(
      videoCount(videosFor(['physio'], { admin: false, on: true, titles: ['head_physio'], features: {} }).slice(-1)),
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
      videosFor(roles, { admin: false, on: true, titles }).map((group) => [group.title, group.videos.length]);
    // A post, not a role: a committee member who holds it gets both sets.
    expect(groups(['committee'], ['wwc_registration_officer'])).toEqual([
      ['For everyone', 1],
      ['For WWC Registration Officers', 5],
      ['For the committee', 10],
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
      videosFor(roles, { admin: false, on: true, titles }).map((group) => [group.title, group.videos.length]);
    // A post, not a role: a manager who is the Child Safety Officer gets both sets.
    expect(count(['manager'], ['child_safety_officer'])).toEqual([
      ['For everyone', 1],
      ['For managers', 10],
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
      videosFor(['admin'], { admin: true, on: true }).map((group) => group.title),
    ).toContain('For Child Safety Officers');
    // Wellbeing flags and training load go with Daily check-ins; message access
    // with Messages; blocks with Chat groups.
    expect(
      videoCount(
        videosFor(['guest'], {
          admin: false,
          on: true,
          titles: ['child_safety_officer'],
          features: { injuries: true },
        }),
      ),
    ).toBe(6 + 1);
  });

  it('has the 7 Complaints Managers’ videos in order, for that title only (Matt, 7 December 2026)', () => {
    const managers = VIDEO_TUTORIALS.filter((video) => video.file.startsWith('complaints-'));
    expect(managers).toHaveLength(7);
    expect(managers.map((video) => video.file.slice(0, 14))).toEqual(
      Array.from({ length: 7 }, (_, i) => `complaints-${String(i + 1).padStart(2, '0')}-`),
    );
    expect(managers.every((video) => video.audience === 'complaintsManagers')).toBe(true);
    const groups = (roles: AppRole[], titles: VideoTitle[] = []) =>
      videosFor(roles, { admin: false, on: true, titles }).map((group) => group.title);
    expect(groups(['coach'], ['complaints_manager'])).toEqual([
      'For everyone',
      'For coaches',
      'For Complaints Managers',
    ]);
    for (const title of ['child_safety_officer', 'wwc_registration_officer', 'captain', 'head_physio'] as VideoTitle[]) {
      expect(groups(['coach'], [title])).not.toContain('For Complaints Managers');
    }
    // Message access needs Messages, and blocks need Chat groups too.
    expect(
      videoCount(videosFor(['guest'], { admin: false, on: true, titles: ['complaints_manager'], features: {} })),
    ).toBe(5);
  });

  it('has the 10 committee videos in order, for the committee only (Matt, 7 December 2026)', () => {
    const committee = VIDEO_TUTORIALS.filter((video) => video.file.startsWith('committee-'));
    expect(committee).toHaveLength(10);
    expect(committee.map((video) => video.file.slice(0, 13))).toEqual(
      Array.from({ length: 10 }, (_, i) => `committee-${String(i + 1).padStart(2, '0')}-`),
    );
    expect(committee.every((video) => video.audience === 'committee')).toBe(true);
    const groups = (roles: AppRole[]) =>
      videosFor(roles, { admin: false, on: true }).map((group) => group.title);
    expect(groups(['committee'])).toEqual(['For everyone', 'For the committee']);
    for (const role of ['coach', 'athlete', 'manager', 'guardian', 'physio', 'guest'] as AppRole[]) {
      expect(groups([role])).not.toContain('For the committee');
    }
    // With every feature off, the role video and Reports and registers stay.
    expect(videoCount(videosFor(['committee'], { admin: false, on: true, features: {} }))).toBe(2);
  });

  it('has the 17 admins’ videos in order, for admins only (Matt, 7 December 2026)', () => {
    const admins = VIDEO_TUTORIALS.filter((video) => video.file.startsWith('admin-'));
    expect(admins).toHaveLength(17);
    expect(admins.map((video) => video.file.slice(0, 9))).toEqual(
      Array.from({ length: 17 }, (_, i) => `admin-${String(i + 1).padStart(2, '0')}-`),
    );
    expect(admins.every((video) => video.audience === 'admins')).toBe(true);
    expect(videosFor(['admin'], { admin: true, on: false }).map((group) => group.title)).toContain('For admins');
    // Nobody else, whatever they hold, even with the switch on.
    for (const role of ['coach', 'athlete', 'manager', 'guardian', 'physio', 'committee', 'guest'] as AppRole[]) {
      const titles = videosFor([role], {
        admin: false,
        on: true,
        titles: ['child_safety_officer', 'complaints_manager', 'wwc_registration_officer', 'captain', 'head_physio'],
      }).map((group) => group.title);
      expect(titles).not.toContain('For admins');
    }
  });

  it('offers a video only while the club has its features on, admins included (Matt, 7 December 2026)', () => {
    const titles = (features: Record<string, boolean>, admin = false) =>
      videosFor(['coach'], { admin, on: true, features })
        .flatMap((group) => group.videos)
        .map((video) => video.title);
    const allOn = Object.fromEntries(
      VIDEO_TUTORIALS.flatMap((video) => video.features ?? []).map((key) => [key, true]),
    );
    expect(titles(allOn)).toHaveLength(17);
    const noKpis = titles({ ...allOn, kpis: false });
    expect(noKpis).not.toContain('Season KPIs');
    expect(noKpis).toHaveLength(16);
    expect(titles({ ...allOn, kpis: false }, true)).not.toContain('Season KPIs');
    // Needs both: chat groups is off, messages on.
    expect(titles({ ...allOn, chatGroups: false })).not.toContain('Chat groups');
    expect(titles({ ...allOn, chatGroups: false })).toContain('Messages');
    // A video about no feature always shows.
    expect(titles({})).toEqual(['Your team after selections', 'Choosing captains', 'Match awards and live stats', 'Medical and emergency details']);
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
    expect(videosDetail(1, true)).toBe(
      'A short video that walks through how something is done, step by step.',
    );
    expect(videosDetail(17, true)).toBe(
      '17 short videos that walk through how things are done, step by step.',
    );
  });

  it('tells an admin only admins see them while the switch is off', () => {
    expect(videosDetail(1, false)).toMatch(/Only admins see them until Video tutorials is turned on\.$/);
  });
});
