// Phase 494 (#48) behavior regression test:
// - Target-time mastered items still within FSRS cooldown (due > now) are deprioritized/excluded when active items exist
// - Priority order: weak -> unseen -> slow (over target time) -> FSRS due -> mastered cooldown (ordered by earliest due/lastAt)
// - Each queued item carries _pickReason and loadEikenQuestionBase renders .p494-pick-reason

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadSrc(rel) {
  return fs.readFileSync(new URL('../../' + rel, import.meta.url), 'utf8');
}

const now = Date.now();
const DAY = 86400000;

function runStartVocab(state, batchSize) {
  const sandbox = {
    window: {},
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    Date,
    console
  };
  sandbox.window = sandbox;
  vm.runInNewContext(loadSrc('js/eiken/app-eiken-core.js'), sandbox);

  const items = [
    { id: 'q_fast_recent', q: 'I ( ) soccer.', opts: ['play', 'plays', 'played', 'playing'], ans: 0 },
    { id: 'q_fast_older', q: 'She ( ) music.', opts: ['likes', 'like', 'liked', 'liking'], ans: 0 },
    { id: 'q_due', q: 'We ( ) there yesterday.', opts: ['went', 'go', 'goes', 'going'], ans: 0 },
    { id: 'q_slow', q: 'He ( ) to school by bus.', opts: ['goes', 'go', 'went', 'going'], ans: 0 },
    { id: 'q_unseen', q: 'A: How are you?\nB: ( ).', opts: ['Fine', 'Yes', 'No', 'Book'], ans: 0 },
    { id: 'q_weak', q: 'They ( ) reading books.', opts: ['are', 'is', 'am', 'be'], ans: 0 }
  ];

  const app = {
    ekGrade: '5',
    EIKEN_EXAM_DATA: { '5': { vocab: items, order: [], reading: [], listening: [] } },
    DATA: { settings: { examDate: '2027-01-15' } },
    kmState: () => state,
    $: () => null,
    el: () => ({}),
    saveData: () => {},
    sfx: { tap: () => {}, ok: () => {}, ng: () => {} },
    soundAllowed: () => false,
    speakNow: () => {},
    toast: () => {},
    showView: () => {},
    renderHome: () => {},
    openEikenStage: () => {},
    getLocalDateStr: () => '2026-12-19'
  };

  const mod = sandbox.EigoFlowEikenCore.create(app);
  mod.startEikenPart('vocab', null, { batchSize });
  return app.EK.queue;
}

// 1. Active items (weak, unseen, slow, FSRS due) exclude target-time mastered items still in cooldown
{
  const state = {
    eikenWeak: { q_weak: 2 },
    eikenSolved: { q_fast_recent: 3, q_fast_older: 2, q_due: 2, q_slow: 2, q_weak: 1 },
    slowMasterMap: { q_slow: { ms: 16000, stdMs: 12000 } },
    fsrsMap: {
      'ek:q_fast_recent': { due: now + 7 * DAY, lastAt: now - 1000, reps: 3 },
      'ek:q_fast_older': { due: now + 2 * DAY, lastAt: now - 2 * DAY, reps: 2 },
      'ek:q_due': { due: now - 1000, lastAt: now - 3 * DAY, reps: 2 },
      'ek:q_slow': { due: now + 1 * DAY, lastAt: now - 5000, reps: 2 }
    }
  };
  const q = runStartVocab(state, 4);
  const ids = q.map(x => x.id);
  assert.deepEqual(ids, ['q_weak', 'q_unseen', 'q_slow', 'q_due'], `#48: expected weak->unseen->slow->due excluding cooldown mastered, got ${ids.join(',')}`);
  assert.ok(q.every(x => typeof x._pickReason === 'string' && x._pickReason.length > 0), '#48: every item has _pickReason');
}

// 2. When all items are target-time mastered within cooldown, pick earliest due first (never repeat most recent)
{
  const state = {
    eikenWeak: {},
    eikenSolved: { q_fast_recent: 1, q_fast_older: 2, q_due: 1, q_slow: 1, q_unseen: 1, q_weak: 1 },
    slowMasterMap: {},
    fsrsMap: {
      'ek:q_fast_recent': { due: now + 10 * DAY, lastAt: now - 1000, reps: 3 },
      'ek:q_fast_older': { due: now + 1 * DAY, lastAt: now - 5 * DAY, reps: 2 },
      'ek:q_due': { due: now + 3 * DAY, lastAt: now - 3 * DAY, reps: 2 },
      'ek:q_slow': { due: now + 5 * DAY, lastAt: now - 2 * DAY, reps: 2 },
      'ek:q_unseen': { due: now + 2 * DAY, lastAt: now - 4 * DAY, reps: 2 },
      'ek:q_weak': { due: now + 8 * DAY, lastAt: now - 1 * DAY, reps: 2 }
    }
  };
  const q = runStartVocab(state, 3);
  const ids = q.map(x => x.id);
  assert.equal(ids[0], 'q_fast_older', `#48: earliest due item must come first, got ${ids.join(',')}`);
  assert.ok(!ids.includes('q_fast_recent'), `#48: most recently mastered item must not repeat first, got ${ids.join(',')}`);
}

// 3. Verify app-eiken-run.js renders .p494-pick-reason and version parity
{
  const runSrc = loadSrc('js/eiken/app-eiken-run.js');
  assert.ok(runSrc.includes('p494-pick-reason') && runSrc.includes('it._pickReason'), '#48: app-eiken-run renders pick reason badge');
  const swVer = Number((loadSrc('sw.js').match(/eigo-flow-v(\d+)/) || [])[1]);
  const appVer = Number((loadSrc('js/app.js').match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1]);
  assert.ok(swVer === appVer && swVer >= 437, `#48: sw/app version parity >= 437 (sw=${swVer}, app=${appVer})`);
}

console.log('PASS #48: target-time mastered items respect FSRS cooldown & show pick reason');
