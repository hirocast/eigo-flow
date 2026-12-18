import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const vocabPath = path.join(root, 'js', 'vocab/study-vocab.js');
const vocabSrc = fs.readFileSync(vocabPath, 'utf8');

// 1. File size & source invariants
const sizeKB = Buffer.byteLength(vocabSrc, 'utf8') / 1024;
assert.ok(sizeKB < 80, `js/vocab/study-vocab.js should stay under 80 KB (got ${sizeKB.toFixed(1)} KB)`);
assert.ok(vocabSrc.includes('alignKfClearMessageToMainline'), 'study-vocab.js must define alignKfClearMessageToMainline');

// 2. Behavioral mock DOM reproducing app.js finishKotobaFlowStage()
const observers = [];
class MockMutationObserver {
  constructor(cb) { this.cb = cb; }
  observe(target, opts) { observers.push({ target, opts, cb: this.cb }); }
}

const btnRow = {
  children: [],
  prepend(node) { this.children.unshift(node); }
};
const btnKfNextLevel = {
  id: 'btnKfNextLevel',
  hidden: false,
  className: 'btn primary',
  style: { background: 'linear-gradient(135deg,#f59e0b,#ea580c)', borderColor: '#d97706', color: '#fff' },
  textContent: '▶ Lv.2 日→英 4択 へ進む！',
  parentElement: btnRow
};
const kfClearMsg = {
  id: 'kfClearMsg',
  textContent: '最大コンボ 8 連続！次は Lv.2（Lv.2 日→英 4択）へステップアップしよう！'
};
const kfClear = {
  id: 'kfClear',
  hidden: true,
  dataset: {},
  querySelector() { return btnRow; }
};
const kfPlay = { id: 'kfPlay', hidden: false };
const createdEls = {};

const mockDocument = {
  readyState: 'complete',
  documentElement: { dataset: {} },
  getElementById(id) {
    if (id === 'kfClear') return kfClear;
    if (id === 'kfPlay') return kfPlay;
    if (id === 'kfClearMsg') return kfClearMsg;
    if (id === 'btnKfNextLevel') return btnKfNextLevel;
    return createdEls[id] || null;
  },
  createElement(tag) {
    const el = {
      tagName: tag.toUpperCase(),
      id: '',
      type: '',
      className: '',
      style: { cssText: '' },
      textContent: '',
      addEventListener() {}
    };
    return new Proxy(el, {
      set(target, prop, val) {
        target[prop] = val;
        if (prop === 'id' && val) createdEls[val] = target;
        return true;
      }
    });
  },
  addEventListener() {}
};

const sandbox = {
  window: null,
  globalThis: null,
  document: mockDocument,
  MutationObserver: MockMutationObserver,
  p116GetDailyPrintStats: () => ({ nextNum: 3, goal: 5, completed: false }),
  p116RunNextPrint: () => {},
  __eigoFlowRecordDailyPrintDone: () => {},
  localStorage: { getItem: () => null, setItem: () => {} },
  console,
  Date,
  Math,
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;

vm.runInNewContext(vocabSrc, sandbox, { filename: 'js/vocab/study-vocab.js' });

// Simulate finishKotobaFlowStage(): show #kfClear
kfPlay.hidden = true;
kfClear.hidden = false;
const clearObs = observers.find(o => o.target === kfClear);
assert.ok(clearObs, 'MutationObserver must be attached to #kfClear');
clearObs.cb();

// Assertions:
// A) Message aligns with mainline CTA and removes conflicting "次は Lv.2..." wording
assert.ok(kfClearMsg.textContent.includes('最大コンボ 8 連続！'), 'Combo achievement must be preserved');
assert.ok(kfClearMsg.textContent.includes('おすすめ本線'), `Message must align with mainline CTA (got: ${kfClearMsg.textContent})`);
assert.ok(!kfClearMsg.textContent.includes('へステップアップしよう'), 'Conflicting Lv.2 step-up message must be replaced');

// B) Mainline button is primary, Lv.2 button is demoted to soft secondary without competing orange gradient
const btnNextPrint = createdEls.btnKfNextPrint;
assert.ok(btnNextPrint && btnNextPrint.className === 'btn primary', 'Mainline CTA must remain the sole primary button');
assert.ok(btnNextPrint.textContent.includes('おすすめ本線'), 'Mainline CTA must show おすすめ本線');
assert.equal(btnKfNextLevel.className, 'btn soft', 'Secondary Lv.2 button must be demoted to btn soft');
assert.equal(btnKfNextLevel.style.background, '', 'Competing orange gradient must be cleared from secondary button');
assert.equal(btnKfNextLevel.textContent, 'Lv.2 日→英 4択 を続ける', 'Secondary Lv.2 button label should be calm and clear');

// C) Completed daily goal state also aligns cleanly
sandbox.p116GetDailyPrintStats = () => ({ nextNum: 5, goal: 5, completed: true });
kfClearMsg.textContent = '最大コンボ 10 連続！次は Lv.3（Lv.3 タイル並べ）へステップアップしよう！';
clearObs.cb();
assert.ok(kfClearMsg.textContent.includes('最大コンボ 10 連続！') && kfClearMsg.textContent.includes('おすすめ本線'), 'Completed-goal message must still align with mainline CTA');

console.log('phase-165-kf-clear-mainline-alignment: PASS');
