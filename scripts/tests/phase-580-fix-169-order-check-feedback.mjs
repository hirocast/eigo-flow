import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const swV = read('sw.js').match(/CACHE_NAME\s*=\s*'eigo-flow-v(\d+)'/)?.[1];
const appV = read('js/app.js').match(/window\.EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/)?.[1];
assert.ok(swV && appV && swV === appV && Number(swV) >= 521, `version mismatch or < 521: sw=${swV}, app=${appV}`);

const css = read('css/ux-polish.css');
assert.ok(css.includes('.ek-order-actions button:active:not(:disabled)'), 'active press feedback CSS missing');
assert.ok(css.includes('.ek-order-actions button.is-grading'), 'is-grading CSS missing');

function makeEl(tag, attrs = {}, ...kids) {
  const classes = new Set(String(attrs.class || '').split(/\s+/).filter(Boolean));
  const attrMap = {};
  const node = {
    tagName: tag.toUpperCase(),
    id: attrs.id || '',
    hidden: Boolean(attrs.hidden),
    disabled: Boolean(attrs.disabled),
    dataset: {},
    style: {},
    textContent: '',
    children: [],
    parentNode: null,
    classList: {
      add: (...cs) => cs.forEach((c) => classes.add(c)),
      remove: (...cs) => cs.forEach((c) => classes.delete(c)),
      contains: (c) => classes.has(c),
      toggle: (c, v) => (v ? classes.add(c) : classes.delete(c)),
    },
    get className() { return [...classes].join(' '); },
    set className(v) { classes.clear(); String(v || '').split(/\s+/).filter(Boolean).forEach((c) => classes.add(c)); },
    setAttribute(k, v) { attrMap[k] = String(v); if (k.startsWith('data-')) this.dataset[k.slice(5)] = String(v); },
    getAttribute(k) { return attrMap[k] ?? null; },
    removeAttribute(k) { delete attrMap[k]; },
    appendChild(c) { if (c && typeof c === 'object') { c.parentNode = this; this.children.push(c); } else if (c != null) { this.textContent += String(c); } return c; },
    append(...xs) { xs.forEach((x) => this.appendChild(x)); },
    replaceChildren(...xs) { this.children = []; this.textContent = ''; xs.forEach((x) => this.appendChild(x)); },
    insertBefore(c) { return this.appendChild(c); },
    insertAdjacentElement(_p, c) { return this.appendChild(c); },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        for (const c of n.children || []) {
          if (sel === 'button' && c.tagName === 'BUTTON') out.push(c);
          else if (sel.startsWith('.') && c.classList && c.classList.contains(sel.slice(1))) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
    click() { if (!this.disabled && typeof this.onclick === 'function') this.onclick(); },
    onclick: attrs.onclick || null,
  };
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('data-')) node.dataset[k.slice(5)] = String(v);
  }
  kids.flat().forEach((k) => { if (k != null && k !== false) node.appendChild(k); });
  return node;
}

const dom = {
  ekStageWrap: makeEl('div', { id: 'ekStageWrap' }),
  ekPartBadge: makeEl('span', { id: 'ekPartBadge' }),
  ekProgBadge: makeEl('span', { id: 'ekProgBadge' }),
  ekTimerBadge: makeEl('span', { id: 'ekTimerBadge' }),
  ekPrintNumBadge: makeEl('span', { id: 'ekPrintNumBadge' }),
  ekPlayBody: makeEl('div', { id: 'ekPlayBody' }),
  ekExplainBox: makeEl('div', { id: 'ekExplainBox', hidden: true }),
  ekNextStickyBar: makeEl('div', { id: 'ekNextStickyBar', hidden: true }),
  ekMockBanner: makeEl('div', { id: 'ekMockBanner', hidden: true }),
  ekMockFlagBtn: makeEl('button', { id: 'ekMockFlagBtn', hidden: true }),
  btnEkNext: makeEl('button', { id: 'btnEkNext' }),
  btnEkNextPrint: makeEl('button', { id: 'btnEkNextPrint' }),
};
const rafQueue = [];
const spoken = [];
let snapshotDuringGrade = null;

const item = { id: 'eo5_4', _part: 'order', ja: '一緒に公園へ行きましょう。', chunks: ["Let's", 'go', 'to', 'the park', 'together.'], ans: "Let's go to the park together.", exp: 'test' };
const app = {
  $: (id) => dom[id] || makeEl('div', { id }),
  el: (t, a, ...k) => makeEl(t, a || {}, ...k),
  sfx: { tap() {}, ok() {}, ng() {} },
  speakNow: (t) => { spoken.push(t); },
  soundAllowed: () => true,
  stopSpeech: () => {},
  saveData: () => {},
  toast: () => {},
  kmState: () => ({}),
  formatEkPartTitle: () => '語順整序',
  p90PrepareQuestion: (x) => x,
  p98GetStdTimeMs: () => 20000,
  finishEiken: () => {},
  DATA: { settings: { silentMode: false }, eiken: { mistakes: {}, stats: {} } },
  EK: {
    grade: '5', part: 'order', idx: 0, answered: false, ok: 0, wrong: 0,
    draftAnswers: {}, flags: {}, reviewLog: [], queue: [item],
  },
  recordEikenAnswer: () => {
    const btn = dom.ekPlayBody.querySelectorAll('button').find((b) => b.textContent.includes('判定中'));
    snapshotDuringGrade = btn ? {
      disabled: btn.disabled,
      hasGradingClass: btn.classList.contains('is-grading'),
      ariaBusy: btn.getAttribute('aria-busy'),
      text: btn.textContent,
    } : null;
    app.EK.answered = true;
  },
};

const ctx = vm.createContext({
  window: {},
  document: { getElementById: (id) => dom[id] || null, createElement: (t) => makeEl(t) },
  requestAnimationFrame: (fn) => { rafQueue.push(fn); },
  console, setTimeout, clearTimeout, Math,
});
ctx.window = ctx;
vm.runInContext(read('js/eiken/app-eiken-run.js'), ctx);
const runner = ctx.EigoFlowEikenRun.create(app);
runner.loadEikenQuestionBase();

const pool = dom.ekPlayBody.querySelector('.ek-order-pool');
const actions = dom.ekPlayBody.querySelector('.ek-order-actions');
const chipsByIdx = new Map(pool.children.map((b) => [Number(b.dataset.idx), b]));
// Wrong order first: swap index 0 and 1
chipsByIdx.get(1).click();
chipsByIdx.get(0).click();
for (let i = 2; i < item.chunks.length; i++) chipsByIdx.get(i).click();

spoken.length = 0;
const btnCheck = actions.children[0];
btnCheck.click();

assert.ok(snapshotDuringGrade, 'btnCheck must show ⏳ 判定中… before recordEikenAnswer runs');
assert.equal(snapshotDuringGrade.disabled, true, 'btnCheck must be disabled immediately');
assert.equal(snapshotDuringGrade.hasGradingClass, true, 'btnCheck must have is-grading class');
assert.equal(snapshotDuringGrade.ariaBusy, 'true', 'btnCheck must set aria-busy=true');
assert.equal(spoken.length, 0, 'speakNow must be deferred to next frame so grading paint is not blocked');
assert.equal(rafQueue.length, 1, 'requestAnimationFrame must queue speakNow');
rafQueue.shift()();
assert.equal(spoken.length, 1, 'deferred speakNow fires on next animation frame');
assert.equal(btnCheck.disabled, false, 'wrong answer re-enables btnCheck for fix mode');
assert.equal(btnCheck.classList.contains('is-grading'), false, 'is-grading cleared after grading');
assert.equal(btnCheck.textContent, '✔ 直しを確認');

console.log('PASS: phase-580-fix-169-order-check-feedback');
