// ============================================================================
// Eigo Flow — Phase 136 Modular Regression Tests
// Verifies:
// 1. EigoFlowWritingCoach offline Eiken Grade 3 rules + LanguageTool merge & Before->After correction
// 2. EigoFlowWeaknessLog recording, deduplication, persistence, category summary & AI share prompt
// 3. External AI handoff prompt builder (including weakness history) & ChatGPT/Gemini/Share/Copy targets
// 4. Safety invariants (zero confirm/alert, zero UTC toISOString date slice, headless VM safe)
// ============================================================================
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

function createStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => { map.clear(); }
  };
}

function loadAutoNav(sharedStorage, extraGlobals = {}) {
  const storage = sharedStorage || createStorage();
  const sandbox = {
    console,
    Math,
    Date,
    JSON,
    Array,
    Object,
    String,
    Number,
    Boolean,
    RegExp,
    Error,
    URLSearchParams,
    encodeURIComponent,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    localStorage: storage,
    ...extraGlobals
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  const code = fs.readFileSync(path.join(rootDir, 'js/home/auto-nav-plugins.js'), 'utf8');
  const coachCode = fs.readFileSync(path.join(rootDir, 'js/eiken/writing-coach.js'), 'utf8');
  assert.equal(/\b(?:confirm|alert)\s*\(/.test(code + '\n' + coachCode), false, 'Must not contain confirm() or alert()');
  assert.equal(/toISOString\(\)\.slice\(0\s*,\s*10\)/.test(code + '\n' + coachCode), false, 'Must not contain UTC toISOString().slice(0,10)');
  vm.runInContext(code, sandbox, { filename: 'js/home/auto-nav-plugins.js' });
  vm.runInContext(coachCode, sandbox, { filename: 'js/eiken/writing-coach.js' });
  return { sandbox, storage };
}

const { sandbox: sb, storage } = loadAutoNav();
const coach = sb.EigoFlowWritingCoach;
const wlog = sb.EigoFlowWeaknessLog;
assert.ok(coach, 'EigoFlowWritingCoach must be exported');
assert.ok(wlog, 'EigoFlowWeaknessLog must be exported');

// 1) User's exact essay from screenshot + simulated LanguageTool matches
const sampleEssay = "I like to travel foreign countries. Because,I want to see many things that I don't know. And, I want to feel may things I don't know in foreign countries.";
const commaOffset = sampleEssay.indexOf(',I');
const mayOffset = sampleEssay.indexOf('may');
const ltMatches = [
  { offset: commaOffset, length: 2, bad: ',I', message: 'Put a space after the comma.', replacements: [', I'] },
  { offset: mayOffset, length: 3, bad: 'may', message: 'Did you mean "many"?', replacements: ['many', 'May', 'my'] }
];

const res = coach.mergeAndCorrectEssay(sampleEssay, ltMatches, false);
assert.equal(res.changed, true, 'Essay with mistakes must produce a changed correctedText');
assert.ok(res.correctedText.includes('travel to foreign countries'), 'Must insert preposition "to" after travel');
assert.ok(res.correctedText.includes('First, I want to see'), 'Must upgrade standalone "Because,I" to "First, I"');
assert.ok(res.correctedText.includes('Second, I want to'), 'Must upgrade standalone "And," to "Second,"');
assert.ok(res.correctedText.includes('experience many things'), 'Must upgrade "feel may things" to "experience many things"');
assert.ok(res.issues.length >= 4, 'Must report all key improvement points');

// 2) Offline-only rules (no LanguageTool)
const offlineOnly = coach.mergeAndCorrectEssay('i go school and listen music', [], true);
assert.equal(offlineOnly.changed, true);
assert.ok(offlineOnly.correctedText.startsWith('I go to school and listen to music.'), 'Offline rules must fix lowercase i, go to, listen to, and end period');

// 3) Weakness Log: record, dedupe, persistence across reload, summary & share prompt
wlog.clear();
const r1 = wlog.record({
  mode: 'writing_opinion',
  category: '前置詞抜け',
  question: 'Do you like to travel to foreign countries?',
  userAnswer: sampleEssay,
  correction: 'travel foreign → travel to foreign',
  detail: 'travel の後ろに to が必要'
});
assert.ok(r1 && r1.id);
// Duplicate within 10s must be ignored
wlog.record({
  mode: 'writing_opinion',
  category: '前置詞抜け',
  question: 'Do you like to travel to foreign countries?',
  userAnswer: sampleEssay,
  correction: 'travel foreign → travel to foreign',
  detail: 'travel の後ろに to が必要'
});
wlog.record({
  mode: 'writing_opinion',
  category: 'スペル',
  question: 'Do you like to travel to foreign countries?',
  userAnswer: sampleEssay,
  correction: 'may → many',
  detail: 'may のスペルミス'
});
wlog.record({
  mode: 'writing_opinion',
  category: '前置詞抜け',
  question: 'Do you like music?',
  userAnswer: 'I listen music every day.',
  correction: 'listen music → listen to music',
  detail: 'listen の後ろに to が必要'
});

// Reload into fresh VM sharing same localStorage
const { sandbox: sbReload } = loadAutoNav(storage);
const sum = sbReload.EigoFlowWeaknessLog.getSummary(10);
assert.equal(sum.total, 3, 'Must persist 3 deduplicated weakness records across reload');
assert.equal(sum.byCategory[0].category, '前置詞抜け', 'Top weakness category must be sorted first');
assert.equal(sum.byCategory[0].count, 2);

const sharePrompt = sbReload.EigoFlowWeaknessLog.buildSharePrompt(10);
assert.ok(sharePrompt.includes('前置詞抜け：2回'), 'Share prompt must include top category stats');
assert.ok(sharePrompt.includes('travel to foreign'), 'Share prompt must include concrete correction history');

// 4) External AI prompt & handoff targets
const extPrompt = sbReload.EigoFlowWritingCoach.buildExternalAiPrompt({
  question: 'Do you like to travel to foreign countries?',
  essay: sampleEssay,
  isEmail: false,
  includeWeaknessHistory: true
});
assert.ok(extPrompt.includes('16点満点'), 'External AI prompt must include Eiken Grade 3 16-pt rubric');
assert.ok(extPrompt.includes('前置詞抜け：2回'), 'External AI prompt must embed weakness trends when enabled');

const openedUrls = [];
const sharedPayloads = [];
const { sandbox: sbHandoff } = loadAutoNav(storage, {
  open: (url) => { openedUrls.push(url); },
  navigator: {
    clipboard: { writeText: async () => {} },
    share: async (payload) => { sharedPayloads.push(payload); }
  }
});

const hGpt = await sbHandoff.EigoFlowWritingCoach.handoffToExternalAi('chatgpt', extPrompt);
assert.equal(hGpt.ok, true);
assert.ok(openedUrls[0].startsWith('https://chatgpt.com/?q='), 'ChatGPT handoff must prefill ?q=');

const hGem = await sbHandoff.EigoFlowWritingCoach.handoffToExternalAi('gemini', extPrompt);
assert.equal(hGem.ok, true);
assert.equal(openedUrls[1], 'https://gemini.google.com/app');

const hShare = await sbHandoff.EigoFlowWritingCoach.handoffToExternalAi('share', extPrompt);
assert.equal(hShare.ok, true);
assert.equal(hShare.method, 'share');
assert.equal(sharedPayloads.length, 1);

console.log('PASS phase-136-writing-ux-corrector.mjs (direct corrector, weakness log & external AI handoff verified)');
