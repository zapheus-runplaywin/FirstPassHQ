// The page a video is drawn from: source/index.html?v=<id> for every video built
// from scenes/<id>.js, and the two injury videos' own pages in ../injury.
const path = require('path');
const INJURY = { injury: 'index.html', 'injury-short': 'index-short.html' };
module.exports = (v, novo = false) =>
  INJURY[v]
    ? 'file://' + path.join(__dirname, '..', 'injury', INJURY[v]) + (novo ? '?novo=1' : '')
    : 'file://' + path.join(__dirname, 'index.html') + '?' + (novo ? 'novo=1&' : '') + 'v=' + v;
