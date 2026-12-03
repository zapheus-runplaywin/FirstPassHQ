// West Coast Thunder's saved Club settings, as its admin saves them in
// Administration > Club settings. The app's own defaults are FirstPass orange
// (#FF6414) on navy (#12213E), so shoot.mjs answers club_profile with this profile
// (and serves the logo below) to make screenshots look like Thunder's app.
// A fixture can export its own `clubProfile` (null for the generic look), or
// run with CLUB=generic.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const thunderProfile = {
  club_name: 'West Coast Thunder', short_name: 'Thunder', background_colour: '#000000',
  text_colour: '#FFFFFF', hero_colour: '#FFCD00', logo_path: 'west-coast-thunder-logo.png',
  features: {}, updated_at: '2026-10-08T03:00:00Z',
};

/** Folder the club-branding bucket is served from (thunder/branding in the project files). */
const nextToFixtures = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../branding');
export const brandingDir = process.env.BRANDING_DIR
  ?? (fs.existsSync(nextToFixtures) ? nextToFixtures : '/mnt/project-files/thunder/branding');
