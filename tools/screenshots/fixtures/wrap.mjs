// Shoots the tabs with another fixture's member and data.
// FIX=<fixture file> SHOTS='[{"name":"x","path":"/team","height":1400}]' node shoot.mjs fixtures/wrap.mjs <out>
const b = await import('./' + process.env.FIX);
export const user = b.user;
// Fixtures written before members had other roles leave `extra_roles` off a
// profile; the database always sends a list.
const patch = (row) => (row && typeof row === 'object' && 'role' in row && 'full_name' in row && !('extra_roles' in row) ? { ...row, extra_roles: [] } : row);
// A squad or team's athletes for the Team tab, when the fixture has none of its own.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const sampleRoster = ['Alex Nguyen', 'Priya Shah', 'Bo Tran', 'Jordan Kim', 'Kai Thompson', 'Lena Ortiz', 'Mia Chen', 'Noah Davies', 'Olive Reid'].map((full_name, i) => ({ profile_id: uuid(910 + i), full_name, team_role: 'athlete', coach_title: null, selection: null }));
export const handle = (req) => {
  let data = b.handle(req);
  if (data === undefined && req.path.endsWith('/rpc/team_roster')) data = sampleRoster;
  return Array.isArray(data) ? data.map(patch) : patch(data);
};
export const ics = b.ics;
export const staticRoutes = b.staticRoutes;
const wrappedProfile =
  'clubProfile' in b ? b.clubProfile : (await import('./thunder-club.mjs')).thunderProfile;
// FEATURES='{"videoTutorials":true}' turns switches on for the shot, over the club's own.
const extraFeatures = process.env.FEATURES ? JSON.parse(process.env.FEATURES) : null;
export const clubProfile =
  wrappedProfile && extraFeatures
    ? { ...wrappedProfile, features: { ...wrappedProfile.features, ...extraFeatures } }
    : wrappedProfile;
// like: '<name>' starts a shot from the wrapped fixture's own shot of that name (its path,
// fills, file and later clicks), so a member's page needs no id typed here. The shot's own
// `click` replaces the fixture's: put 'Full record' and the tab first, then the fixture's clicks.
const own = Array.isArray(b.shots) ? b.shots : Object.values(b.shots ?? {}).flat();
export const shots = JSON.parse(process.env.SHOTS).map((s) => {
  const base = s.like ? own.find((o) => o.name === s.like) : null;
  if (s.like && !base) throw new Error(`${process.env.FIX} has no shot named ${s.like}`);
  const { fullPage, height, scroll, click, ...kept } = base ?? {};
  return { width: 390, height: 844, settle: 1200, ...kept, ...s };
});
