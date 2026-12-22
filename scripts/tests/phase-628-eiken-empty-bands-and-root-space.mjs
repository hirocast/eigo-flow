import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

// 1. Version parity >= v564
const swJs = read('sw.js');
const appJs = read('js/app.js');
const swVer = Number((swJs.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appJs.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 564, `version must be >= 564 (got v${swVer})`);

// 2. Empty Eiken menu boxes are hidden initially and via :empty CSS
const html = read('index.html');
const css = read('css/styles.css');
const coreJs = read('js/eiken/app-eiken-core.js');
assert.ok(html.includes('<div class="p555-ek-rec-box" id="ekTodayRecBox" hidden></div>'), '#ekTodayRecBox must start hidden in index.html');
assert.ok(html.includes('<div class="ek-mock-card" id="ekMockCard" hidden></div>'), '#ekMockCard must start hidden in index.html');
assert.ok(css.includes('.p555-ek-rec-box:empty') && css.includes('.ek-mock-card:empty'), 'CSS must hide empty Eiken menu boxes via :empty');
assert.ok(coreJs.includes('mc.hidden = false;') && coreJs.includes('recBox.hidden = false;'), 'renderEikenMenuBase must unhide #ekMockCard and #ekTodayRecBox when populated');

// 3. Behavioral VM test: p108BuildHiddenCoreStrip separates word and root with a space (no "sciencesci")
function makeEl(tag, attrs = {}, ...kids) {
  const node = { tagName: tag.toUpperCase(), attrs, children: [] };
  const flat = kids.flat(Infinity);
  for (const k of flat) {
    if (k == null || k === false) continue;
    node.children.push(typeof k === 'string' ? k : k);
  }
  return node;
}
function textOf(node) {
  if (node == null) return '';
  if (typeof node === 'string') return node;
  return (node.children || []).map(textOf).join('');
}

const ctx = { window: {}, globalThis: {}, console, Date, Math, Set, Array, Object, String, Number, Boolean, RegExp };
ctx.window = ctx;
ctx.globalThis = ctx;
vm.runInNewContext(read('js/home/app-core-modals.js'), ctx, { filename: 'js/home/app-core-modals.js' });

ctx.EIGO_FLOW_CORE_LOGIC = {
  findCoreByText: () => ({ preps: [], verbs: [] }),
  findWordEpisode: () => [{
    w: 'science',
    ja: '科学・理科',
    root: 'sci(知る) + ence → 世界のしくみを「知る」学問',
    collocations: [{ en: 'science class', ja: '理科の授業' }]
  }]
};

const mod = ctx.EigoFlowCoreModals.create({
  $: () => null,
  el: makeEl,
  sfx: { tap() {} },
  kmState: () => ({}),
  saveData() {},
  toast() {},
  requestSpeak() {},
  DATA: {}
});

const strip = mod.p108BuildHiddenCoreBox(
  { id: 'eo5_1', grade: '5', _part: 'order', full: 'Ken studies science hard every day.', ans: 'science' },
  false,
  '（分からない）'
);
assert.ok(strip, 'hidden core strip must render for science');
const txt = textOf(strip);
assert.ok(!txt.includes('sciencesci'), `word and root must not concatenate without space, got: ${txt}`);
assert.ok(txt.includes('単語 science sci(知る)'), `expected space between science and sci(知る), got: ${txt}`);

console.log('phase-628-eiken-empty-bands-and-root-space: ALL PASS');
