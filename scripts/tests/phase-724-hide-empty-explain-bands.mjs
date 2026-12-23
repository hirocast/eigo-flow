import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 650, `version must be >= 650 (got ${swVer})`);

const fbSrc = fs.readFileSync(path.join(root, 'js/core/answer-feedback.js'), 'utf8');
const cssSrc = fs.readFileSync(path.join(root, 'css/styles.css'), 'utf8');
assert.ok(Buffer.byteLength(fbSrc, 'utf8') < 81920, 'answer-feedback.js must stay < 80 KiB');
assert.ok(cssSrc.includes('#ekExplainBox [hidden]') && cssSrc.includes('.ek-compare-card[hidden]'), 'CSS must enforce display:none!important on hidden explain bands/chips');

function makeEl(tag, cls, text) {
  return {
    tagName: String(tag || 'DIV').toUpperCase(),
    className: cls || '',
    hidden: false,
    dataset: {},
    children: [],
    parentNode: null,
    _text: text || '',
    get textContent() {
      if (this.children.length === 0) return this._text;
      return this.children.map((c) => c.textContent).join('');
    },
    set textContent(v) {
      this.children = [];
      this._text = String(v);
    },
    appendChild(ch) {
      ch.parentNode = this;
      this.children.push(ch);
      return ch;
    },
    querySelector(sel) {
      return this.querySelectorAll(sel)[0] || null;
    },
    querySelectorAll(sel) {
      const out = [];
      const sels = sel.split(',').map((s) => s.trim().replace(/^\./, ''));
      const walk = (n) => {
        for (const c of n.children || []) {
          const classes = String(c.className || '').split(/\s+/);
          if (sels.some((s) => classes.includes(s))) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    }
  };
}

// Simulate wrong answer where .ek-compare-card's children are both hidden (e.g., dedupe hid wrong reason & heading already showed correct)
const box = makeEl('DIV', '', '');
box.appendChild(makeEl('DIV', 'p268-result-heading', '❌ おしい！正解は 4番「plays」だよ'));
box.appendChild(makeEl('DIV', 'p268-explain-body', '主語 My sister は三人称単数なので plays。'));

const cmp = makeEl('DIV', 'ek-compare-card', '');
const cmpGood = makeEl('DIV', '', '⭕ 正解：「plays」');
cmpGood.hidden = true;
const cmpBad = makeEl('DIV', '', '❌「to play」が間違いの理由：主語 My sister は三人称単数なので plays。');
cmp.appendChild(cmpGood);
cmp.appendChild(cmpBad);
box.appendChild(cmp);

// Also simulate an empty meta notice row (all chips empty)
const metaRow = makeEl('DIV', 'p547-meta-notice-row', '');
metaRow.appendChild(makeEl('SPAN', 'p547-meta-chip is-warn', '   '));
box.appendChild(metaRow);

// And a non-empty band that must stay visible
const nonEmptyBand = makeEl('DIV', 'p465-lis-full-ja', '🇯🇵 全文訳：テスト');
box.appendChild(nonEmptyBand);

const sandbox = {
  document: {
    getElementById: (id) => (id === 'ekExplainBox' ? box : null)
  },
  console
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(fbSrc, sandbox);

sandbox.EigoFlowAnswerFeedback.refineAnswerFeedback(Date.now());

assert.equal(cmpBad.hidden, true, 'duplicate wrong-reason child must be hidden');
assert.equal(cmp.hidden, true, 'ek-compare-card with 0 visible children must be hidden so no empty pale-yellow band renders');
assert.equal(metaRow.hidden, true, 'meta notice row with only empty chips must be hidden');
assert.equal(nonEmptyBand.hidden, false, 'non-empty band must remain visible');

console.log('phase-724-hide-empty-explain-bands: PASS');
