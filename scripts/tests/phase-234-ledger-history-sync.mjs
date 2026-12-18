import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// 1. #271 (Part 1): mastery-ledger.js separates ew writing from 4-part eikenTotal=267 so breakdown === numerator
const ledgerSrc = readFileSync('js/kumon/mastery-ledger.js', 'utf8');
const win = {};
new Function('window', 'globalThis', ledgerSrc)(win, win);
const ML = win.EigoFlowMasteryLedger;
assert.ok(ML && typeof ML.computeGradeLedger === 'function', 'EigoFlowMasteryLedger must be exported');

const ksSample = {
  eikenSolved: {
    ev3_1: 1, ev3_2: 1, ev3_3: 1, ev3_4: 1,
    eo3_1: 1, eo3_2: 1, eo3_3: 1,
    er3_1: 1, er3_2: 1, er3_3: 1, er3_4: 1,
    ew3_email_1: 1, ew3_opinion_1: 1
  },
  eikenWeak: { ev3_4: 1 },
  kotobaMastery: {},
  passed: {}
};
const snap3 = ML.computeGradeLedger(ksSample, '3');
const fourPartSum = snap3.formats
  .filter(f => ['vocab', 'order', 'reading', 'listening'].includes(f.key))
  .reduce((s, f) => s + f.covered, 0);
assert.equal(snap3.eikenCovered, 11, 'eikenCovered must count only ev/eo/er/el, excluding ew');
assert.equal(snap3.eikenCovered, fourPartSum, 'eikenCovered must equal sum of 4-part breakdown');
assert.equal(snap3.writingCovered, 2, 'writingCovered must count ew3_* separately');
assert.equal(snap3.eikenTotal, 279);
assert.ok(ledgerSrc.includes('級の出題と定着の内訳を見る（本番問題 '), 'Ledger summary must use plain wording & real-exam numerator');
assert.ok(ledgerSrc.includes('単語カードの記憶の目安とは別集計'), 'Ledger note must distinguish real-exam vs vocab card memory');

// 2. #272 (Part 1): app-dialogs.js learned tab excludes weak, due tab shows relative date column, all tab shows count
const dialogsSrc = readFileSync('js/home/app-dialogs.js', 'utf8');
assert.ok(dialogsSrc.includes("if (histFilter === 'learned') return isLearned && !isWeak;"), 'Learned tab must exclude weak items');
assert.ok(dialogsSrc.includes('次回復習の時期') && dialogsSrc.includes('formatDueLabel'), 'Due tab must show next due date column');
assert.ok(dialogsSrc.includes('項目中 ') && dialogsSrc.includes('件を表示中'), 'All tab must display item count banner');

console.log('PASS: Phase 234 Part 1 (#271 mastery-ledger 4-part consistency + #272 history tabs) verified');

// 3. #271 (Part 2): roadmap 0-total guard, home ledger alignment, core-modals memory scope label
const roadmapSrc = readFileSync('js/kumon/app-story-roadmap.js', 'utf8');
assert.ok(roadmapSrc.includes('新規出題はこれからです'), 'Roadmap must not claim completed when totalItems === 0');
const homeSrc = readFileSync('js/home/app-focus-home.js', 'utf8') + '\n' + readFileSync('js/home/app-focus-home-cards.js', 'utf8');
assert.ok(homeSrc.includes('ledgerSnap.eikenCovered') && homeSrc.includes('📊 成長ダッシュボード'), 'Home must align numerator with ledgerSnap and unify Growth Hub button label');
const modalsSrc = readFileSync('js/home/app-core-modals.js', 'utf8');
assert.ok(modalsSrc.includes('単語カード等の記憶の定着（全'), 'Core modals memory box must clarify vocab card scope');

// 4. #272 (Part 2): growth spell action, other count, rally vocab sync, version v186
const growthSrc = readFileSync('js/fluency/app-fluency-growth.js', 'utf8');
assert.ok(growthSrc.includes('p66StartWritingSpellDojo') && growthSrc.includes('その他：'), 'Growth diagnosis must route spell to spell dojo and show remaining count');
const rallySrc = readFileSync('js/fluency/app-fluency-rally.js', 'utf8');
assert.ok(rallySrc.includes('ks.kotobaMastery') && rallySrc.includes('ks.scanned'), 'Rally 5-powers vocab must include kotobaMastery/scanned');
const swM = readFileSync('sw.js', 'utf8').match(/eigo-flow-v(\d+)/); const appM = readFileSync('js/app.js', 'utf8').match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/); assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 186, 'sw.js and js/app.js version parity >= v186');
console.log('PASS: Phase 234 Part 2 (v186, #271/#272 full completion) verified');
