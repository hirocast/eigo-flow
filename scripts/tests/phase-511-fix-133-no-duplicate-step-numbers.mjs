// Phase 511 (#133): Circled numbers ①〜⑤ are reserved for the 5-step reading pipeline
// (①単語 ②構文解説 ③構文練習 ④単文スラッシュ ⑤長文); Listening & other skill badges do not reuse 工程④ / ④.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const guideSrc = fs.readFileSync('js/core/stage-reading-guide.js', 'utf8');
const eikenCoreSrc = fs.readFileSync('js/eiken/app-eiken-core.js', 'utf8');
const stepRunSrc = fs.readFileSync('js/step/app-step-run.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 1. Behavioral test on StageReadingGuide
function mkEl(tag, id = '') {
  const attrs = {};
  return {
    tagName: String(tag || 'div').toUpperCase(),
    id,
    className: '',
    innerHTML: '',
    textContent: '',
    hidden: false,
    children: [],
    style: { cssText: '' },
    dataset: {},
    setAttribute(k, v) { attrs[k] = String(v); },
    getAttribute(k) { return attrs[k] ?? null; },
    appendChild(c) { if (c) this.children.push(c); return c; },
    insertBefore(c) { if (c) this.children.unshift(c); return c; },
    querySelector(sel) {
      if (sel === '.p496-stage-reading-guide') return this.children.find(c => String(c.className).includes('p496-stage-reading-guide')) || null;
      return null;
    }
  };
}
const views = { viewEiken: mkEl('section', 'viewEiken'), viewG5Talk: mkEl('section', 'viewG5Talk'), viewFluencyDojo: mkEl('section', 'viewFluencyDojo') };
const sandbox = {
  window: null,
  globalThis: null,
  document: {
    readyState: 'complete',
    createElement: (t) => mkEl(t),
    getElementById: (id) => views[id] || null,
    addEventListener() {}
  },
  console
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(guideSrc, sandbox);

const api = sandbox.EigoFlowStageReadingGuide;
const lisBanner = api.renderForView('viewEiken', { subStage: 'eiken_listening' });
assert.equal(lisBanner.getAttribute('data-p496-step'), '0', 'listening must not highlight step 4 (単文スラッシュ)');
assert.ok(!lisBanner.innerHTML.includes('工程④'), 'listening banner must not show 工程④');
assert.ok(lisBanner.innerHTML.includes('🎧 リスニング'), 'listening banner must show skill label');

const talkBanner = api.renderForView('viewG5Talk');
assert.ok(!talkBanner.innerHTML.includes('工程④'), 'viewG5Talk must not show 工程④');

const fluBanner = api.renderForView('viewFluencyDojo');
assert.ok(!fluBanner.innerHTML.includes('工程④'), 'viewFluencyDojo must not show 工程④');

// 2. Eiken part names/badges must not attach conflicting ④ to Listening
assert.ok(!eikenCoreSrc.includes('④ リスニングQ&A'), 'app-eiken-core.js must not prefix Listening with ④');
assert.ok(!stepRunSrc.includes('④ リスニングQ&A'), 'app-step-run.js must not prefix Listening with ④');

// 3. Version parity >= 453
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer >= 453 && swVer === appVer, `sw/app version parity failed: sw=${swVer} app=${appVer}`);

console.log(`PASS phase-511-fix-133-no-duplicate-step-numbers (v${swVer})`);
