// Phase 437 behavioral regression test for logs#15, logs#16, logs#17
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

// 1. #15: readonly mode suppresses save copy, disables persist & Google Sign-In, guards ekPassedMap
{
  const dbgSrc = read('js/core/debug-tools.js');
  const homeBindSrc = read('js/home/app-home-bind.js');
  const finishSrc = read('js/eiken/app-eiken-finish.js');

  assert.match(homeBindSrc, /isRo15\s*=\s*typeof window !== 'undefined' && !!window\.__EIGO_FLOW_READONLY__/, 'applySettingsUI must respect readonly flag');
  assert.match(homeBindSrc, /\$\('setPersist'\)\.disabled\s*=\s*isRo15/, 'setPersist must be disabled in readonly');
  assert.match(finishSrc, /if\s*\(!isRo743\s*&&\s*isPerfect\s*&&\s*app\.EK\.kind === 'part'\)/, 'ekPassedMap updates must be guarded under readonly');

  // Behavioral check of debug-tools syncModalReadonlyBanners
  const appended = [];
  const fbBtn = {
    disabled: false,
    attrs: {},
    setAttribute(k, v) { this.attrs[k] = v; },
    parentElement: {
      querySelector: () => null,
      appendChild: (n) => appended.push(n)
    }
  };
  const persistChk = {
    checked: true,
    disabled: false,
    parentElement: {
      querySelector: () => null,
      appendChild: (n) => appended.push(n)
    }
  };
  const fakeDoc = {
    querySelectorAll: () => [],
    getElementById: (id) => (id === 'btnFbSignIn' ? fbBtn : (id === 'setPersist' ? persistChk : null)),
    createElement: () => ({ className: '', style: { cssText: '' }, textContent: '' })
  };
  const sandbox = { window: { __EIGO_FLOW_READONLY__: true, location: { search: '?readonly=1' } }, URLSearchParams };
  sandbox.window = sandbox;
  sandbox.__EIGO_FLOW_READONLY__ = true;
  sandbox.location = { search: '?readonly=1' };
  vm.runInNewContext(dbgSrc, sandbox);
  sandbox.EigoFlowDebugTools.syncModalReadonlyBanners(fakeDoc);
  assert.equal(persistChk.checked, false, 'setPersist must be unchecked under readonly');
  assert.equal(persistChk.disabled, true, 'setPersist must be disabled under readonly');
  assert.equal(fbBtn.disabled, true, 'btnFbSignIn must be disabled under readonly');
  assert.ok(appended.some(n => /確認モードでは使えません/.test(n.textContent)), 'Google Sign-In must show readonly note');
}

// 2. #16: Reward gallery never claims 144 complete when total===0, and settings distinguishes ごほうび図鑑 vs 街の図鑑
{
  const kfSrc = read('js/vocab/app-kotoba-flow.js');
  const dlgSrc = read('js/home/app-dialogs.js');
  const htmlSrc = read('index.html');

  assert.match(kfSrc, /function getKfRaster\(\)/, 'app-kotoba-flow must resolve pixel-art dynamically via getKfRaster()');
  assert.match(kfSrc, /if\s*\(totalArts <= 0\)/, 'gallery must guard totalArts <= 0 and never display complete message');
  assert.match(kfSrc, /fallback_art/, 'kfPickStageArt must return safe fallback when raster is empty');
  assert.match(dlgSrc, /ごほうび図鑑.*144種/, 'settings table must label ごほうび図鑑 with /144 denominator');
  assert.match(dlgSrc, /街の図鑑 \$\{alb\}\/\$\{ALL_MISSIONS\.length\}/, 'settings table must distinguish 街の図鑑');
  assert.match(htmlSrc, /<th>ごほうび図鑑 \/ 街<\/th>/, 'settings table header must distinguish both galleries');
}

// 3. #17: Vocab sprint has unseen preview, persistent Idk button, manual next on miss, readonly guard
{
  const sprintSrc = read('js/vocab/vocab-sprint.js');
  assert.match(sprintSrc, /p17-sprint-preview-go/, 'unseen words in vocab sprint must show preview step first');
  assert.match(sprintSrc, /p17-sprint-idk-btn/, 'vocab sprint must show persistent 分からない button');
  assert.match(sprintSrc, /p17-sprint-next-btn/, 'vocab sprint must wait for manual 次の語へ on miss/idk');
  assert.match(sprintSrc, /if\s*\(passed\)\s*\{\s*nextTimerId\s*=\s*setTimeout\(advanceNext/, 'auto-advance must only run on passed answers, never on miss');
  assert.match(sprintSrc, /if\s*\(!isRo\)\s*\{\s*p104RecordFsrs/, 'vocab sprint must skip FSRS/touch writes under readonly');
}

console.log('PASS phase-437-fix-15-16-17');
