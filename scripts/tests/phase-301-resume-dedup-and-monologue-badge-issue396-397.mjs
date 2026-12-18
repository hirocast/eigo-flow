import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

// 1. #396: Answering final question (12/12) clears resume snapshot; resuming at 11/12 skips answered IDs and is idempotent
{
  const coreSrc = (fs.readFileSync(path.join(repoRoot, 'js/eiken/app-eiken-core.js'), 'utf8') + '\n' + fs.readFileSync(path.join(repoRoot, 'js/eiken/eiken-svg-scenes.js'), 'utf8'));
  const store = {};
  const els = {};
  const sb = {
    window: null,
    globalThis: null,
    console,
    Date,
    Math,
    localStorage: {
      getItem: (k) => store[k] || null,
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; }
    }
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(coreSrc, sb);

  const qList = Array.from({ length: 12 }, (_, i) => ({ id: 'q_' + (i + 1), q: 'Q' + (i + 1), opts: ['a', 'b'], ans: 0 }));
  const app = {
    ekGrade: '3',
    EK: {
      kind: 'part',
      grade: '3',
      partKey: 'listening',
      title: 'テスト12問',
      queue: qList,
      idx: 11,
      ok: 11,
      ng: 0,
      idkCount: 0,
      missed: [],
      answered: true,
      _p301AnsweredMap: Object.fromEntries(qList.map(x => [x.id, true]))
    },
    EIKEN_EXAM_DATA: { '3': { listening: qList } },
    $: (id) => els[id] || null,
    el: (t, p, ...c) => ({ tagName: t, props: p, children: c }),
    sfx: { tap() {}, ok() {} },
    toast() {},
    showView() {},
    saveData() {},
    kmState: () => ({ weak: {}, passed: {} }),
    ekScoreHistory: () => [],
    openEikenStage() {},
    applySettingsUI() {},
    p100RecordWeaknessLog() {},
    p104GetDueCountsByGrade: () => ({ total: 0 }),
    p105GetDueByPart: () => ({}),
    p148RecordSpeakingFinish() {},
    p228FilterQueueByMistakeMode: (q) => q
  };
  sb.EigoFlowEikenCore.create(app);

  // When idx === 11 AND answered === true (12/12 answered), savePartResume must clear snapshot instead of saving idx:11
  store['eigo_flow_ek_part_resume_v1'] = JSON.stringify({ queueIds: qList.map(x => x.id), idx: 11 });
  sb._p259.savePartResume();
  assert.equal(sb._p259.getResumeSnapshot(), null, 'Final question answered must clear resume snapshot');

  // When idx === 10 AND answered === true (11/12 answered), savePartResume must save idx:11 (1問残り), not idx:10
  app.EK.idx = 10;
  app.EK.answered = true;
  delete app.EK._p301AnsweredMap['q_12'];
  sb._p259.savePartResume();
  const snap = sb._p259.getResumeSnapshot();
  assert.ok(snap, '11/12 answered must retain resume snapshot');
  assert.equal(snap.idx, 11, '11/12 answered must save next unanswered idx=11');
  assert.equal(sb._p259.resumeFromSnapshot(), true, 'Resuming 11/12 must succeed');
  assert.equal(app.EK.idx, 11, 'Resumed idx must point to unanswered q_12');
  assert.equal(app.EK._p301AnsweredMap['q_11'], true, 'q_11 must be marked answered');
  assert.equal(!!app.EK._p301AnsweredMap['q_12'], false, 'q_12 must remain unanswered');
}

// 2. #396 & #397: Source guards in app-eiken-study.js and app-eiken-run.js
{
  const studySrc = (fs.readFileSync(path.join(repoRoot, 'js/eiken/app-eiken-study.js'), 'utf8') + '\n' + fs.readFileSync(path.join(repoRoot, 'js/eiken/eiken-answer-recorder.js'), 'utf8'));
  const runSrc = fs.readFileSync(path.join(repoRoot, 'js/eiken/app-eiken-run.js'), 'utf8') + '\n' + fs.readFileSync(path.join(repoRoot, 'js/eiken/app-eiken-finish.js'), 'utf8');

  assert.ok(studySrc.includes('alreadyAnswered301'), 'study.js must guard against double-counting answered items');
  assert.ok(runSrc.includes('app.EK.answered && Array.isArray(app.EK.queue) && app.EK.idx + 1 >= app.EK.queue.length'), 'btnEkBackMenu must finalize completed final question instead of saving stale resume');

  assert.ok(runSrc.includes('パッセージ（1人の話）'), 'run.js must display パッセージ（1人の話） badge for monologue listening');
  assert.ok(studySrc.includes('🔊 もう一度聞く（全文）'), 'study.js must display 🔊 もう一度聞く（全文） for monologue listening');
  assert.ok(studySrc.includes('🔊 A→B 全文をもう一度聞く'), 'study.js must retain A→B label for 2-speaker dialogues');
}

console.log('PASS phase-301-resume-dedup-and-monologue-badge-issue396-397.mjs');
