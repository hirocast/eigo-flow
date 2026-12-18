import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const pinnacleSrc = fs.readFileSync('js/fluency/app-pinnacle-drill.js', 'utf8');
const diagSrc = fs.readFileSync('js/kumon/app-diag-clinic.js', 'utf8');
const vocabBanksSrc = fs.readFileSync('js/data/vocab-banks.js', 'utf8');
const fluencySrc = fs.readFileSync('js/fluency/app-fluency-rally.js', 'utf8');
const eikenRunSrc = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');

// --- #660: Vocab examples quality & card detail modal ---
const sandbox = {
  window: {},
  Set,
  Object,
  Array,
  String,
  Number,
  Math,
  RegExp,
  Date,
  console,
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(vocabBanksSrc, sandbox);
vm.runInContext(pinnacleSrc, sandbox);

const banks = sandbox.EIGO_FLOW_VOCAB_BANKS || {};
const appMock = {
  wrapFn: () => {},
  EIKEN_EXAM_DATA: {},
  EIKEN3_FULL_VOCAB: banks.EIKEN3_FULL_VOCAB || [],
  el: () => ({}),
  $: () => null,
  sfx: { tap: () => {} },
  kmState: () => ({}),
  saveData: () => {},
  renderFluencyDojo: () => {},
};
if (sandbox.EigoFlowPinnacleDrill && typeof sandbox.EigoFlowPinnacleDrill.create === 'function') {
  sandbox.EigoFlowPinnacleDrill.create(appMock);
}

const vocabApi = sandbox.EigoFlowVocabExample;
assert.ok(vocabApi && typeof vocabApi.getExample === 'function', '#660: EigoFlowVocabExample.getExample should be exported');
assert.ok(typeof vocabApi.posLabelJa === 'function', '#660: EigoFlowVocabExample.posLabelJa should be exported');

// Check specific reported problem words
const checkSpecific = [
  { en: 'children', ja: '子どもたち', mustNotContain: ['That children', 'a children', 'step by step'] },
  { en: 'people', ja: '人々', mustNotContain: ['That people', 'a people', 'step by step'] },
  { en: 'cook', ja: '料理人', mustContain: 'good cook', mustNotContain: ['step by step', 'ことができます'] },
  { en: 'cook', ja: '料理する', mustContain: 'cook dinner', mustNotContain: ['step by step'] },
  { en: 'everyone', ja: 'みんな', mustNotContain: ['It is everyone', 'a everyone'] },
  { en: 'pencil', ja: 'えんぴつ', mustNotContain: ['step by step', 'ことができます'] },
  { en: 'chair', ja: 'いす', mustNotContain: ['step by step', 'ことができます'] },
  { en: 'monkey', ja: 'さる', mustNotContain: ['step by step', 'ことができます'] },
  { en: 'my', ja: '私の', mustNotContain: ['It is my for us', 'a my'] },
  { en: 'be', ja: '〜である', mustNotContain: ['step by step', 'We can be it'] },
  { en: 'have', ja: '持っている', mustNotContain: ['step by step', 'We can have it'] },
];

for (const c of checkSpecific) {
  const res = vocabApi.getExample(c.en, c.ja);
  assert.ok(res && res.en && res.ja, `#660: getExample(${c.en}) returned empty`);
  if (c.mustContain) {
    assert.ok(res.en.includes(c.mustContain), `#660: ${c.en} (${c.ja}) expected "${c.mustContain}" in "${res.en}"`);
  }
  for (const bad of c.mustNotContain) {
    assert.ok(!res.en.includes(bad) && !res.ja.includes(bad), `#660: ${c.en} (${c.ja}) must not contain "${bad}", got en="${res.en}" ja="${res.ja}"`);
  }
}

// Exhaustive scan across all Grade 5, 4, 3 vocab banks
const allBanks = [];
for (const gKey of ['EIKEN5_FULL_VOCAB', 'EIKEN4_FULL_VOCAB', 'EIKEN3_FULL_VOCAB']) {
  for (const cat of (banks[gKey] || [])) {
    for (const it of (cat.items || [])) {
      const en = Array.isArray(it) ? it[0] : it.en;
      const ja = Array.isArray(it) ? it[1] : it.ja;
      if (en) allBanks.push({ en, ja: ja || '' });
    }
  }
}
assert.ok(allBanks.length >= 1200, `#660: Expected >=1200 vocab items, got ${allBanks.length}`);

const brokenPatterns = [
  /We can .+ it step by step\./,
  /It is .+ for us when we study together\./,
  /It is .+ today\./,
  /\bThat (children|people|men|women|feet|teeth|mice)\b/i,
  /\b(a|an) (children|people|men|women|feet|teeth|mice|everyone|everybody|someone|somebody|anyone|anybody)\b/i,
  /step by step/,
];

const badHits = [];
for (const item of allBanks) {
  const res = vocabApi.getExample(item.en, item.ja);
  if (!res || !res.en || !res.ja) {
    badHits.push(`empty: ${item.en}`);
    continue;
  }
  for (const rx of brokenPatterns) {
    if (rx.test(res.en)) {
      badHits.push(`${item.en} (${item.ja}) => ${res.en}`);
      break;
    }
  }
}
assert.equal(badHits.length, 0, `#660: Found broken template examples:\n${badHits.slice(0, 10).join('\n')}`);

// Card tap opens detail modal (no stopPropagation on .p30-vocab-ex; POS badge rendered in modal)
assert.ok(!pinnacleSrc.includes("ev.stopPropagation();") || !pinnacleSrc.match(/p30-vocab-ex[\s\S]{0,400}stopPropagation/),
  '#660: .p30-vocab-ex must not block card tap with stopPropagation');
assert.ok(diagSrc.includes('p660-pos-badge'), '#660: openVocabDetailModal should render POS badge (.p660-pos-badge)');

// --- #661: Growth dashboard listening metrics & actionable empty states ---
assert.ok(fluencySrc.includes('ekLisPassed') && fluencySrc.includes('ekLisLogs'),
  '#661: renderGrowthHub should aggregate Eiken listening passed/logs into listening metric');
assert.ok(!fluencySrc.includes("'まだ計測前'"),
  '#661: renderGrowthHub should not show bare まだ計測前');
assert.ok(fluencySrc.includes('p661-measure-btn'),
  '#661: renderGrowthHub should provide direct launch buttons (.p661-measure-btn) for unmeasured areas');

// --- #662: Word order no duplicate visible chips + consistent audio indicator ---
const redrawIdx = eikenRunSrc.indexOf('const redrawOrder = () =>');
assert.ok(redrawIdx > 0, '#662: redrawOrder should exist in js/eiken/app-eiken-run.js');
const redrawBlock = eikenRunSrc.slice(redrawIdx, redrawIdx + 2400);
assert.ok(redrawBlock.includes('b.hidden = used'),
  '#662: redrawOrder should hide picked pool chips (b.hidden = used) so duplicates do not appear');
assert.ok(redrawBlock.includes("'🔊 ' + (og?.formatOrderSlotText"),
  '#662: redrawOrder should display 🔊 consistently on all picked chips');
assert.ok(eikenRunSrc.includes('全チップ発音🔊対応'),
  '#662: orderTapHint should clearly state all chips support audio');

console.log(`PASS phase-386-vocab-examples-growth-order (${allBanks.length} vocab entries verified)`);
