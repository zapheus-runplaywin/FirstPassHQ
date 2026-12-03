// The club code screen (PR #71). SHOTS=guide for the user guide, from a normal build:
// the code screen with THUNDER typed, and the sign-in screen's "Change club".
// Without MODE, for a PR: build with a second club (HAWKS, 'Hawks Netball Club')
// added to OtherClubs in src/constants/clubs.ts.
export { user, handle, ics } from './user-guide.mjs';

const CODE = 'Club code'; // the field's label (it has no placeholder)

// The demo club's saved settings (logo copied from branding/perth-pumpkins/logo.png).
const pumpkinsProfile = {
  club_name: 'Perth Pumpkins', short_name: 'Pumpkins', background_colour: null, text_colour: null,
  hero_colour: null, logo_path: 'perth-pumpkins-logo.png', features: {}, updated_at: '2026-11-18T00:00:00Z',
};

export const shots =
  process.env.SHOTS === 'guide'
    ? [
        { name: 'club-code', path: '/', signedOut: true, noClub: true, fill: [[CODE, 'thunder']] },
        { name: 'sign-in', path: '/', signedOut: true, cachedClub: true },
        // Build with the demo club (EXPO_PUBLIC_DEMO_CLUB_URL=https://demo.supabase.co and any
        // EXPO_PUBLIC_DEMO_CLUB_ANON_KEY): the Perth Pumpkins and Thunder used before on this
        // device, each with its logo saved from the last time it was opened.
        { name: 'your-clubs', path: '/', signedOut: true, noClub: true, cachedClub: true, recentClubs: ['DEMO', 'THUNDER'], savedClubs: { DEMO: pumpkinsProfile } },
        // The same, before anyone has signed in to the Perth Pumpkins on this device: initials.
        { name: 'your-clubs-initials', path: '/', signedOut: true, noClub: true, cachedClub: true, recentClubs: ['DEMO', 'THUNDER'] },
      ]
    : [
        { name: 'choose-club', path: '/', signedOut: true, noClub: true },
        { name: 'choose-club-found', path: '/', signedOut: true, noClub: true, fill: [[CODE, 'hawks']] },
        { name: 'choose-club-unknown', path: '/', signedOut: true, noClub: true, fill: [[CODE, 'eagles']], click: ['Continue'] },
        { name: 'sign-in-hawks', path: '/', signedOut: true, noClub: true, cachedClub: true, fill: [[CODE, 'hawks']], click: ['Continue to Hawks Netball Club'], settle: 1500 },
        { name: 'sign-in-thunder', path: '/', signedOut: true, cachedClub: true },
        { name: 'club-link-unknown', path: '/club/eagles', signedOut: true, noClub: true },
        { name: 'home-switch', path: '/', cachedClub: true, scroll: 6000 },
        { name: 'switch-from-home', path: '/', cachedClub: true, recentClubs: ['THUNDER', 'HAWKS'], click: ['Switch club'], settle: 1500 },
      ];
