// FirstPass branding: the opening screen (1P mark) and sign-in screen on a fresh
// install (FirstPass look) and once Thunder's settings are saved on the device,
// plus the FirstPass HQ logo on the home screen and in a screen header. Signed-in data comes from
// user-guide.mjs (run with MODE=athlete).
export { user, handle, ics } from './user-guide.mjs';

export const shots = [
  { name: 'intro-fresh', path: '/', signedOut: true, wait: 450 },
  { name: 'intro-thunder', path: '/', signedOut: true, cachedClub: true, wait: 700 },
  { name: 'intro-thunder-1100', path: '/', signedOut: true, cachedClub: true, wait: 1100 },
  { name: 'intro-thunder-1500', path: '/', signedOut: true, cachedClub: true, wait: 1500 },
  { name: 'intro-thunder-2000', path: '/', signedOut: true, cachedClub: true, wait: 2000 },
  { name: 'intro-thunder-2600', path: '/', signedOut: true, cachedClub: true, wait: 2600 },
  { name: 'sign-in-fresh', path: '/', signedOut: true },
  { name: 'sign-in-thunder', path: '/', signedOut: true, cachedClub: true },
  { name: 'home', path: '/', cachedClub: true },
  { name: 'home-end', path: '/', cachedClub: true, scroll: 6000 },
  { name: 'header', path: '/calendar', cachedClub: true },
];
