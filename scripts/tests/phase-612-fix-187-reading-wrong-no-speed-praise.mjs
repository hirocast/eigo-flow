import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root = process.cwd();
const rehSrc = fs.readFileSync(`${root}/js/eiken/app-exam-rehearsal.js`, 'utf8');
const recSrc = fs.readFileSync(`${root}/js/eiken/eiken-answer-recorder.js`, 'utf8');
const swSrc = fs.readFileSync(`${root}/sw.js`, 'utf8');
const appSrc = fs.readFileSync(`${root}/js/app.js`, 'utf8');

function makeEl(tag, attrs = {}, ...children) {
  const cls = new Set((attrs && attrs.class ? String(attrs.class) : '').split(/\s+/).filter(Boolean));
  const listeners = {};
  const node = {
    tagName: String(tag || 'DIV').toUpperCase(),
    id: (attrs && attrs.id) || '',
    className: (attrs && attrs.class) || '',
    style: {},
    isConnected: true,
    open: !!(attrs && attrs.open),
    hidden: false,
    children: [],
    parentNode: null,
    classList: {
      add: (...c) => c.forEach(x => cls.add(x)),
      remove: (...c) => c.forEach(x => cls.delete(x)),
      contains: (x) => cls.has(x),
      toggle: (x, f) => (f === undefined ? (cls.has(x) ? cls.delete(x) : cls.add(x)) : (f ? cls.add(x) : cls.delete(x)))
    },
    addEventListener(ev, fn) {
      if (!listeners[ev]) listeners[ev] = [];
      listeners[ev].push(fn);
    },
    click() {
      if (typeof this.onclick === 'function') this.onclick();
      for (const fn of (listeners.click || [])) fn();
    },
    appendChild(c) {
      if (c == null) return c;
      if (typeof c === 'string') this.children.push({ textContent: c, children: [] });
      else { c.parentNode = this; this.children.push(c); }
      return c;
    },
    insertBefore(c, ref) {
      if (c == null) return c;
      c.parentNode = this;
      const i = this.children.indexOf(ref);
      if (i >= 0) this.children.splice(i, 0, c);
      else this.children.unshift(c);
      return c;
    },
    get firstChild() { return this.children[0] || null; },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        if (!n || !n.children) return;
        for (const c of n.children) {
          if (sel.startsWith('.') && c.classList && c.classList.contains(sel.slice(1))) out.push(c);
          else if (sel.startsWith('#') && c.id === sel.slice(1)) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    },
    querySelector(sel) {
      if (sel.includes(' ')) {
        const [pSel, cSel] = sel.split(/\s+/);
        const p = this.querySelector(pSel);
        return p ? p.querySelector(cSel) : null;
      }
      return this.querySelectorAll(sel)[0] || null;
    },
    get textContent() {
      if (this._text !== undefined) return this._text;
      return this.children.map(c => c.textContent || '').join('');
    },
    set textContent(v) {
      this._text = String(v);
      this.children = [];
    }
  };
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (k !== 'class' && k !== 'id' && k !== 'style') node[k] = v;
    }
  }
  for (const c of children) if (c != null) node.appendChild(c);
  return node;
}

function runReadingCase({ elapsedMs, isOk, useIdk = false }) {
  let fakeNow = 1000000;
  const body = makeEl('div', { id: 'ekPlayBody' });
  const passageText = Array.from({ length: 100 }, (_, i) => `word${i}`).join(' ');
  const passageEl = makeEl('div', { class: 'ek-passage' }, passageText);
  const choiceBtn = makeEl('button', { class: 'ek-choice' }, '1. Option A');
  body.appendChild(passageEl);
  body.appendChild(choiceBtn);

  const ks = { readingWpmBest: {} };
  const app = {
    ekGrade: '3',
    EIKEN_EXAM_DATA: { '5': { order: [] }, '4': { order: [] }, '3': { order: [] } },
    EK: {
      kind: 'part', grade: '3', idx: 0, answered: false,
      queue: [{ id: 'er3_test_1', _part: 'reading', passageId: 'p1', passage: passageText, q: 'Q?', opts: ['A', 'B'], ans: 0, exp: 'exp' }]
    },
    wrapFn: (name, fn) => { if (name === 'loadEikenQuestion') wrappedLoad = fn(wrappedLoad); },
    $: (id) => (id === 'ekPlayBody' ? body : body.querySelector('#' + id)),
    el: makeEl,
    sfx: { tap() {} },
    soundAllowed: () => true,
    kmState: () => ks,
    saveData() {},
    stopEikenTimer() {},
    ekWeakMap: () => ({}),
    ekGradeLabel: (g) => `${g}級`,
    p98GetStdTimeMs: () => 60000
  };
  let wrappedLoad = () => {};
  const ctx = {
    window: { EIGO_FLOW_EIKEN_EXTRA: {} },
    document: { getElementById: app.$, querySelectorAll: () => [] },
    Date: { now: () => fakeNow },
    setInterval: () => 1,
    clearInterval() {},
    setTimeout: () => 1,
    clearTimeout() {},
    console, Math, Number, Array, Object, Set, String, RegExp
  };
  ctx.globalThis = ctx;
  vm.runInNewContext(rehSrc, ctx);
  ctx.window.EigoFlowExamRehearsal.create(app);
  wrappedLoad();

  fakeNow += elapsedMs;
  if (useIdk) {
    app.EK._p612LastOk = false;
    ctx.window._p458FreezeTargetGauge(false);
  } else {
    choiceBtn.classList.add(isOk ? 'ok' : 'ng');
    app.EK._p612LastOk = isOk;
    ctx.window._p458FreezeTargetGauge(isOk);
    choiceBtn.click();
  }
  return {
    gaugeText: body.querySelector('#p441TargetGauge .p441-tg-label').textContent,
    wpmText: body.querySelector('#p37WpmStatus').textContent,
    bestWpm: ks.readingWpmBest['3']
  };
}

// 1. Wrong answer within fast time (10s): must NOT praise speed or record best WPM
const wrongFast = runReadingCase({ elapsedMs: 10000, isOk: false });
assert.ok(!/クリア|目安より速い|目標/.test(wrongFast.gaugeText), `wrong answer gauge praised speed: ${wrongFast.gaugeText}`);
assert.ok(!/クリア|達成|じっくり読めた/.test(wrongFast.wpmText), `wrong answer wpm praised speed: ${wrongFast.wpmText}`);
assert.match(wrongFast.wpmText, /不正解のため読解速度は記録対象外/, `wrong answer wpm should note excluded: ${wrongFast.wpmText}`);
assert.equal(wrongFast.bestWpm, undefined, 'wrong answer must not update readingWpmBest');

// 2. IDK answer: must NOT praise speed
const idkCase = runReadingCase({ elapsedMs: 8000, isOk: false, useIdk: true });
assert.ok(!/クリア|達成/.test(idkCase.gaugeText), `IDK gauge praised speed: ${idkCase.gaugeText}`);

// 3. Correct answer + unrealistically fast pace (5s -> 1200 WPM > 300): gauge must not contradict 測定対象外
const fastUnrealistic = runReadingCase({ elapsedMs: 5000, isOk: true });
assert.match(fastUnrealistic.wpmText, /測定対象外/, `unrealistic pace should say 測定対象外: ${fastUnrealistic.wpmText}`);
assert.ok(!/クリア/.test(fastUnrealistic.gaugeText), `unrealistic pace gauge must not contradict 測定対象外: ${fastUnrealistic.gaugeText}`);
assert.equal(fastUnrealistic.bestWpm, undefined, 'unrealistic pace must not update readingWpmBest');

// 4. Correct answer + realistic fast pace (45s -> 133 WPM >= 100): praises & records best WPM
const okFast = runReadingCase({ elapsedMs: 45000, isOk: true });
assert.match(okFast.gaugeText, /本番60秒クリア！/, `correct fast gauge should praise: ${okFast.gaugeText}`);
assert.match(okFast.wpmText, /本番目標クリア！/, `correct fast wpm should praise: ${okFast.wpmText}`);
assert.ok(okFast.bestWpm >= 100, `correct fast answer should record readingWpmBest: ${okFast.bestWpm}`);

// 5. Recorder passes !!isOk to _p458FreezeTargetGauge & version synced >= v550
assert.ok(recSrc.includes('_p458FreezeTargetGauge(!!isOk)'), 'recorder must pass !!isOk to _p458FreezeTargetGauge');
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1]);
assert.ok(swVer >= 550 && swVer === appVer, `version mismatch: sw=v${swVer}, app=v${appVer}`);

console.log('phase-612-fix-187-reading-wrong-no-speed-praise: OK');
