import {
  checkInsOffNote,
  injuriesOffWarning,
  featuresAToZ,
  findFeatures,
  liveStreamsOffNote,
  openInjuryCounts,
} from '@/lib/feature-switches';

describe('openInjuryCounts', () => {
  it('counts open injuries and the ones part-way to clearance', () => {
    expect(
      openInjuryCounts([
        { status: 'injured' },
        { status: 'clearance_requested' },
        { status: 'coach_endorsed' },
        { status: 'cleared' },
      ]),
    ).toEqual({ open: 3, clearances: 2 });
  });

  it('is zero with no injuries', () => {
    expect(openInjuryCounts([])).toEqual({ open: 0, clearances: 0 });
  });
});

describe('injuriesOffWarning', () => {
  it('waits for the counts', () => {
    expect(injuriesOffWarning(null)).toBeNull();
  });

  it('names open injuries and clearances waiting, and that they pause', () => {
    const text = injuriesOffWarning({ open: 3, clearances: 2 })!;
    expect(text).toMatch(/^3 injuries are open, and 2 are waiting for clearance sign-off/);
    expect(text).toMatch(/Nothing is deleted/);
    expect(text).toMatch(/brings every injury and clearance back where it stopped/);
    expect(text).toMatch(/Registers keep showing “Injured”/);
  });

  it('uses the singular', () => {
    expect(injuriesOffWarning({ open: 1, clearances: 1 })).toMatch(
      /^1 injury is open, and 1 is waiting for clearance sign-off/,
    );
    expect(injuriesOffWarning({ open: 1, clearances: 0 })).toMatch(/^1 injury is open\. Nothing/);
  });

  it('says when nothing is open', () => {
    expect(injuriesOffWarning({ open: 0, clearances: 0 })).toMatch(/^No injuries are open\./);
  });
});

describe('consent notes', () => {
  it('tells the admin given consents are kept', () => {
    expect(checkInsOffNote).toMatch(/Consents already given are kept/);
    expect(liveStreamsOffNote).toMatch(/Consents already given are kept/);
  });
});

describe('featuresAToZ', () => {
  it('sorts by the name the admin sees, ignoring case', () => {
    const listed = featuresAToZ([
      { key: 'messages', label: 'Messages' },
      { key: 'chatGroups', label: 'Chat groups' },
      { key: 'calendar', label: 'Calendar' },
      { key: 'kpis', label: 'Season KPIs' },
      { key: 'awards', label: 'awards' },
      { key: 'captainPolls', label: 'Captains’ polls' },
    ]);
    expect(listed.map((f) => f.label)).toEqual([
      'awards',
      'Calendar',
      'Captains’ polls',
      'Chat groups',
      'Messages',
      'Season KPIs',
    ]);
  });

  it('leaves the list it was given in its own order', () => {
    const given = [
      { key: 'b', label: 'B' },
      { key: 'a', label: 'A' },
    ];
    featuresAToZ(given);
    expect(given.map((f) => f.key)).toEqual(['b', 'a']);
  });
});

describe('findFeatures', () => {
  const features = [
    { key: 'goals', label: 'Goals', detail: 'Coaches set game goals with athletes.' },
    { key: 'awards', label: 'Awards', detail: 'The club votes for its award winners.' },
    { key: 'kpis', label: 'Season KPIs', detail: 'Targets for the season, beside the goals.' },
  ];
  const found = (query: string) => findFeatures(features, query).map((f) => f.key);

  it('finds a feature by its name or by what it does, ignoring case', () => {
    expect(found('AWARDS')).toEqual(['awards']);
    expect(found('votes')).toEqual(['awards']);
    expect(found('goal')).toEqual(['goals', 'kpis']);
  });

  it('needs every word, in any order', () => {
    expect(found('season targets')).toEqual(['kpis']);
    expect(found('season votes')).toEqual([]);
  });

  it('shows everything while nothing is typed', () => {
    expect(found('')).toHaveLength(3);
    expect(found('   ')).toHaveLength(3);
  });
});
