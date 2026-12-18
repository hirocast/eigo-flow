import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const uiSrc = fs.readFileSync('js/eiken/exam-date-ui.js', 'utf8');
const focusSrc = fs.readFileSync('js/home/app-focus-home.js', 'utf8');
const htmlSrc = fs.readFileSync('index.html', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 1. No native confirm()/alert()
assert.ok(!/\b(?:confirm|alert)\s*\(/.test(uiSrc), 'exam-date-ui.js must not use confirm()/alert()');
assert.ok(htmlSrc.includes('./js/eiken/exam-date-ui.js'), 'index.html must load js/eiken/exam-date-ui.js');
assert.ok(swSrc.includes('./js/eiken/exam-date-ui.js'), 'sw.js must precache js/eiken/exam-date-ui.js');
assert.ok(focusSrc.includes('EigoFlowExamDateUi.buildControl'), 'app-focus-home.js must delegate exam date UI to EigoFlowExamDateUi');

// 2. Load both EigoFlowExamDate and EigoFlowExamDateUi in VM
const sandbox = { window: {} };
sandbox.globalThis = sandbox;
vm.runInNewContext(focusSrc, sandbox);
vm.runInNewContext(uiSrc, sandbox);

const ui = sandbox.window.EigoFlowExamDateUi;
assert.ok(ui && typeof ui.buildControl === 'function', 'EigoFlowExamDateUi must be exported');

// 3. Japanese date formatting
assert.equal(ui.formatExamDateJp('2027-01-15'), '2027年1月15日');
assert.equal(ui.formatExamDateJp('2027-01-02'), '2027年1月2日');

// 4. Input validation (empty / invalid / past / valid)
const now = new Date(2026, 11, 17, 10, 0, 0); // 2026-12-17
const vEmpty = ui.validateExamDateInput('', now);
assert.equal(vEmpty.ok, false);
assert.equal(vEmpty.reason, 'empty');

const vBad = ui.validateExamDateInput('0002-01-15', now);
assert.equal(vBad.ok, false);
assert.equal(vBad.reason, 'invalid');

const vPast = ui.validateExamDateInput('2026-10-01', now);
assert.equal(vPast.ok, false);
assert.equal(vPast.reason, 'past');
assert.equal(vPast.inputJp, '2026年10月1日');

const vOk = ui.validateExamDateInput('2027-01-02', now);
assert.equal(vOk.ok, true);
assert.equal(vOk.examDateStr, '2027-01-02');
assert.equal(vOk.jpLabel, '2027年1月2日');
assert.equal(vOk.daysLeft, 16);

// 5. Before/after quota preview
const mockReversePlan = { totalPrintsRemaining: 837, newPrintsRemaining: 400, dueTodayPrints: 0 };
const p15 = ui.previewDailyGoalForExamDate('2027-01-15', mockReversePlan, 5, now);
assert.equal(p15.daysLeft, 29);
assert.equal(p15.reverseActive, true);
assert.equal(p15.dailyGoal, 31); // ceil(837 / (29 - 2)) = ceil(837/27) = 31

const p02 = ui.previewDailyGoalForExamDate('2027-01-02', mockReversePlan, 5, now);
assert.equal(p02.daysLeft, 16);
assert.equal(p02.reverseActive, true);
assert.equal(p02.dailyGoal, 60); // ceil(837 / (16 - 2)) = ceil(837/14) = 60

const p01 = ui.previewDailyGoalForExamDate('2027-01-01', mockReversePlan, 5, now);
assert.equal(p01.reverseActive, false); // ceil(837/13) = 65 > 60 -> falls back to 5
assert.equal(p01.dailyGoal, 5);
assert.ok(p01.rawDaily > 60);

// 6. DOM interaction simulation: no mid-typing save, inline confirm, cancel, apply, fallback
function makeEl(tag, attrs, ...children) {
  const node = {
    tag,
    attrs: attrs || {},
    children: [],
    hidden: !!(attrs && attrs.hidden),
    id: (attrs && attrs.id) || '',
    value: (attrs && attrs.value) || '',
    _innerHTML: '',
    set innerHTML(v) { this._innerHTML = v; if (v === '') this.children = []; },
    get innerHTML() { return this._innerHTML; },
    append(...items) {
      for (const it of items) {
        if (it !== null && it !== undefined && it !== false) this.children.push(it);
      }
    }
  };
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (k.startsWith('on')) node[k] = v;
    }
  }
  node.append(...children);
  return node;
}

function findById(root, id) {
  if (!root || typeof root !== 'object') return null;
  if (root.id === id) return root;
  for (const ch of root.children || []) {
    const found = findById(ch, id);
    if (found) return found;
  }
  return null;
}

function collectText(root) {
  if (typeof root === 'string') return root;
  if (!root || typeof root !== 'object') return '';
  return (root.children || []).map(collectText).join(' ');
}

const applied = [];
const ctrl = ui.buildControl({
  el: makeEl,
  sfx: { tap: () => {} },
  toast: () => {},
  examDateStr: '2027-01-15',
  examCountdown: { isPast: false },
  defaultExamDate: '2027-01-15',
  todayGoal: 31,
  fallbackGoal: 5,
  reversePlan: mockReversePlan,
  inputId: 'p228ExamDateInput',
  resetBtnId: 'btnP228ResetExamDate',
  onApplyDate: (nextDate, msg) => applied.push({ nextDate, msg })
});

const jpLabel = findById(ctrl, 'p279ExamDateJpLabel');
const hint = findById(ctrl, 'p279ExamDateHint');
const inp = findById(ctrl, 'p228ExamDateInput');
const box = findById(ctrl, 'p279ExamDateConfirmBox');
assert.equal(collectText(jpLabel), '2027年1月15日');
assert.ok(collectText(hint).includes('今日の目安枚数が逆算で変わります'));
assert.equal(box.hidden, true);

// Mid-typing change -> MUST NOT save
inp.value = '2027-01-02';
inp.oninput({ target: inp });
assert.equal(applied.length, 0, 'mid-typing oninput must NOT save exam date');
inp.onchange({ target: inp });
assert.equal(applied.length, 0, 'onchange without confirm must NOT save exam date');
assert.equal(box.hidden, false, 'inline confirmation box must appear');
assert.ok(collectText(box).includes('2027年1月2日'), 'confirm box must show Japanese date');
assert.ok(collectText(box).includes('今日の目安: 31枚 → '), 'confirm box must show before/after daily goal');

// Cancel restores original input value and does not save
const cancelBtn = findById(box, 'btnP279ExamDateCancel');
assert.ok(cancelBtn, 'cancel button must exist');
cancelBtn.onclick();
assert.equal(applied.length, 0);
assert.equal(inp.value, '2027-01-15');
assert.equal(box.hidden, true);

// Re-enter valid date and click apply -> saves once
inp.value = '2027-01-02';
inp.onchange({ target: inp });
const applyBtn = findById(box, 'btnP279ExamDateApply');
assert.ok(applyBtn, 'apply button must exist');
applyBtn.onclick();
assert.equal(applied.length, 1);
assert.equal(applied[0].nextDate, '2027-01-02');
assert.ok(applied[0].msg.includes('2027年1月2日'));

// Invalid/past input -> shows fallback button and accurate toast
inp.value = '2020-01-01';
inp.onchange({ target: inp });
const fbBtn = findById(box, 'btnP279ExamDateFallback');
assert.ok(fbBtn, 'fallback button must exist for past/invalid input');
fbBtn.onclick();
assert.equal(applied.length, 2);
assert.equal(applied[1].nextDate, '2027-01-15');
assert.ok(applied[1].msg.includes('2027年1月15日') && applied[1].msg.includes('2027-01-15'));

// 7. Version parity (>= v225)
const swM = swSrc.match(/eigo-flow-v(\d+)/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && Number(swM[1]) >= 225 && swM[1] === appM[1], 'sw.js and js/app.js must match and be >= v225');

console.log('PASS: phase-279-exam-date-confirm-issue343');
