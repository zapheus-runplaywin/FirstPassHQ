import { GUIDE_FILES, GUIDES_URL, guideLinks, guideUrl } from '@/lib/guides';
import type { AppRole } from '@/lib/types';

const { readdirSync } = jest.requireActual('fs') as { readdirSync(path: string): string[] };

const titles = (roles: AppRole[]) => guideLinks(roles).map((guide) => guide.title);

describe('guideLinks', () => {
  it('offers each role its own guide, from the one set every club reads (Matt, 24 December 2026)', () => {
    const expected: [AppRole, string, string][] = [
      ['athlete', 'Guide for athletes', 'athletes'],
      ['guardian', 'Guide for parents and guardians', 'guardians'],
      ['coach', 'Guide for coaches', 'coaches'],
      ['manager', 'Guide for managers', 'managers'],
      ['physio', 'Guide for physios', 'physios'],
      ['statistician', 'Guide for statisticians', 'statisticians'],
      ['committee', 'Guide for committee members', 'committee'],
      ['admin', 'Guide for admins', 'admins'],
      ['volunteer', 'Guide for temporary helpers', 'temporary-helpers'],
      ['guest', 'Guide for guests', 'guests'],
    ];
    for (const [role, title, file] of expected) {
      const base = `https://zapheus-runplaywin.github.io/FirstPassHQ/guides/generic/user-guide-${file}`;
      const [guide] = guideLinks([role]);
      expect(guideLinks([role])).toHaveLength(1);
      expect(guide).toMatchObject({ role, title });
      // The card opens the page made for a phone; the PDF is the print
      // version and the text is for an AI assistant.
      expect(guide.url).toBe(`${base}.html`);
      expect(guide.pdfUrl).toBe(`${base}.pdf`);
      expect(guide.textUrl).toBe(`${base}.txt`);
      expect(title).toBe(`Guide for ${guide.readers}`);
    }
  });

  it('offers one guide per role held, main role first, each once', () => {
    expect(titles(['coach', 'guardian', 'coach'])).toEqual([
      'Guide for coaches',
      'Guide for parents and guardians',
    ]);
    expect(titles(['guardian', 'admin', 'committee'])).toEqual([
      'Guide for parents and guardians',
      'Guide for admins',
      'Guide for committee members',
    ]);
  });

  it('leaves the guest guide out for anyone with another guide', () => {
    // A coach whose roles are paused shows as a guest but still coaches.
    expect(titles(['guest', 'coach'])).toEqual(['Guide for coaches']);
  });

  it('gives the guest guide to someone with no guide of their own', () => {
    expect(titles(['studio'])).toEqual(['Guide for guests']);
    expect(titles([])).toEqual(['Guide for guests']);
    // Studio adds nothing in HQ, so a manager who also runs Studio reads the managers' guide.
    expect(titles(['manager', 'studio'])).toEqual(['Guide for managers']);
  });

  it('only ever links to the published guides, over https', () => {
    for (const guide of guideLinks(['athlete', 'coach', 'admin', 'guest'])) {
      for (const [url, ending] of [
        [guide.url, 'html'],
        [guide.pdfUrl, 'pdf'],
        [guide.textUrl, 'txt'],
      ]) {
        expect(url.startsWith(`${GUIDES_URL}/`)).toBe(true);
        expect(url).toMatch(new RegExp(`^https://[a-z0-9.-]+/[A-Za-z0-9/-]+\\.${ending}$`));
      }
    }
  });
});

describe('the guides the app links to', () => {
  // The PDFs in docs/pdfs are what "Publish guides" puts online: every guide
  // the app can link to must be among them.
  const published = () =>
    readdirSync('docs/pdfs/user-guides').map(
      (name) => /-user-guide-(.+)-build-\d+\.pdf$/.exec(name)?.[1],
    );

  it('are all in docs/pdfs/user-guides', () => {
    expect([...published()].sort()).toEqual([...GUIDE_FILES].sort());
  });

  // The phone pages and the text copies in docs/guides-web go out beside
  // them, under the names the app asks for.
  it('each have a phone page and a text copy in docs/guides-web', () => {
    const files = readdirSync('docs/guides-web');
    for (const ending of ['html', 'txt']) {
      expect(files.filter((name) => name.endsWith(`.${ending}`)).sort()).toEqual(
        GUIDE_FILES.map((file) => `user-guide-${file}.${ending}`).sort(),
      );
    }
  });

  it('are addressed the way scripts/build-guides-site.py names them', () => {
    const base = 'https://zapheus-runplaywin.github.io/FirstPassHQ/guides/generic/user-guide-athletes';
    expect(guideUrl('athletes')).toBe(`${base}.html`);
    expect(guideUrl('athletes', 'pdf')).toBe(`${base}.pdf`);
    expect(guideUrl('athletes', 'txt')).toBe(`${base}.txt`);
  });
});
