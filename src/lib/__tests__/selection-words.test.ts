/**
 * One set of words for selections (SEL-23, Matt, 27 December 2026): the people
 * who assess a round are its selectors, on every screen and report, and ticks
 * are drawn icons, never typed. Reads the source, so a new screen is checked
 * too. The database still calls them the panel; only words people read count.
 */
type DirEntry = { name: string };
const { readdirSync, readFileSync } = jest.requireActual('fs') as {
  readdirSync(dir: string, options: { withFileTypes: true }): DirEntry[];
  readFileSync(path: string, encoding: 'utf8'): string;
};

const SRC = `${process.cwd()}/src`;
const FOLDERS = ['app/assessments', 'app/admin/assessments', 'app/audits'];
const FILES = [
  ...FOLDERS.flatMap((folder) =>
    readdirSync(`${SRC}/${folder}`, { withFileTypes: true }).map((entry) => `${folder}/${entry.name}`),
  ),
  'app/selection.tsx',
  'app/selection-assessment.tsx',
  'components/round-form.tsx',
  'components/released-assessment.tsx',
  'components/selection-audit-report.tsx',
  'lib/assessments.ts',
];

/** The lines of a file without its comments, each with where it is. */
function lines(file: string) {
  const text = readFileSync(`${SRC}/${file}`, 'utf8')
    .replace(/\{?\/\*[\s\S]*?\*\/\}?/g, (comment) => comment.replace(/[^\n]/g, ''))
    .replace(/(^|\s)\/\/.*$/gm, '$1');
  return text.split('\n').map((line, index) => ({ at: `${file}:${index + 1}`, line }));
}

/** Code that names a round's `panel`, which keeps the database's word: a field, a variable, a type or a tab's key. */
const CODE = /\b(on_?|p_)?[pP]anel(\??:|\.|\)|,| =|Member|Choice|Notes|Id)|'panel'|\b(\w+\.|on|the_)panel\b|\[panel\b|\bPANEL_DATES\b|\bon_panel\b|\w+_panel\w*/g;
/** Whether a line has the word left once the code's own uses are taken out. */
const saysPanel = (line: string) => /\bpanels?\b/i.test(line.replace(/panel\.$/, 'panel').replace(CODE, ''));

describe('the words selections use', () => {
  it('no selections screen says panel or shows a typed tick', () => {
    const all = FILES.flatMap(lines);
    expect(all.filter(({ line }) => saysPanel(line)).map(({ at, line }) => `${at} ${line.trim()}`)).toEqual([]);
    expect(all.filter(({ line }) => /[☑☐✓✔○]/.test(line)).map(({ at }) => at)).toEqual([]);
  });

  it('would notice the old words', () => {
    for (const old of ['  Nobody is on the panel.', "label: 'Panel and admins only' }", '  Only the panel reads this', "title: 'Panels and auditors',"])
      expect(saysPanel(old)).toBe(true);
  });
});
