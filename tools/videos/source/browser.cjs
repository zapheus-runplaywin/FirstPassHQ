// The browser the frames are drawn in. Playwright's own Chromium, or the one named in
// VIDEO_CHROMIUM when this repo's Playwright version has no browser downloaded for it.
const { chromium } = require('playwright');
module.exports = () =>
  chromium.launch(process.env.VIDEO_CHROMIUM ? { executablePath: process.env.VIDEO_CHROMIUM } : {});
