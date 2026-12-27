// One sample report, saved as its own file (tools/screenshots/sample-reports.py). Takes another
// fixture's member and data (FIX, with that fixture's MODE) and opens PATH_IN_APP, then presses
// BUTTON and keeps what it saves as NAME. The club is the made-up Bayside Netball Club, named at
// the top of each report as a club's own would be, in the app's built-in colours.
const b = await import('./' + process.env.FIX);
export const user = b.user;
// The fixtures share people and words that suit a screenshot but not a club's own report: names of
// real clubs and leagues, another sport's words, and training named for a day it doesn't fall on.
const WORDS = [
  [/\bMatt\b/g, 'Dana Price'],
  [/West Coast Fever/g, 'State squad'], [/AUSTEAM/g, 'Australian team'], [/WANL /g, ''],
  [/westcoastthunder\.example/g, 'baysidenetball.example'], [/Netball WA/g, 'state association'],
  [/Light jumping only, no layouts/g, 'Light jumping only, no lunging'],
  [/No layouts or overhead throws/g, 'No shooting or overhead passes'],
  [/Sunday scrimmage/g, 'Practice match'], [/Mixed Open/g, 'Premier'],
  [/\b(Tues|Wednes)day training\b/g, 'Evening training'], [/\bThursday training\b/g, 'Team training'],
  [/x@example\.com/g, 'member@example.com'],
  [/"unit":"place"/g, '"unit":"on the ladder"'],
];
// Every answer behind the survey's results, for its spreadsheet: the same totals, one person a row.
const surveyExport = () => {
  const { questions, ...rest } = b.handle({ path: '/rest/v1/rpc/survey_results', body: {} });
  const picks = (q) => q.counts.flatMap((n, i) => Array(n).fill(i));
  const responses = Array.from({ length: rest.answered }, (_, i) => ({
    name: null, submitted_at: null,
    answers: questions.flatMap((q, n) => {
      const answer = { question_id: q.id, choices: null, rating: null, text: null };
      // 17 shares no factor with the number who answered, so the questions' answers don't line up.
      const at = (i * (n ? 17 : 1)) % rest.answered;
      if (q.kind === 'rating') return [{ ...answer, rating: picks(q)[at] + 1 }];
      if (q.kind === 'choice') return [{ ...answer, choices: [picks(q)[at]] }];
      if (q.kind === 'text') return q.texts[i - 20] ? [{ ...answer, text: q.texts[i - 20].text }] : [];
      const choices = q.counts.flatMap((count, c) => ((i + c * 11) % q.answered < count ? [c] : []));
      return i < q.answered && choices.length ? [{ ...answer, choices }] : [];
    }),
  }));
  return { ...rest, questions, responses };
};
export const handle = (req) => {
  const data = req.path.endsWith('/rpc/survey_export') ? surveyExport() : b.handle(req);
  if (data == null || data.__file) return data;
  return JSON.parse(WORDS.reduce((text, [from, to]) => text.replace(from, to), JSON.stringify(data)));
};
const own = b.clubProfile ?? (await import('./thunder-club.mjs')).thunderProfile;
export const clubProfile = {
  ...own, club_name: 'Bayside Netball Club', short_name: 'Bayside',
  background_colour: null, text_colour: null, hero_colour: null, logo_path: null,
};
const { NAME, PATH_IN_APP, BUTTON = 'Export PDF' } = process.env;
export const shots = [{ name: NAME, path: PATH_IN_APP, height: 1600, wait: 3500, cachedClub: true, timezone: 'Australia/Perth', download: BUTTON }];
