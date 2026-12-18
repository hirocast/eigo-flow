import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// =========================================================================
// 1. #654: 間違えたまま次へ進めず、その場で直し直しを必須化（単語4択・リスニング・語順整序）
// =========================================================================
{
  const kfSrc = fs.readFileSync('js/vocab/app-kotoba-flow.js', 'utf8');
  assert.ok(kfSrc.includes('KF.needFixChoice = true;'), '#654: vocab 4-choice wrong answer must lock next until fixed');
  assert.ok(kfSrc.includes("$('btnKfNext').disabled = true;"), '#654: btnKfNext must be disabled on wrong 4-choice');
  assert.ok(kfSrc.includes('スキップして次へ（苦手に残す）'), '#654: vocab 4-choice must offer explicit secondary skip button');
  assert.ok(kfSrc.includes('if (KF.needFixChoice && opt.en === q.en)'), '#654: clicking correct choice must unlock btnKfNext');

  const runSrc = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
  assert.ok(runSrc.includes('let p654OrderFixMode = false;'), '#654: order questions must support in-place retry mode on wrong answer');
  assert.ok(runSrc.includes("btnReset.textContent = '↩️ 最初から並べ直す'"), '#654: order wrong answer must keep reset enabled for retry');
  assert.ok(runSrc.includes("btnCheck.textContent = '✔ 直しを確認'"), '#654/#779: order wrong answer must keep check button enabled for retry');
  assert.ok(runSrc.includes('if (app.EK._p654NeedFix && oi === it.ans)'), '#654: listening wrong answer must allow clicking correct option to unlock');
  assert.ok(runSrc.includes('c.disabled = isOk ? true : (ci !== it.ans)'), '#654: listening wrong answer must keep correct choice enabled');

  const studySrc = (fs.readFileSync('js/eiken/app-eiken-study.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8'));
  assert.ok(studySrc.includes("const needFix654 = !isOk && item && (item._part === 'listening' || item._part === 'order');"), '#654: listening & order wrong answers must lock btnEkNext');
  assert.ok(studySrc.includes("skipBtn.id = 'btnEkSkipFix';") && studySrc.includes('スキップして次へ（苦手に残す）'), '#654: listening & order must provide explicit secondary skip button');
  assert.ok(studySrc.includes('window._p654UnlockEkNext'), '#654: typing or selecting/reordering correct answer must unlock btnEkNext');
}

// =========================================================================
// 2. #655: 連動長文Step1完了画面でStep 2が唯一の主ボタンになる
// =========================================================================
{
  const svSrc = fs.readFileSync('js/vocab/study-vocab.js', 'utf8');
  assert.ok(svSrc.includes('var hasBridge655 = !!(bridgeBtn && !bridgeBtn.hidden);'), '#655: syncKfClearPanel must detect Step 2 bridge button');
  assert.ok(svSrc.includes("btnNextPrint.className = 'btn soft';"), '#655: mainline button must be demoted to secondary btn soft when Step 2 bridge is active');
  assert.ok(svSrc.includes('おすすめ本線へ（連動長文を終えてからでもOK）'), '#655: demoted mainline button must explain linked reading priority');
  assert.ok(svSrc.includes('連動長文 Step 1 クリア！このまま Step 2（カギ文法・構文）へ進もう！'), '#655: clear message must guide to Step 2 instead of mainline');
}

// =========================================================================
// 3. #656: 5級選択中の文法・時制マスターは5級範囲(現在形)で開始し、級タグを表示する
// =========================================================================
{
  const makeNode = (id = '', ds = {}, text = '') => ({
    id,
    dataset: { ...ds },
    textContent: text,
    innerHTML: '',
    hidden: false,
    style: {},
    children: [],
    classList: {
      _set: new Set(),
      toggle(c, on) { if (on) this._set.add(c); else this._set.delete(c); },
      contains(c) { return this._set.has(c); }
    },
    setAttribute() {},
    addEventListener() {},
    prepend(child) { this.children.unshift(child); }
  });

  const tenseBtns = [
    makeNode('', { tmTense: 'pres' }, '現在形'),
    makeNode('', { tmTense: 'pres_prog' }, '現在進行形'),
    makeNode('', { tmTense: 'past' }, '過去形'),
    makeNode('', { tmTense: 'future' }, '未来'),
    makeNode('', { tmTense: 'pres_perf' }, '✨ 現在完了'),
    makeNode('', { tmTense: 'pres_perf_prog' }, '現在完了進行形'),
    makeNode('', { tmTense: 'past_perf' }, '⏳ 過去完了')
  ];
  const ids = {
    tmProgBadge: makeNode('tmProgBadge'),
    tmTabTimeline: makeNode('tmTabTimeline'),
    tmTabQuiz: makeNode('tmTabQuiz'),
    tmTabPp: makeNode('tmTabPp'),
    tmTimelineSvg: makeNode('tmTimelineSvg'),
    tmCardLabel: makeNode('tmCardLabel'),
    tmEnLine: makeNode('tmEnLine'),
    tmJaLine: makeNode('tmJaLine'),
    tmPointBox: makeNode('tmPointBox')
  };
  const doc = {
    getElementById: (id) => ids[id] || null,
    createElement: () => {
      const n = makeNode();
      Object.defineProperty(n, 'id', {
        get() { return this._id || ''; },
        set(v) { this._id = v; if (v) ids[v] = this; }
      });
      return n;
    },
    querySelectorAll: (sel) => {
      if (sel === '[data-tm-tense]') return tenseBtns;
      return [];
    }
  };

  const ctx = vm.createContext({
    console,
    document: doc,
    EIGO_FLOW_FLUENCY_DATA: {
      TM_PP_LIST: [],
      TM_QUIZ_BANK: [],
      TM_SCENES: {
        key: {
          pres: { svg: 'repeat', label: '現在形', en: 'I lose my key.', ja: 'よくなくす', point: '習慣' },
          past: { svg: 'past_dot', label: '過去形', en: 'I lost my key.', ja: 'なくした', point: '過去' },
          pres_perf: { svg: 'pres_perf', label: '現在完了', en: 'I have lost my key.', ja: 'なくしてしまった', point: '完了' }
        }
      }
    }
  });
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.runInContext(fs.readFileSync('js/vocab/app-tense-master.js', 'utf8'), ctx, { filename: 'js/vocab/app-tense-master.js' });

  let curGrade = '5';
  const mod = ctx.EigoFlowTenseMaster.create({
    $: (id) => ids[id] || null,
    el: () => makeNode(),
    saveData: () => {},
    recordStudyActivity: () => {},
    sfx: { tap: () => {}, ok: () => {}, nudge: () => {} },
    stopSpeech: () => {},
    requestSpeak: () => {},
    showView: () => {},
    renderHome: () => {},
    kmRecordMistakeLog: () => {},
    kmState: () => ({ targetGrade: curGrade, tenseQuizDone: {} })
  });

  mod.openTenseMaster('timeline');
  assert.equal(ids.tmCardLabel.textContent, '現在形', '#656: Grade 5 must open Tense Master on present tense (5級範囲), not present perfect');
  assert.ok(tenseBtns[0].classList.contains('active'), '#656: pres pill must be active for Grade 5');
  assert.ok(!tenseBtns[4].classList.contains('active'), '#656: pres_perf pill must NOT be active initially for Grade 5');
  assert.ok(tenseBtns[0].textContent.includes('[5級]'), '#656: pres pill must show [5級] grade tag');
  assert.ok(tenseBtns[4].textContent.includes('[3級]'), '#656: pres_perf pill must show [3級] grade tag');
  assert.ok(tenseBtns[6].textContent.includes('[準2級]'), '#656: past_perf pill must show [準2級] grade tag');
  assert.ok(ids.tmGradeGuide && ids.tmGradeGuide.textContent.includes('今の目標：5級'), '#656: grade guide banner must clarify Grade 5 scope');

  curGrade = '3';
  mod.openTenseMaster('timeline');
  assert.equal(ids.tmCardLabel.textContent, '現在完了', '#656: Grade 3 should still open on present perfect');
}

console.log('phase-384-retry-lock-bridge-tense: PASS');
