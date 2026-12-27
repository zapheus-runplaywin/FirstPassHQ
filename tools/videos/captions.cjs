// node captions.cjs: every video's captions, in order, as JSON ({ id: [caption, ...] }),
// read straight from the scene files with no browser. scripts/test-video-scripts.py uses it
// to check every line the voice will read.
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const read = (...parts) => fs.readFileSync(path.join(__dirname, ...parts), 'utf8');
const run = (...sources) => {
  const context = { document: { head: { insertAdjacentHTML() {} } }, window: {}, console };
  vm.createContext(context);
  vm.runInContext(sources.join('\n') + '\n;globalThis.__SCENES = SCENES;', context);
  return context.__SCENES.flatMap((scene) => scene.captions);
};
const ids = read('videos.tsv').split('\n').filter((line) => line && !line.startsWith('#')).map((line) => line.split('\t')[0]);
const out = {};
for (const id of ids) {
  if (id === 'injury') out[id] = run(read('injury', 'scenes.js'));
  else if (id === 'injury-short') out[id] = run(read('injury', 'scenes.js'), read('injury', 'scenes-short.js'));
  else out[id] = run(read('source', 'common.js'), read('source', 'process-steps.js'), read('source', 'scenes', id + '.js'));
}
process.stdout.write(JSON.stringify(out));
