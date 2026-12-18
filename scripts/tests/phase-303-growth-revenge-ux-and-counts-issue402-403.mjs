import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

// 1. Verify buildEikenMistakeLogEntry never leaks it.exp into ja and stores exp separately (#402)
{
  const src = fs.readFileSync(path.join(repoRoot, 'js/eiken/app-eiken-study.js'), 'utf8');
  const sz = fs.statSync(path.join(repoRoot, 'js/eiken/app-eiken-study.js')).size;
  assert.ok(sz < 81920, `app-eiken-study.js must stay < 80KB (${sz} B)`);
  const sb = { window: null, globalThis: null };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(src, sb);
  const fn = sb.EigoFlowEikenStudy && sb.EigoFlowEikenStudy.buildEikenMistakeLogEntry;
  assert.equal(typeof fn, 'function', 'buildEikenMistakeLogEntry must be exported');

  // Listening item without q/ja, only script + exp
  const listenEntry = fn({
    id: 'el5_66',
    _part: 'listening',
    script: 'A: How old are you?\nB: I am ten years old.',
    opts: ['I am ten.', 'I like dogs.', 'Yes, I do.', 'At school.'],
    ans: 0,
    exp: '年齢を聞かれているので I am ten. が正解です。'
  }, '5', 'I like dogs.');
  assert.ok(!listenEntry.ja.includes('が正解'), `ja must not leak exp: ${listenEntry.ja}`);
  assert.equal(listenEntry.ja, 'A: How old are you?');
  assert.equal(listenEntry.exp, '年齢を聞かれているので I am ten. が正解です。');

  // Item with neither q, ja, nor script -> must still not leak exp
  const fallbackEntry = fn({
    id: 'ev5_99',
    _part: 'vocab',
    opts: ['play', 'plays', 'playing', 'played'],
    ans: 1,
    exp: '三人称単数現在なので plays が正解です。'
  }, '5', 'play');
  assert.ok(!fallbackEntry.ja.includes('が正解'), `fallback ja must not leak exp: ${fallbackEntry.ja}`);
  assert.ok(fallbackEntry.exp.includes('plays が正解'), 'exp must be stored separately');
}

// 2. Verify app-fluency-growth.js behavioral flow for #402 (4-choice + mask legacy exp + idk) & #403 (result screen stays + dailyHistory & dailyPrintHistory increment)
{
  const src = (fs.readFileSync(path.join(repoRoot, 'js/fluency/app-fluency-growth.js'), 'utf8') + '\n' + fs.readFileSync(path.join(repoRoot, 'js/fluency/fluency-weak-box.js'), 'utf8'));
  const sz = fs.statSync(path.join(repoRoot, 'js/fluency/app-fluency-growth.js')).size;
  assert.ok(sz < 81920, `app-fluency-growth.js must stay < 80KB (${sz} B)`);

  // Static safety checks
  assert.ok(!src.includes('setTimeout(app.renderGrowthHub, 250)'), 'Must not wipe completion screen with 250ms setTimeout');
  assert.ok(src.includes('p303-revenge-result'), 'Must render persistent completion result card');
  assert.ok(src.includes('結果を見る →'), 'Last question must show 結果を見る →');
  assert.ok(src.includes('❓ 分からない（答えを見る）'), 'Must provide 分からない button');
  assert.ok(src.includes('dailyPrintHistory'), 'Must increment dailyPrintHistory on completion');

  // Minimal DOM mock to run p6RenderCustomWeakBox end-to-end
  function makeEl(tag, attrs, ...children) {
    const node = {
      tagName: String(tag).toUpperCase(),
      className: (attrs && attrs.class) || '',
      style: {},
      hidden: !!(attrs && attrs.hidden),
      disabled: false,
      value: '',
      children: [],
      textContent: '',
      onclick: (attrs && attrs.onclick) || null,
      replaceChildren(...items) {
        this.children = [];
        items.flat().forEach((c) => { if (c != null) this.appendChild(c); });
      },
      appendChild(c) {
        if (typeof c === 'string' || typeof c === 'number') {
          this.textContent += String(c);
        } else if (c) {
          this.children.push(c);
        }
        return c;
      },
      append(...items) { items.forEach((c) => this.appendChild(c)); },
      focus() {}
    };
    children.flat().forEach((c) => { if (c != null) node.appendChild(c); });
    return node;
  }
  function findAll(root, pred, out = []) {
    if (!root || typeof root !== 'object') return out;
    if (pred(root)) out.push(root);
    (root.children || []).forEach((c) => findAll(c, pred, out));
    return out;
  }
  function allText(root) {
    if (!root) return '';
    if (typeof root === 'string') return root;
    return (root.textContent || '') + ' ' + (root.children || []).map(allText).join(' ');
  }

  const customWrap = makeEl('div', { id: 'p6CustomWrap' });
  const ks = {
    targetGrade: '5',
    dailyHistory: {},
    dailyPrintHistory: {},
    mistakeLogs: [
      {
        mode: 'eiken_vocab',
        unitId: 'ev5_test1',
        grade: '5',
        ja: '三人称単数現在なので plays が正解です。',
        target: 'plays',
        userAns: 'play'
      },
      {
        mode: 'kumon',
        unitId: 'u1',
        grade: '5',
        ja: '主語が複数なので are が正解です。',
        target: 'We are students.',
        userAns: 'We is students.'
      }
    ]
  };
  let saveCalls = 0;
  let growthRenderCalls = 0;
  const appMock = {
    $: (id) => (id === 'p6CustomWrap' ? customWrap : null),
    el: makeEl,
    svgEl: makeEl,
    getLocalDateStr: () => '2026-12-17',
    getTodayStr: () => '2026-12-17',
    sfx: { tap() {}, ok() {}, nudge() {} },
    saveData: () => { saveCalls++; },
    soundAllowed: () => false,
    speakNow: () => {},
    pickEnVoice: () => null,
    evaluatePronunciation: () => ({}),
    startMicCapture: () => {},
    toast: () => {},
    showView: () => {},
    kmState: () => ks,
    kmGoalProgress: () => ({}),
    kmIsUnitMastered: () => false,
    kmGetDueItems: () => [],
    KUMON_UNITS: [],
    ekWeakMap: () => ({}),
    startPlay: () => {},
    openKotobaFlow: () => {},
    openTenseMaster: () => {},
    openEikenMenuForTargetGrade: () => {},
    SpeechRecAPI: null,
    data: { stats: { todayDate: '2026-12-17', todayCount: 0, totalAnswered: 0 } },
    EIKEN_EXAM_DATA: {
      '5': {
        vocab: [
          {
            id: 'ev5_test1',
            q: 'He (   ) soccer every day.',
            opts: ['play', 'plays', 'playing', 'played'],
            ans: 1,
            exp: '三人称単数現在なので plays が正解です。',
            full: 'He plays soccer every day.'
          }
        ],
        order: [],
        listening: [],
        reading: [],
        carelessDrill: []
      }
    },
    renderGrowthHub: () => { growthRenderCalls++; },
    wrapFn(name, factory) {
      const orig = this[name] || (() => {});
      this[name] = factory(orig);
    }
  };

  const sb = {
    window: null,
    globalThis: null,
    document: { querySelector: () => null, querySelectorAll: () => [] },
    setTimeout: () => { throw new Error('setTimeout must not be scheduled on revenge completion'); },
    console
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(src, sb);
  sb.EigoFlowFluencyGrowth.create(appMock);

  // Trigger wrapped renderGrowthHub to mount customWrap
  appMock.renderGrowthHub();
  const startBtn = findAll(customWrap, (n) => n.tagName === 'BUTTON' && n.textContent.includes('リベンジ開始'))[0];
  assert.ok(startBtn, 'Start button must render');
  startBtn.onclick();

  // Q1: 4-choice Eiken item -> must show real question, NOT explanation, and 4 options + idk
  const q1Text = allText(customWrap);
  assert.ok(q1Text.includes('He (   ) soccer every day.'), `Q1 must show real prompt: ${q1Text}`);
  assert.ok(!q1Text.includes('三人称単数現在なので'), 'Q1 must not leak explanation before answer');
  const q1Opts = findAll(customWrap, (n) => n.className.includes('p303-revenge-opt'));
  assert.equal(q1Opts.length, 4, 'Q1 must render 4 choice buttons');
  q1Opts[1].onclick(); // pick correct 'plays'
  assert.equal(ks.dailyHistory['2026-12-17'], 1, 'Q1 must increment dailyHistory to 1');

  // Advance to Q2
  const nextBtn1 = findAll(customWrap, (n) => n.tagName === 'BUTTON' && !n.hidden && n.textContent.includes('次の弱点問題へ'))[0];
  assert.ok(nextBtn1, 'Next button must appear after Q1');
  nextBtn1.onclick();

  // Q2: Legacy explanation leak in input mode -> must be masked before answer
  const q2Text = allText(customWrap);
  assert.ok(!q2Text.includes('主語が複数なので are が正解です'), 'Q2 must mask leaked explanation before answer');
  const idkBtn2 = findAll(customWrap, (n) => n.className.includes('p303-revenge-idk'))[0];
  assert.ok(idkBtn2, 'Q2 must have 分からない button');
  idkBtn2.onclick();
  assert.equal(ks.dailyHistory['2026-12-17'], 2, 'Q2 must increment dailyHistory to 2');

  // Final next button must read 結果を見る →
  const finishBtn = findAll(customWrap, (n) => n.tagName === 'BUTTON' && !n.hidden && n.textContent.includes('結果を見る →'))[0];
  assert.ok(finishBtn, 'Final question button must say 結果を見る →');
  finishBtn.onclick();

  // Completion result screen must stay visible and increment dailyPrintHistory by +1
  const resCard = findAll(customWrap, (n) => n.className.includes('p303-revenge-result'))[0];
  assert.ok(resCard, 'Completion result card must stay visible');
  const resText = allText(resCard);
  assert.ok(resText.includes('1/2問 正解'), `Result card must show score: ${resText}`);
  assert.ok(resText.includes('+2問 ／ プリント +1枚'), `Result card must show today delta: ${resText}`);
  assert.equal(ks.dailyPrintHistory['2026-12-17'], 1, 'Completion must increment dailyPrintHistory to 1');
  assert.equal(appMock.data.stats.todayCount, 2, 'stats.todayCount must sync to 2');
  assert.ok(saveCalls >= 3, 'saveData must be called on answers and completion');
}

console.log('PASS phase-303-growth-revenge-ux-and-counts-issue402-403.mjs');
