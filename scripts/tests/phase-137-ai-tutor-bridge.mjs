import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const cloudSyncPath = path.join(root, 'js', 'core/cloud-sync.js');
const guidePath = path.join(root, 'docs', 'AI_TUTOR_GUIDE.md');

const cloudSrc = fs.readFileSync(cloudSyncPath, 'utf8');
assert.ok(!/\b(confirm|alert)\s*\(/.test(cloudSrc), 'cloud-sync.js must not call confirm() or alert()');
assert.ok(!/toISOString\(\)\.slice\(\s*0\s*,\s*10\s*\)/.test(cloudSrc), 'cloud-sync.js must not use UTC date slices');

// Evaluate js/core/cloud-sync.js in an isolated mock browser context
const storage = new Map();
storage.set('eigo_flow_weakness_log_v1', JSON.stringify([
  {
    date: '2026-12-14',
    mode: 'writing',
    category: '前置詞',
    question: 'Do you like to travel to foreign countries?',
    wrong: 'travel foreign countries',
    correct: 'travel to foreign countries',
    note: '自動詞 travel の後は前置詞 to が必要'
  },
  {
    date: '2026-12-14',
    mode: 'writing',
    category: '構成・つなぎ語',
    question: 'Do you like to travel to foreign countries?',
    wrong: 'Because,I want to see many things.',
    correct: 'First, I want to see many things.',
    note: '英検3級は First, / Second, で理由を述べる'
  },
  {
    date: '2026-12-14',
    mode: 'writing',
    category: '前置詞',
    question: 'What do you do on weekends?',
    wrong: 'listen music',
    correct: 'listen to music',
    note: 'listen to の形にしよう'
  }
]));

const mockWindow = {
  EIGO_FLOW_VERSION: 'v130',
  addEventListener() {},
  innerWidth: 390,
  innerHeight: 844,
  devicePixelRatio: 3
};

const sandbox = {
  window: mockWindow,
  localStorage: {
    getItem: (k) => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: (k) => storage.delete(k)
  },
  navigator: { userAgent: 'Mozilla/5.0 (iPhone)', onLine: true },
  TextEncoder,
  TextDecoder,
  btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
  atob: (s) => Buffer.from(s, 'base64').toString('binary'),
  Date,
  Math,
  JSON,
  Object,
  Array,
  String,
  Number,
  Boolean,
  RegExp,
  Error,
  encodeURIComponent,
  setTimeout,
  clearTimeout,
  console
};

vm.runInNewContext(cloudSrc, sandbox, { filename: 'js/core/cloud-sync.js' });

assert.equal(typeof mockWindow.eigoFlowBuildTutorBrief, 'function', 'eigoFlowBuildTutorBrief must be exported');
assert.equal(typeof mockWindow.eigoFlowBuildSyncPayload, 'function', 'eigoFlowBuildSyncPayload must be exported');
assert.equal(mockWindow.EigoFlowCloudSync.TUTOR_BRIEF_PATH, 'tutor/latest-brief.json');

const sampleSnap = {
  targetGrade: '3',
  g3ExamDate: '2027-01-15',
  silentMode: false,
  sound: true,
  eikenPassed: { '3_vocab': true, '3_order': true, '3_reading': false, '3_writing_interview': false, '3_listening': false },
  eikenWeak: { '関係代名詞 that': 3, '現在完了': 2 },
  kumonWeak: { '不定詞': 2 },
  audioModeSessions: [{ date: '2026-12-14', grade: '3', part: 'writing', score: 90, ok: 9, total: 10, silent: false }],
  mistakeLogs: [],
  mockHistory: []
};

const brief = mockWindow.eigoFlowBuildTutorBrief(sampleSnap, 'unit_test');
assert.equal(brief.schema, 'eigo-flow-tutor-brief-v1');
assert.ok(Array.isArray(brief.appManifesto.verifiedCapabilities) && brief.appManifesto.verifiedCapabilities.length >= 6);
assert.equal(brief.tutorDirectives.keepStudentInEigoFlow, true);
assert.ok(brief.tutorDirectives.doNotRedirectToExternalApps.includes('Duolingo'));
assert.ok(brief.tutorDirectives.doNotRedirectToExternalApps.includes('Anki'));
assert.ok(brief.tutorDirectives.doNotRedirectToExternalApps.includes('mikan'));
assert.equal(brief.tutorDirectives.featureRequestProtocol.targetRepo, 'hirocast/eigo-flow');
assert.equal(brief.tutorDirectives.featureRequestProtocol.label, 'ai-tutor-request');
assert.equal(brief.weaknessSummary.totalLoggedMistakes, 3);
assert.equal(brief.weaknessSummary.topCategories[0].category, '前置詞');
assert.equal(brief.weaknessSummary.topCategories[0].count, 2);
assert.equal(brief.recentMistakes.length, 3);
assert.ok(brief.studentSnapshot.nextRecommendedStudy.length >= 1);

const payload = mockWindow.eigoFlowBuildSyncPayload(sampleSnap, 'unit_test');
assert.ok(payload.tutorBriefStr && JSON.parse(payload.tutorBriefStr).schema === 'eigo-flow-tutor-brief-v1');
assert.ok(payload.md.includes('tutor/latest-brief.json'));
assert.ok(payload.md.includes('ai-tutor-request'));
assert.ok(payload.md.includes('travel foreign countries'));

const guideSrc = fs.readFileSync(guidePath, 'utf8');
assert.ok(guideSrc.includes('ai-tutor-request'), 'AI_TUTOR_GUIDE.md must document ai-tutor-request label');
assert.ok(guideSrc.includes('tutor/latest-brief.json'), 'AI_TUTOR_GUIDE.md must document tutor/latest-brief.json');
assert.ok(!/eigo-flow-logs/.test(guideSrc), 'Public docs must not leak private repo names');

assert.ok(Array.isArray(brief.tutorDirectives.whyKeepStudentInEigoFlow) && brief.tutorDirectives.whyKeepStudentInEigoFlow.length === 4, 'must explain 4 student-benefit reasons');
assert.ok(guideSrc.includes('記憶と弱点データの分断を防ぐため'), 'AI_TUTOR_GUIDE.md must explain student-benefit reasons');

console.log('PASS: phase-137-ai-tutor-bridge (brief schema, anti-redirect directives, weakness sync, feature-request protocol)');
