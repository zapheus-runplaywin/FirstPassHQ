/**
 * The store pack (docs/store/) is what Matt pastes into Play Console and App
 * Store Connect, and its public pages go live on the web. It must describe
 * the app as merged. Chat groups (#294 to #299) let members post back and
 * forth, so the pack may no longer say there are no replies or that only
 * staff send messages, and it must say how chat groups keep children safe.
 */
const { existsSync, readFileSync, readdirSync } = jest.requireActual('fs') as {
  existsSync(path: string): boolean;
  readFileSync(path: string, encoding: 'utf8'): string;
  readdirSync(path: string): string[];
};

const read = (file: string) => readFileSync(`docs/store/${file}`, 'utf8');
const migrations = readdirSync('supabase/migrations');
const chatGroupsMerged = migrations.some((f) => /_chat_groups\.sql$/.test(f));

const quoted = [
  'play-listing.md',
  'play-app-content.md',
  'play-data-safety.md',
  'review-notes.md',
  'data-inventory.md',
  'public-pages/privacy.md',
  'public-pages/support.md',
  'public-pages/delete-account.md',
  'apple-listing.md',
  'apple-privacy-labels.md',
];

// Claims that stopped being true when chat groups merged.
const outdated = [
  /\bno (direct messages and no )?replies\b/i,
  /direct messages, replies/i,
  /\bor reply to messages\b/i,
  /there are no replies/i,
  /group messages only/i,
  // Blocking merged with 20261125400000_chat_blocks.sql.
  /no per-member block/i,
  // Emoji pictures merged with 20261217300000_picture_emoji.sql: only photo pictures are ruled out.
  /\bno (feeds, )?profile pictures/i,
  /feeds, profile pictures/i,
];

describe('the store pack', () => {
  it('knows chat groups are merged', () => {
    expect(chatGroupsMerged).toBe(true);
  });

  it.each(quoted)('%s makes no claim chat groups made untrue', (file) => {
    const text = read(file);
    for (const claim of outdated) {
      expect({ file, claim: String(claim), found: claim.exec(text)?.[0] ?? null }).toEqual({
        file,
        claim: String(claim),
        found: null,
      });
    }
  });

  it.each(['play-listing.md', 'play-app-content.md', 'review-notes.md', 'public-pages/privacy.md'])(
    '%s says chat groups are coach-led for under 18s and copied to parents',
    (file) => {
      const text = read(file).replace(/\s+/g, ' ');
      expect(text).toMatch(/chat groups?/i);
      expect(text).toMatch(/coach/i);
      expect(text).toMatch(/under 18/i);
      expect(text).toMatch(/parents? gets? a copy|copied to (the child's verified )?parents/i);
    },
  );

  it('tells Apple and Play members can block, and who is told', () => {
    expect(existsSync('supabase/migrations/20261125400000_chat_blocks.sql')).toBe(true);
    for (const file of ['review-notes.md', 'play-app-content.md', 'public-pages/privacy.md']) {
      const text = read(file).replace(/\s+/g, ' ');
      expect({ file, block: /block/i.test(text), told: /Child Safety Officer/.test(text) }).toEqual({
        file,
        block: true,
        told: true,
      });
    }
    const inventory = read('data-inventory.md');
    expect(inventory).toMatch(/^\| 23 \| Blocks in chat groups.*`chat_blocks`/m);
  });

  it('lists chat group posts and their tables in the data inventory', () => {
    const row12 = read('data-inventory.md')
      .split('\n')
      .find((line) => line.startsWith('| 12 |'));
    expect(row12).toBeDefined();
    for (const table of ['`messages`', '`message_recipients`', '`chat_groups`', '`chat_group_hidden`']) {
      expect(row12).toContain(table);
    }
    expect(row12).toMatch(/chat group posts/i);
  });

  it('lists selection assessments and their tables in the data inventory and the privacy page', () => {
    expect(existsSync('supabase/migrations/20261123100000_selection_assessments.sql')).toBe(true);
    const row24 = read('data-inventory.md')
      .split('\n')
      .find((line) => line.startsWith('| 24 |'));
    expect(row24).toBeDefined();
    for (const table of [
      '`assessment_observations`',
      '`assessment_summaries`',
      '`assessment_feedback`',
      '`assessment_releases`',
      '`selection_round_panel`',
      '`selection_round_auditors`',
    ]) {
      expect(row24).toContain(table);
    }
    const privacy = read('public-pages/privacy.md').replace(/\s+/g, ' ');
    expect(privacy).toMatch(/Selection assessments/);
    expect(privacy).toMatch(/auditors/);
    expect(privacy).toMatch(/selection assessments: 1 year after the selection round ends/);
  });

  it('lists events added in the app and says what a phone link gives', () => {
    expect(existsSync('supabase/migrations/20261128100000_calendar_phone_links.sql')).toBe(true);
    const row25 = read('data-inventory.md')
      .split('\n')
      .find((line) => line.startsWith('| 25 |'));
    expect(row25).toBeDefined();
    for (const table of ['`calendar_events`', '`hq_calendar_events`', '`calendar_phone_links`']) {
      expect(row25).toContain(table);
    }
    expect(row25).toMatch(/phone link/);
    const privacy = read('public-pages/privacy.md').replace(/\s+/g, ' ');
    expect(privacy).toMatch(/phone link/);
    expect(privacy).toMatch(/without signing in/);
  });

  it('lists the features merged in December 2026 in the data inventory and the privacy page', () => {
    const inventory = read('data-inventory.md').split('\n');
    const rows: Record<number, string[]> = {
      3: ['`date_of_birth_corrections`'],
      12: ['`chat_reactions`', '`chat_group_pinned`', '`chat_group_muted`'],
      20: ['`award_votes`', '`award_nominations`', '`award_nominee_removals`'],
      28: ['`chat_files`', '`chat-files`'],
      29: ['`fitness_tests`', '`fitness_results`', '`fitness_goals`', '`fitness_club_records`'],
      30: ['`milestones`'],
      31: ['`tours`', '`tour_teams`', '`tour_tasks`', '`tour_task_days`', '`tour_not_touring`', '`tour_elevated`', '`team_temporary_places`'],
      32: ['`play_up_moves`', '`play_ups`'],
      33: ['`game_day_cards`', '`team_kits`'],
      34: ['`ai_connector_log`'],
    };
    for (const [number, tables] of Object.entries(rows)) {
      const row = inventory.find((line) => line.startsWith(`| ${number} |`));
      expect({ number, found: row !== undefined }).toEqual({ number, found: true });
      for (const table of tables) expect(row).toContain(table);
    }
    const privacy = read('public-pages/privacy.md').replace(/\s+/g, ' ');
    for (const words of [/Community hours/, /Fitness and strength tests/, /Club records/, /Milestones/, /Tours/, /Playing up/, /game day card/, /AI assistant/, /photos and files/]) {
      expect({ words: String(words), found: words.test(privacy) }).toEqual({ words: String(words), found: true });
    }
  });

  it('says no body weight is taken or shown (FIT-14), and how many emoji the set list has (UI-13)', () => {
    const inventory = read('data-inventory.md');
    const privacy = read('public-pages/privacy.md').replace(/\s+/g, ' ');
    expect(inventory).toMatch(/No body weight is taken/);
    expect(privacy).toMatch(/doesn't ask for a body weight/);
    expect(privacy).not.toMatch(/body weight is seen/i);
    const { PICTURE_EMOJI } = jest.requireActual('../picture-emoji') as { PICTURE_EMOJI: readonly string[] };
    expect(inventory).toContain(`one emoji from a set list of ${PICTURE_EMOJI.length} `);
  });

  it('asks for the camera and photo library in words that cover chat groups', () => {
    const app = JSON.parse(readFileSync('app.json', 'utf8')) as { expo: { plugins: unknown[] } };
    const picker = app.expo.plugins.find((p) => Array.isArray(p) && p[0] === 'expo-image-picker') as [string, Record<string, string>];
    expect(picker[1].photosPermission).toMatch(/chat groups/);
    expect(picker[1].cameraPermission).toMatch(/chat groups/);
    expect(existsSync('src/app/messages/group/[id].tsx')).toBe(true);
  });

  it('sends people to My account to delete their account', () => {
    expect(existsSync('src/app/my-account.tsx')).toBe(true);
    for (const file of ['public-pages/delete-account.md', 'public-pages/support.md', 'review-notes.md', 'play-data-safety.md']) {
      const text = read(file).replace(/\s+/g, ' ');
      expect({ file, myAccount: /My account/.test(text) }).toEqual({ file, myAccount: true });
      expect({ file, old: /Delete account,? (is )?in the Me tab/.exec(text)?.[0] ?? null }).toEqual({ file, old: null });
    }
  });

  it('names only migrations that exist', () => {
    for (const file of quoted.concat('README.md')) {
      for (const [, name] of read(file).matchAll(/`(\d{14}_[a-z0-9_]+\.sql)`/g)) {
        expect({ file, name, exists: existsSync(`supabase/migrations/${name}`) }).toEqual({
          file,
          name,
          exists: true,
        });
      }
    }
  });

  it('keeps the Play listing within Google’s lengths', () => {
    const listing = read('play-listing.md');
    const quote = (heading: string) => {
      const after = listing.split(heading)[1];
      const lines = after.split('\n');
      const start = lines.findIndex((l) => l.startsWith('>'));
      const block: string[] = [];
      for (const line of lines.slice(start)) {
        if (!line.startsWith('>')) break;
        block.push(line.replace(/^> ?/, ''));
      }
      return block.join('\n').trim();
    };
    const short = quote('**Short description**').replace(/ \(\d+\)$/, '');
    expect(short.length).toBeLessThanOrEqual(80);
    expect(quote('**Full description**').length).toBeLessThanOrEqual(4000);
  });

  it('dates the privacy page', () => {
    expect(read('public-pages/privacy.md')).toMatch(
      /^Last updated: \d{1,2} (January|February|March|April|May|June|July|August|September|October|November|December) \d{4}$/m,
    );
  });
});
