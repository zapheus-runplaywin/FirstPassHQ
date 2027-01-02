/**
 * Every to-do the home screen shows (buildTodos in src/lib/todos.ts) is also
 * worked out by `member_todos` in the database, which sends the push
 * notification for it. When someone adds a to-do and forgets the database
 * side, members never hear about it on their phone; this test fails instead.
 *
 * The database names its keys like the app's (`policy:` for `policy-`), so a
 * to-do counts as mirrored when some migration sets `todo_key` to a value
 * starting with the same name.
 */
const { readdirSync, readFileSync } = jest.requireActual('fs') as {
  readdirSync(dir: string): string[];
  readFileSync(path: string, encoding: 'utf8'): string;
};

/** Jest runs from the project root. */
const root = process.cwd();
const todosSource = readFileSync(`${root}/src/lib/todos.ts`, 'utf8');
const migrationsDir = `${root}/supabase/migrations`;
const migrations = readdirSync(migrationsDir)
  .filter((name) => name.endsWith('.sql'))
  .map((name) => readFileSync(`${migrationsDir}/${name}`, 'utf8'))
  .join('\n');

/** To-dos that don't go out through member_todos, and why. */
const NOT_PUSHED_AS_TODOS: Record<string, string> = {
  // Admins get their own notification for each join request
  // (notify_admins_of_join_request), sent the moment it arrives.
  'join-requests': 'its own notification',
  // Milestones send no notifications at all, to admins either (Matt's choices
  // on the milestones design, 11 December 2026, MILE-1).
  'milestones-to-approve': 'no notifications for milestones',
};

/** The name of each to-do key in buildTodos: `policy-${id}` gives "policy". */
function appKeyNames() {
  const names = new Set<string>();
  for (const match of todosSource.matchAll(/key: [`']([a-z-]+?)(?:-\$\{|[`'])/g)) {
    names.add(match[1]);
  }
  return [...names].sort();
}

/** To-dos the database names differently. */
const DATABASE_NAMES: Record<string, string> = {
  // One push per certificate, where the home screen counts them.
  'training-certificates': 'training-certificate',
};

function mirrored(name: string) {
  const escaped = (DATABASE_NAMES[name] ?? name).replace(/-/g, '\\-');
  return new RegExp(`todo_key\\s*:=\\s*'${escaped}(?:[-:']|\\s*\\|\\|)`).test(migrations);
}

describe('push notifications cover every to-do', () => {
  const names = appKeyNames();

  it('finds the to-dos in buildTodos', () => {
    // A guard on the pattern above: if it stops matching, the test below
    // would pass with nothing to check.
    expect(names.length).toBeGreaterThan(40);
    expect(names).toEqual(expect.arrayContaining(['concerns', 'policy', 'selection-date']));
  });

  it.each(names.filter((name) => !(name in NOT_PUSHED_AS_TODOS)))(
    '"%s" is worked out by member_todos too',
    (name) => {
      expect(mirrored(name)).toBe(true);
    },
  );

  it('the exceptions are still to-dos', () => {
    for (const name of Object.keys(NOT_PUSHED_AS_TODOS)) expect(names).toContain(name);
  });
});

/**
 * To-dos about safety, which no member can turn off (PUSH-12; Matt, 2 January
 * 2027: "Everything about safety"). Every other to-do has a kind in
 * push_todo_kind. A new to-do goes in one or the other.
 */
const ALWAYS_SENT = [
  'chat-blocks', 'check-in-flags', 'child-safety-officer', 'community-opportunity-parent',
  'complaints-manager', 'concern-clock', 'concerns', 'consent', 'exemptions-ending', 'injury-acknowledge',
  'injury-logged', 'injury-sign-off', 'injury-update', 'load-flags', 'load-patterns', 'medical',
  'message-access-decide', 'message-access-late', 'message-access-open', 'minors-without-guardian',
  'no-date-of-birth', 'notices-to-report', 'rehab', 'rehab-review', 'turning-18', 'unendorsable-clearances', 'volunteer-declaration',
  'wellbeing-flags', 'wwc-officer', 'wwcc', 'wwcc-application-declaration', 'wwcc-applications', 'wwcc-renew',
  'wwcc-send', 'wwcc-send-admin', 'wwcc-send-again', 'wwcc-sent',
];

describe('each to-do can be turned off or always comes', () => {
  // The newest version of the function wins.
  const body = migrations.slice(migrations.lastIndexOf('function public.push_todo_kind(p_todo_key text)'));
  const withKind = new Set(
    [...body.slice(0, body.indexOf('$$;')).matchAll(/when '([a-z0-9-]+)' then '/g)].map((m) => m[1]),
  );
  /** What the database calls each to-do, from every migration. */
  const keys = new Set([...migrations.matchAll(/todo_key\s*:=\s*'([a-z0-9-]+)/g)].map((m) => m[1]));

  it('finds them', () => {
    expect(withKind.size).toBeGreaterThan(30);
    expect(keys.size).toBeGreaterThan(60);
  });

  it.each([...keys].sort())('"%s" is one or the other', (key) => {
    expect([key, withKind.has(key), ALWAYS_SENT.includes(key)]).toEqual([key, !ALWAYS_SENT.includes(key), !withKind.has(key)]);
  });

  it('nothing is listed that is no longer a to-do', () => {
    expect([...withKind, ...ALWAYS_SENT].filter((key) => !keys.has(key))).toEqual([]);
  });
});
