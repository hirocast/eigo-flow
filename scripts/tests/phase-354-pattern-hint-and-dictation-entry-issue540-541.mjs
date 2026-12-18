import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const kDrillSrc = fs.readFileSync('js/data/kumon-drill-data.js', 'utf8') + '\n' + fs.readFileSync('js/kumon/kumon-drill-suite.js', 'utf8');
const homeSrc = fs.readFileSync('js/home/app-focus-home.js', 'utf8');
const cardsSrc = fs.readFileSync('js/home/app-focus-home-cards.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 1. Version parity >= v301
const swM = swSrc.match(/eigo-flow-v(\d+)/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 301, 'sw.js & js/app.js must match and be >= v301');

// 2. #540: 5-step pattern drill hint toggle keeps prompt JP & step unchanged in place, and close button is ✕ とじる
function makeEl(tag) {
  const el = {
    tagName: String(tag || 'DIV').toUpperCase(),
    className: '',
    id: '',
    textContent: '',
    _innerHTML: '',
    children: [],
    style: {},
    dataset: {},
    attrs: {},
    appendChild(c) { this.children.push(c); return c; },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k] || null; },
    addEventListener() {},
    remove() {},
    querySelector(sel) {
      const cls = sel.startsWith('.') ? sel.slice(1) : null;
      const walk = (n) => {
        for (const ch of (n.children || [])) {
          if (cls && String(ch.className || '').split(/\s+/).includes(cls)) return ch;
          const sub = walk(ch);
          if (sub) return sub;
        }
        return null;
      };
      return walk(this);
    }
  };
  Object.defineProperty(el, 'innerHTML', {
    get() { return this._innerHTML; },
    set(v) { this._innerHTML = String(v || ''); if (v === '') this.children = []; }
  });
  return el;
}

const body = makeEl('body');
const doc = {
  body,
  getElementById: () => null,
  createElement: (tag) => makeEl(tag)
};
const sb = {
  console, document: doc, setTimeout, clearTimeout, setInterval, clearInterval,
  Date, Math, Array, Object, String, Number, Boolean, Set, RegExp
};
sb.window = sb;
sb.globalThis = sb;
vm.createContext(sb);
vm.runInContext(kDrillSrc, sb);

sb.EigoFlowKumonSuite.openPatternDrillModal('5', { getDoneMap: () => ({}) });
const overlay = body.children[0];
assert.ok(overlay, '#540: pattern drill overlay must mount');
const jpBefore = overlay.querySelector('.k15-prompt-jp');
assert.ok(jpBefore && jpBefore.textContent.length > 0, '#540: prompt JP must render');
const initialJp = jpBefore.textContent;

const hintBtn = overlay.querySelector('.k15-hint-toggle');
assert.ok(hintBtn, '#540: hint toggle button must exist');
hintBtn.onclick({ stopPropagation() {} });

const jpAfter = overlay.querySelector('.k15-prompt-jp');
assert.strictEqual(jpAfter, jpBefore, '#540: toggling hint must not replace/rebuild the prompt DOM node');
assert.strictEqual(jpAfter.textContent, initialJp, '#540: toggling hint must keep exact same JP prompt');
const hintPanel = overlay.querySelector('.k15-hint-panel');
assert.ok(hintPanel, '#540: hint panel must open in place');

assert.ok(kDrillSrc.includes("closeBtn.textContent = '✕ とじる';"), '#540: close button label must be unified to ✕ とじる');

// 3. #541: Dictation entry must exist in both drawer (ほかの練習) and 追加で練習する with grade & duration
assert.ok(
  cardsSrc.includes("id: 'btnDrawerDictation'") &&
  cardsSrc.includes('1文ディクテーション') &&
  cardsSrc.includes('actions.openDictation(tg)'),
  '#541: drawer must expose explicit 1文ディクテーション entry with grade/duration'
);
assert.ok(
  homeSrc.includes('openDictation: (g) =>') &&
  homeSrc.includes('1文ディクテーション（${tg}級・約2〜3分）'),
  '#541/#552: 追加で練習する must expose 1文ディクテーション entry with unified duration'
);

console.log('PASS: phase-354-pattern-hint-and-dictation-entry-issue540-541');
