// Phase 190 Regression Test & PDCA/CI Guard (Issue #144):
// Verifies mock reserve exclusion/prioritization, separate-day mock schedule,
// daily alternating writing (email/opinion), mobile skeleton -> PC handoff queue (pcQueue)
// with Firebase-sync completion-ID dedup, 5-item / 4-day mobile short-writing fallback,
// pre-submit writing check, 30-question careless planned digestion (2/day in slots ②/⑤),
// and plugin registration / version parity / safety invariants.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const readText = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function createMockLocalStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
    clear: () => { store.clear(); }
  };
}

const ls = createMockLocalStorage();
const registeredHooks = [];
const sandbox = {
  console,
  localStorage: ls,
  EigoFlowAutoNavHooks: { register: (fn) => registeredHooks.push(fn) }
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.self = sandbox;
vm.createContext(sandbox);

vm.runInContext(readText('js/core/grading.js'), sandbox, { filename: 'js/core/grading.js' });
vm.runInContext(readText('js/data/g3-master-pack.js'), sandbox, { filename: 'js/data/g3-master-pack.js' });
vm.runInContext(readText('js/eiken/mock-writing-flow.js'), sandbox, { filename: 'js/eiken/mock-writing-flow.js' });

const api = sandbox.EigoFlowMockWritingFlow;
assert.ok(api, 'EigoFlowMockWritingFlow must be exported');
assert.equal(registeredHooks.length, 1, 'mock-writing-flow.js must register 1 auto-nav hook');

// Build deterministic Grade 3 exam data fixture
const examData = {
  '3': {
    vocab: Array.from({ length: 90 }, (_, i) => ({ id: `ev3_${i + 1}` })),
    reading: Array.from({ length: 10 }, (_, i) => ({
      id: `rp3_${i + 1}`,
      questions: [{ id: `er3_${i * 3 + 1}` }, { id: `er3_${i * 3 + 2}` }]
    })),
    listening: Array.from({ length: 90 }, (_, i) => ({ id: `el3_${i + 1}` })),
    writing: [
      ...Array.from({ length: 8 }, (_, i) => ({
        id: `ew3_email_${i + 1}`,
        type: 'email',
        emailSubject: `Mail ${i + 1}`,
        qChecks: [
          { label: '場所', keys: ['park', 'school', 'library'] },
          { label: '時間', keys: ['ten', 'nine', 'morning', 'afternoon'] }
        ]
      })),
      ...Array.from({ length: 8 }, (_, i) => ({
        id: `ew3_op_${i + 1}`,
        type: 'opinion',
        prompt: `Do you like topic ${i + 1}?`
      }))
    ],
    carelessDrill: sandbox.EIGO_FLOW_G3_MASTER.carelessDrill
  }
};

// 1. Mock reserve exclusion & prioritization
const reserved = api.getMockReservedIds('3', examData);
assert.equal(reserved.vocab.length, 20);
assert.equal(reserved.reading.length, 3);
assert.equal(reserved.writing.length, 2);
assert.equal(reserved.listening.length, 30);

const dailyVocab = api.filterOutMockReserved('3', 'vocab', examData['3'].vocab, examData);
assert.equal(dailyVocab.length, 70);
assert.ok(!dailyVocab.some((x) => reserved.vocab.includes(x.id)), 'Reserved vocab must be excluded from daily practice');

const mockOrderedVocab = api.prioritizeMockReserved('3', 'vocab', examData['3'].vocab, examData);
assert.ok(reserved.vocab.includes(mockOrderedVocab[0].id), 'Full mock must prioritize reserved unseen items');

// 2. Separate-day mock schedule (3 mocks max, 5-day interval, only when done === 0)
const ksMock = { mockHistory: [] };
const mSt1 = api.getMockScheduleStatus(ksMock, '2026-12-28', '2027-01-15');
assert.equal(mSt1.isRecommendedDay, true);
assert.equal(mSt1.nextNo, 1);
let mockStarted = 0;
const mockCard = api.buildCard({
  tg: '3',
  todayPrintDone: 0,
  todayStr: '2026-12-28',
  examDateStr: '2027-01-15',
  isMobile: false,
  examData,
  getKmState: () => ksMock,
  saveData: () => {},
  actions: { mock: () => { mockStarted++; } }
});
assert.equal(mockCard.id, 'p189_mock_day');
mockCard.run();
assert.equal(mockStarted, 1);
assert.equal(ksMock.mockHistory.length, 1);
const mStNextDay = api.getMockScheduleStatus(ksMock, '2026-12-29', '2027-01-15');
assert.equal(mStNextDay.isRecommendedDay, false, 'Must wait at least 5 days before next mock');

// 3. Daily alternating writing + mobile skeleton -> PC queue + dedup + fallback
assert.equal(api.getTodayWritingType(100), 'email');
assert.equal(api.getTodayWritingType(101), 'opinion');

ls.clear();
const ksFlow = { eikenSolved: {}, pcQueue: [], pcQueueDone: {} };
let patternOpened = 0;
const mobCard = api.buildCard({
  tg: '3',
  todayPrintDone: 3, // slot 3 = ④アウトプット
  dayIndex: 100,
  todayStr: '2026-12-16',
  examDateStr: '2027-01-15',
  isMobile: true,
  examData,
  getKmState: () => ksFlow,
  saveData: () => {},
  actions: {
    openPatternDrill: () => { patternOpened++; },
    writingDaily: () => {}
  }
});
assert.equal(mobCard.id, 'p189_daily_writing');
mobCard.run();
assert.equal(patternOpened, 1);
assert.equal(ksFlow.pcQueue.length, 1, 'Mobile ④ should enqueue full writing to pcQueue');

// PC launch sees priority 82 main CTA for pcQueue
let queuedLaunched = null;
const pcCard = api.buildCard({
  tg: '3',
  todayPrintDone: 0,
  todayStr: '2026-12-16',
  examDateStr: '2027-01-15',
  isMobile: false,
  examData,
  getKmState: () => ksFlow,
  actions: {
    writingQueueItem: (item) => { queuedLaunched = item; }
  }
});
assert.equal(pcCard.id, 'p189_pc_writing_queue');
assert.equal(pcCard.priority, 82);
pcCard.run();
assert.equal(queuedLaunched.id, ksFlow.pcQueue[0].id);

// Completion ID prevents double-completion & sync resurrection
const completedId = ksFlow.pcQueue[0].id;
assert.equal(api.completePcQueueItem(ksFlow, completedId, '2026-12-16'), true);
assert.equal(api.completePcQueueItem(ksFlow, completedId, '2026-12-16'), false, 'Double completion must be blocked');
ksFlow.pcQueue.push({ id: completedId, promptId: 'ew3_email_1', type: 'email', queuedDate: '2026-12-16' });
assert.equal(api.getPendingPcQueue(ksFlow).length, 0, 'Completed ID must stay deduped even if re-pushed by sync');

// Mobile fallback at >=5 queued items or >=4 days elapsed
const ksAge = {
  pcQueue: [{ id: 'pcq_old_1', promptId: 'ew3_email_1', type: 'email', queuedDate: '2026-12-12' }],
  pcQueueDone: {}
};
assert.equal(api.shouldFallbackToMobileShortWriting(ksAge, '2026-12-16').fallback, true);
assert.equal(api.shouldFallbackToMobileShortWriting(ksAge, '2026-12-16').reason, 'age');

const ksCount = {
  pcQueue: Array.from({ length: 5 }, (_, i) => ({ id: `pcq_c_${i}`, promptId: `ew3_email_${i + 1}`, type: 'email', queuedDate: '2026-12-16' })),
  pcQueueDone: {}
};
assert.equal(api.shouldFallbackToMobileShortWriting(ksCount, '2026-12-16').fallback, true);
assert.equal(api.shouldFallbackToMobileShortWriting(ksCount, '2026-12-16').reason, 'count');

// 4. Writing pre-submit check (Email: 2 questions + 15-25w / Opinion: 2 reasons + 25-35w)
const emailItem = examData['3'].writing[0];
const badEmail = api.checkWritingPreSubmit('I go to the park.', emailItem);
assert.equal(badEmail.ok, false);
assert.equal(badEmail.wordRangeOk, false);
assert.equal(badEmail.structureOk, false);

const goodEmail = api.checkWritingPreSubmit(
  'Thank you for your e-mail. I want to meet at the park in the morning at ten. I am very excited to see you!',
  emailItem
);
assert.equal(goodEmail.ok, true, `Good email should pass pre-submit check: ${JSON.stringify(goodEmail)}`);

const opItem = examData['3'].writing[8];
const badOp = api.checkWritingPreSubmit('I think so. First, it is fun.', opItem);
assert.equal(badOp.ok, false);
const goodOp = api.checkWritingPreSubmit(
  'I think studying English is very important for students. First, we can talk with people from many countries. Second, it is very useful when we travel abroad.',
  opItem
);
assert.equal(goodOp.ok, true, `Good opinion essay should pass pre-submit check: ${JSON.stringify(goodOp)}`);

// 5. Careless drill 30 questions planned digestion (2/day in slots ② / ⑤)
ls.clear();
const ksCare = { eikenSolved: {} };
const cSt = api.getCarelessPlanStatus(ksCare, examData, '2026-12-16');
assert.equal(cSt.total, 30);
assert.equal(cSt.dailyCount, 2);
assert.equal(cSt.needsDaily, true);

let miniCount = 0;
const careCard = api.buildCard({
  tg: '3',
  todayPrintDone: 1, // slot 1 = ②核の理解
  todayStr: '2026-12-16',
  examDateStr: '2027-01-15',
  isMobile: false,
  examData,
  getKmState: () => ksCare,
  actions: { carelessMini: (n) => { miniCount = n; } }
});
assert.equal(careCard.id, 'p189_careless_mini');
careCard.run();
assert.equal(miniCount, 2);

// 6. PDCA/CI real guard: registration, version parity, size & safety invariants
const swText = readText('sw.js');
const appText = readText('js/app.js');
const indexText = readText('index.html');
const pluginText = readText('js/eiken/mock-writing-flow.js');

const swVer = /const\s+CACHE_NAME\s*=\s*['"]eigo-flow-(v\d+)['"]/.exec(swText);
const appVer = /window\.EIGO_FLOW_VERSION\s*=\s*['"](v\d+)['"]/.exec(appText);
assert.ok(swVer && appVer, 'Version declarations required in sw.js and js/app.js');
assert.equal(swVer[1], appVer[1], `sw.js (${swVer[1]}) and js/app.js (${appVer[1]}) versions must match`);
assert.ok(indexText.includes('./js/eiken/mock-writing-flow.js'), 'index.html must load ./js/eiken/mock-writing-flow.js');
assert.ok(swText.includes('./js/eiken/mock-writing-flow.js'), 'sw.js ASSETS must include ./js/eiken/mock-writing-flow.js');
assert.ok(!/\b(?:confirm|alert)\s*\(/.test(pluginText), 'confirm()/alert() forbidden');
assert.ok(!/toISOString\(\)\.slice\(0,\s*10\)/.test(pluginText), 'UTC date slice forbidden');
assert.ok(!/canvas|handwriting|手書き/i.test(pluginText.replace(/手書き機能は追加しない/g, '')), 'Handwriting UI must not be added');
assert.ok(Buffer.byteLength(pluginText, 'utf8') < 100 * 1024, 'js/eiken/mock-writing-flow.js must stay < 100KB');

console.log(`[phase-190-mock-writing-flow] PASS — reserve, mock-day, daily writing, pcQueue dedup, pre-submit, careless 2/day, ${swVer[1]} parity ok`);
