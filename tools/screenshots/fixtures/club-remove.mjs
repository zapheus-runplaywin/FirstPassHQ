// Swipe to remove a club from Find your club. Build with the demo club
// (EXPO_PUBLIC_DEMO_CLUB_URL=https://demo.supabase.co).
export { user, handle, ics } from './user-guide.mjs';
const pumpkinsProfile = {
  club_name: 'Perth Pumpkins', short_name: 'Pumpkins', background_colour: null, text_colour: null,
  hero_colour: null, logo_path: 'perth-pumpkins-logo.png', features: {}, updated_at: '2026-11-18T00:00:00Z',
};
const base = { path: '/', signedOut: true, noClub: true, cachedClub: true, recentClubs: ['DEMO', 'THUNDER'], savedClubs: { DEMO: pumpkinsProfile }, settle: 800 };
const Y = Number(process.env.ROW_Y ?? 457);
export const shots = [
  { name: 'your-clubs', ...base },
  // The guide's your-clubs.png: Remember my choice turned on.
  { name: 'your-clubs-remember', ...base, toggle: ['Remember my choice'] },
  { name: 'your-clubs-remove', ...base, drag: [330, Y, 230, Y] },
  { name: 'your-clubs-removed', ...base, drag: [330, Y, 230, Y], tap: [326, Y] },
];
