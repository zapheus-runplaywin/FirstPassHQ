// Home header check: NAME and CLUB (pumpkins|thunder|warriors) over user-guide.mjs MODE=manager.
import * as ug from './user-guide.mjs';
export { ics } from './user-guide.mjs';
export const user = ug.user;
const NAME = process.env.NAME ?? 'Avery Admin';
const profiles = {
  pumpkins: { club_name: 'Perth Pumpkins', short_name: 'Pumpkins', background_colour: '#16291C', text_colour: '#FFFFFF', hero_colour: '#F07F2D', logo_path: 'perth-pumpkins-logo.png', features: {}, updated_at: '2026-11-18T00:00:00Z' },
  thunder: { club_name: 'West Coast Thunder', short_name: 'Thunder', background_colour: '#000000', text_colour: '#FFFFFF', hero_colour: '#FFCD00', logo_path: 'west-coast-thunder-logo.png', features: {}, updated_at: '2026-10-08T03:00:00Z' },
  warriors: { club_name: 'West Coast Warriors', short_name: 'Warriors', background_colour: null, text_colour: null, hero_colour: null, logo_path: 'west-coast-warriors-logo.png', features: {}, updated_at: '2026-10-08T03:00:00Z' },
};
export const clubProfile = profiles[process.env.CLUBX ?? 'pumpkins'];
const fix = (r) => (r && typeof r === 'object' && !Array.isArray(r) && r.id === ug.user.id ? { ...r, full_name: NAME, role: 'admin' } : r);
export function handle(req) {
  const r = ug.handle(req);
  return Array.isArray(r) ? r.map(fix) : fix(r);
}
export const shots = [{ name: process.env.SHOT ?? 'home', path: '/', height: 844, wait: 3500, cachedClub: true }];
