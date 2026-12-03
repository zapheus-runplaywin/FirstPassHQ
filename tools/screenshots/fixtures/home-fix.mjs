// home-of.mjs with older fixtures patched: profiles get extra_roles and a current check.
const fx = await import('./' + process.env.FIX);
export const user = fx.user;
export const ics = fx.ics;
const patch = (r) => (r && typeof r === 'object' && !Array.isArray(r) && 'full_name' in r
  ? { extra_roles: [], wwcc_number: 'WWC0100002', wwcc_expires_on: '2028-03-01', stood_down_at: null, ...r } : r);
export function handle(req) {
  const t = req.path.replace('/rest/v1/', '');
  const r = fx.handle(req);
  if (r === undefined && t === 'rpc/my_child_consents') return [];
  return Array.isArray(r) ? r.map(patch) : patch(r);
}
export const shots = [{ name: process.env.NAME, path: '/', height: 1100, wait: 4000 }];
