// The page a video is drawn from: source/index.html?v=<id> for every video built
// from scenes/<id>.js, and the two injury videos' own pages in ../injury.
const path = require('path');
const INJURY = { injury: 'index.html', 'injury-short': 'index-short.html' };
// WIDE=1 draws it 1920x1080, for YouTube, from the same scenes (the process guides only).
const wide = process.env.WIDE === '1';
module.exports = (v, novo = false) =>
  INJURY[v]
    ? 'file://' + path.join(__dirname, '..', 'injury', INJURY[v]) + (novo ? '?novo=1' : '')
    : 'file://' + path.join(__dirname, 'index.html') + '?' + (novo ? 'novo=1&' : '') + (wide ? 'wide=1&' : '') + 'v=' + v;
module.exports.size = wide ? { width: 1920, height: 1080 } : { width: 1080, height: 1920 };
