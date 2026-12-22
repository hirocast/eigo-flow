import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const finSrc = fs.readFileSync('js/eiken/app-eiken-finish.js', 'utf8');
const homeSrc = fs.readFileSync('js/home/app-focus-home.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swV = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1]);
const appV = Number((appSrc.match(/v(6\d\d|[7-9]\d\d)/) || [])[1]);
assert.ok(swV >= 632 && swV === appV, `sw/app mismatch: sw=${swV} app=${appV}`);
assert.ok(homeSrc.includes('app.ekGrade = g;'), 'Home grade switcher must sync app.ekGrade');

function makeBtn(grade) {
  const handlers = [];
  return {
    dataset: { ekGrade: grade },
    addEventListener(ev, fn) { if (ev === 'click') handlers.push(fn); },
    click() { handlers.forEach(fn => fn()); }
  };
}
const gradeBtns = [makeBtn('5'), makeBtn('4'), makeBtn('3')];
const byId = {};
const makeStubEl = (id) => ({ id, hidden: false, disabled: false, textContent: '', addEventListener() {} });

const ks = { targetGrade: '3' };
const toasts = [];
let saveCalls = 0, menuCalls = 0, homeCalls = 0;

const box = {
  window: {},
  globalThis: {},
  document: {
    querySelectorAll(sel) { return sel === '[data-ek-grade]' ? gradeBtns : []; },
    getElementById(id) { return byId[id] || (byId[id] = makeStubEl(id)); },
    body: { appendChild() {} },
    activeElement: null,
    addEventListener() {}
  },
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  setInterval: () => 0,
  clearInterval() {},
  console
};
box.window = box;
box.globalThis = box;
vm.runInNewContext(finSrc, box);

const app = {
  ekGrade: '3',
  DATA: { settings: { homeTargetGrade: '3', sound: false } },
  $: (id) => byId[id] || (byId[id] = makeStubEl(id)),
  el: () => makeStubEl('div'),
  sfx: { tap() {}, ok() {}, ng() {} },
  toast: (msg) => toasts.push(msg),
  kmState: () => ks,
  saveData: () => { saveCalls++; },
  renderEikenMenu: () => { menuCalls++; },
  renderHome: () => { homeCalls++; },
  showView() {},
  stopEikenTimer() {},
  loadEikenQuestion() {},
  finishEikenSession() {}
};

const fin = box.EigoFlowEikenFinish.create(app);
fin.bindEikenEvents();

// Switch from 3 -> 4 via 形式選択 grade button
gradeBtns[1].click();
assert.equal(app.ekGrade, '4', 'app.ekGrade updated to 4');
assert.equal(ks.targetGrade, '4', 'kmState().targetGrade synced to 4');
assert.equal(app.DATA.settings.homeTargetGrade, '4', 'DATA.settings.homeTargetGrade synced to 4');
assert.equal(saveCalls, 1, 'saveData called');
assert.equal(menuCalls, 1, 'renderEikenMenu called');
assert.equal(homeCalls, 1, 'renderHome called to keep Home heading/numbers in sync');
assert.equal(toasts.length, 1, 'grade switch toast shown');
assert.ok(toasts[0].includes('英検4級に切り替えました'), `toast text mismatch: ${toasts[0]}`);

// Clicking already-active grade 4 should not fire duplicate toast
gradeBtns[1].click();
assert.equal(toasts.length, 1, 'no duplicate toast when clicking current grade');

console.log('PASS: phase-704-eiken-grade-sync-and-toast');
