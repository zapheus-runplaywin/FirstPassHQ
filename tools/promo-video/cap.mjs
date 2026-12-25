// Shoots a fixture with this video's cast: REN = [[from, to], ...] is applied to everything the fixture answers, types and taps.
const dir = new URL('../screenshots/fixtures/', import.meta.url).href;
const b = await import(dir + process.env.FIX);
const ren = JSON.parse(process.env.REN || '[]');
const T = (s) => ren.reduce((a, [x, y]) => a.replaceAll(x, y), s);
const J = (v) => (v == null ? v : JSON.parse(T(JSON.stringify(v))));
const so = JSON.parse(process.env.SETOBJ || '{}'); // {name: {field: value}} laid over every record with that full_name
const walk = (v) => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') { for (const n of [v.full_name, v.member_name]) if (so[n]) for (const k in so[n]) if (k in v) v[k] = so[n][k]; Object.values(v).forEach(walk); } return v; };
export const user = J(b.user);
const patch = (r) => (r && typeof r === 'object' && 'role' in r && 'full_name' in r && !('extra_roles' in r) ? { ...r, extra_roles: [] } : r);
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const roster = ['Jordan Reid', 'Priya Shah', 'Nia Cole', 'Tess Doyle', 'Max Chen', 'Leo Ortiz', 'Olive Park'].map((full_name, i) => ({ profile_id: uuid(910 + i), full_name, team_role: 'athlete', coach_title: null, selection: null }));
export const handle = (q) => { let d = b.handle(q); if (d === undefined && q.path.endsWith('/rpc/team_roster')) d = roster; d = walk(J(d)); return Array.isArray(d) ? d.map(patch) : patch(d); };
export const ics = b.ics && ((u) => T(b.ics(u)));
export const staticRoutes = b.staticRoutes;
const p = 'clubProfile' in b ? b.clubProfile : (await import(dir + 'thunder-club.mjs')).thunderProfile;
const f = process.env.FEATURES ? JSON.parse(process.env.FEATURES) : null;
export const clubProfile = p && f ? { ...p, features: { ...p.features, ...f } } : p;
const own = Array.isArray(b.shots) ? b.shots : Object.values(b.shots ?? {}).flat();
export const shots = J(JSON.parse(process.env.SHOTS).map((s) => { const base = s.like ? own.find((o) => o.name === s.like) : null; if (s.like && !base) throw new Error('no shot ' + s.like + ' in ' + own.map((o) => o.name)); const { fullPage, height, scroll, ...k } = base ?? {}; return { width: 390, height: 844, settle: 1000, ...k, ...s }; }));
