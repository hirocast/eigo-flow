import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const swVer = Number((read('sw.js').match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((read('js/app.js').match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 493, `Version parity >= 493 required (sw=${swVer}, app=${appVer})`);
const fgBytes = fs.statSync(path.join(root, 'js/fluency/app-fluency-growth.js')).size;
assert.ok(fgBytes < 81920, `app-fluency-growth.js must be < 81920B (got ${fgBytes}B)`);

// HTML structure checks on #viewGrowthHub
const html = read('index.html');
const startIdx = html.indexOf('<section id="viewGrowthHub"');
const endIdx = html.indexOf('</section>', startIdx);
assert.ok(startIdx > 0 && endIdx > startIdx, '#viewGrowthHub section must exist');
const ghHtml = html.slice(startIdx, endIdx);
assert.ok(ghHtml.includes('id="btnGrowthHome" hidden'), 'duplicate top back button must be hidden');
assert.ok(ghHtml.includes('id="btnGrowthBackBottom">▶ 今日の学習に戻る</button>'), 'primary return CTA must be ▶ 今日の学習に戻る');
assert.ok(ghHtml.includes('id="p6CustomWrap" hidden'), 'inline revenge quiz wrap must be hidden on read-only growth view');

// Behavioral VM test: p8RenderDiagnosisCard must render read-only summary with 0 jump buttons
function makeNode(tag, attrs = {}, ...children) {
  const n = {
    tagName: String(tag).toUpperCase(),
    attrs: { ...attrs },
    children: [],
    style: {},
    appendChild(c) { if (c != null) this.children.push(c); return c; },
    replaceChildren(...cs) { this.children = cs.filter((c) => c != null); },
    addEventListener() {}
  };
  for (const ch of children.flat()) if (ch != null && ch !== false) n.appendChild(ch);
  return n;
}
function collectButtons(n, out = []) {
  if (!n || typeof n !== 'object') return out;
  if (n.tagName === 'BUTTON') out.push(n);
  for (const c of (n.children || [])) collectButtons(c, out);
  return out;
}
function collectText(n) {
  if (typeof n === 'string' || typeof n === 'number') return String(n);
  if (!n || typeof n !== 'object') return '';
  return (n.children || []).map(collectText).join('');
}

const p8Wrap = makeNode('div', { id: 'p8DiagWrap' });
const sandbox = {
  window: { EIGO_FLOW_FLUENCY_DATA: { FLUENCY_FLASH: [], FLUENCY_SHADOW: [], FLUENCY_CONV: [], FLUENCY_ROLE: [], FLUENCY_PRON: [] } },
  document: { querySelectorAll: () => [], getElementById: (id) => (id === 'p8DiagWrap' ? p8Wrap : null) },
  localStorage: { getItem: () => null, setItem: () => {} },
  Date, Math, Array, Object, String, Number, Boolean, Set, Map, RegExp, JSON
};
sandbox.globalThis = sandbox;
sandbox.window.window = sandbox.window;
vm.createContext(sandbox);
vm.runInContext(read('js/fluency/app-fluency-growth.js'), sandbox);

const app = {
  getLocalDateStr: () => '2026-12-19',
  $: (id) => (id === 'p8DiagWrap' ? p8Wrap : null),
  el: (tag, attrs, ...ch) => makeNode(tag, attrs || {}, ...ch),
  saveData: () => {},
  recordStudyActivity: () => {},
  sfx: { tap: () => {}, ok: () => {}, ng: () => {}, nudge: () => {} },
  stopSpeech: () => {},
  requestSpeak: () => {},
  showView: () => {},
  renderHome: () => {},
  toast: () => {},
  kmState: () => ({
    targetGrade: '5',
    mistakeLogs: [
      { mode: 'eiken_vocab', target: 'went', userAns: 'go', analysis: { kind: 'major' } },
      { mode: 'eiken_vocab', target: 'ate', userAns: 'eat', analysis: { kind: 'major' } },
      { mode: 'tense_quiz', target: 'have lost', userAns: 'lost', analysis: { kind: 'major' } }
    ]
  }),
  renderGrowthHub: () => {},
  wrapFn(name, wrapper) { this[name] = wrapper(this[name] || (() => {})); }
};
sandbox.window.EigoFlowFluencyGrowth.create(app);
app.renderGrowthHub();

const buttons = collectButtons(p8Wrap);
const txt = collectText(p8Wrap);
assert.equal(buttons.length, 0, `read-only diagnosis card must have 0 jump buttons (got ${buttons.length})`);
assert.ok(txt.includes('弱点まとめ'), 'diagnosis card must still show weakness summary');
assert.ok(txt.includes('今日の学習'), 'diagnosis card must note automatic integration into home today plan');

console.log(`PASS: phase-552-fix-74-growth-readonly-single-cta (v${swVer}, fg=${fgBytes}B, read-only growth + single CTA + 0 jump buttons OK)`);
