import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 558, `version must be >= 558 (got ${swVer})`);

// 1. Behavioral VM test: Grade 5 47-word passage pace conversion consistency
function makeEl(tag, attrs = {}, ...kids) {
  const n = {
    tagName: String(tag).toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    children: [],
    style: {},
    hidden: false,
    textContent: '',
    classList: {
      _s: new Set(String(attrs.class || '').split(/\s+/).filter(Boolean)),
      add(c) { this._s.add(c); },
      remove(c) { this._s.delete(c); },
      contains(c) { return this._s.has(c); }
    },
    append(...xs) {
      for (const x of xs.flat()) {
        if (x == null) continue;
        if (typeof x === 'string' || typeof x === 'number') this.textContent += String(x);
        else { this.children.push(x); this.textContent += x.textContent || ''; }
      }
    },
    appendChild(x) { this.append(x); return x; },
    insertBefore(x) { this.children.unshift(x); return x; },
    addEventListener() {},
    setAttribute(k, v) { this[k] = v; },
    querySelector(sel) {
      const wantId = sel.startsWith('#') ? sel.slice(1) : null;
      const wantCls = sel.startsWith('.') ? sel.slice(1) : null;
      const walk = (node) => {
        for (const ch of node.children || []) {
          if (wantId && ch.id === wantId) return ch;
          if (wantCls && ch.classList?.contains(wantCls)) return ch;
          const sub = walk(ch);
          if (sub) return sub;
        }
        return null;
      };
      return walk(this);
    },
    querySelectorAll() { return []; }
  };
  n.append(...kids);
  return n;
}

const ctx = {
  window: {},
  globalThis: {},
  Date,
  Math,
  setInterval: () => 1,
  clearInterval: () => {},
  document: { getElementById: () => null }
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('js/eiken/app-exam-rehearsal.js', 'utf8'), ctx);

const body = makeEl('div', { id: 'ekPlayBody' });
const passage47 = Array.from({ length: 47 }, (_, i) => 'word' + (i + 1)).join(' ') + '.';
const q = { id: 'er5_1a', _part: 'reading', passageId: 'er5_1', passageTitle: 'City Library News', passage: passage47, opts: ['A', 'B'], ans: 0 };
let wrappedLoad = () => {};
ctx.window.EigoFlowExamRehearsal.create({
  EK: { kind: 'part', partKey: 'reading', grade: '5', idx: 0, answered: false, queue: [q] },
  p98GetStdTimeMs: () => 45000,
  wrapFn: (name, fn) => { if (name === 'loadEikenQuestion') wrappedLoad = fn(wrappedLoad); },
  $: (id) => (id === 'ekPlayBody' ? body : body.querySelector('#' + id)),
  el: makeEl,
  sfx: { tap: () => {} },
  soundAllowed: () => true,
  kmState: () => ({}),
  saveData: () => {}
});
wrappedLoad();
const wpmText = body.querySelector('#p37WpmStatus').textContent;
assert.ok(wpmText.includes('本文 47語'), `expected 47 words, got: ${wpmText}`);
assert.ok(wpmText.includes('ゆったり約71秒（1分あたり約40語）'), `relaxed pace must match 47w/71s=40wpm, got: ${wpmText}`);
assert.ok(wpmText.includes('本番約47秒（目安ペース：1分あたり約60語）'), `practical pace must match 47w/47s=60wpm, got: ${wpmText}`);

// 2. Single proceed button in reading prep (right-panel duplicate removed)
const runSrc = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const slashSrc = fs.readFileSync('js/vocab/reading-slash-flow.js', 'utf8');
assert.ok(!runSrc.includes('p527-reveal-q-btn'), 'duplicate right-panel proceed button p527-reveal-q-btn must be removed');
assert.ok(!runSrc.includes('予習を終えて長文と設問を見る'), 'duplicate right-panel button label must be removed');
assert.ok(slashSrc.includes('p527-prep-done-btn') && slashSrc.includes('📖 予習を終えて本文・設問へ進む →'), 'single bottom proceed button must remain in reading-slash-flow.js');

console.log('phase-621-reading-prep-pace-and-single-cta: ALL PASS');
