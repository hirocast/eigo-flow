import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const studySrc = (fs.readFileSync('js/eiken/app-eiken-study.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8'));
const runSrc = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const htmlSrc = fs.readFileSync('index.html', 'utf8');
const cssSrc = fs.readFileSync('css/styles.css', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 1. Issue #432: Weak revenge conquered + remaining === total (incl. idk)
assert.match(studySrc, /app\.EK\.conqueredThisRun\s*=\s*0;\s*app\.EK\.idkCount\s*=\s*0;/, 'openEikenStage must reset conqueredThisRun and idkCount');
assert.match(studySrc, /Math\.min\(app\.EK\.ok \|\| 0, \(app\.EK\.conqueredThisRun \|\| 0\) \+ 1\)/, 'conqueredThisRun must never exceed app.EK.ok');

const fnStart = studySrc.indexOf('function p310BuildResultMissReviewSection(ekObj)');
const fnEnd = studySrc.indexOf('global._p310BuildMissReview = p310BuildResultMissReviewSection;');
const fnBody = studySrc.slice(fnStart, fnEnd);
const elMock = (tag, attrs, ...children) => ({ tag, attrs: attrs || {}, children: children.flat().filter(Boolean) });
const flatten = (n) => (typeof n === 'string' || typeof n === 'number') ? String(n) : (n && Array.isArray(n.children) ? n.children.map(flatten).join('') : '');
const sandbox = { el: elMock, soundAllowed: () => true, speakNow: () => {} };
vm.createContext(sandbox);
const buildFn = vm.runInContext(`(${fnBody})`, sandbox);

// 3/5 correct, 1 wrong + 1 idk => 3/5 conquered, 2 remaining (1 wrong + 1 idk)
const resWeak = buildFn({
  kind: 'part',
  partKey: 'g3_weak_revenge',
  _p97BaseTotal: 5,
  ok: 3,
  _p310MissDetails: [
    { id: 'l1', part: 'listening', prompt: 'Q1', chosen: '（分からない）', isIdk: true, correct: 'A', exp: 'exp1' },
    { id: 'l2', part: 'listening', prompt: 'Q2', chosen: 'B', isIdk: false, correct: 'C', exp: 'exp2' }
  ]
});
const weakTxt = flatten(resWeak);
assert.match(weakTxt, /🔥 苦手リベンジ：3\/5問克服（残り2問：誤答1＋分からない1が次回また出るよ）/, 'weak revenge summary must match 3/5 conquered + 2 remaining (1 wrong + 1 idk)');

// 5/5 perfect weak revenge => all conquered
const resPerf = buildFn({
  kind: 'part',
  partKey: 'g3_weak_revenge',
  _p97BaseTotal: 5,
  ok: 5,
  _p310MissDetails: []
});
assert.match(flatten(resPerf), /🔥 苦手リベンジ：5\/5問 すべて克服！/, 'perfect weak revenge must show 5/5 all conquered');

// 2. Issue #433: Single listening play/stop button & no duplicate 再生中… in modeBadge
assert.ok(!runSrc.includes("modeBadge.textContent = isPlayingAudio ? '🔊 再生中…'"), 'modeBadge must not duplicate 🔊 再生中…');
assert.match(runSrc, /btnReplay\.textContent = isPlayingAudio \? '🔊 再生中… ■ 止める'/, 'btnReplay must show stoppable playing label');
assert.match(runSrc, /btnReplay\.onclick = \(\) => \{ if \(isPlayingAudio\) \{ try \{ speechSynthesis\.cancel\(\);/, 'btnReplay must stop speech when playing');
assert.match(cssSrc, /#ekLisModeBadge\s*\{[\s\S]*?pointer-events:\s*none;/, 'modeBadge must be non-interactive pill');

// 3. Issue #434: Full-screen focus layout & sticky progress header + next bar
assert.match(htmlSrc, /id="ekStageStickyHdr"/, 'ekStageWrap must have sticky progress header');
assert.match(cssSrc, /body:has\(#viewEiken:not\(\[hidden\]\) #ekStageWrap:not\(\[hidden\]\)\) header\.topbar \.brand-group/, 'Eiken active stage must hide non-essential topbar chrome');
assert.match(cssSrc, /\.ek-stage-sticky-hdr\s*\{[\s\S]*?position:\s*(?:sticky|fixed);[\s\S]*?top:\s*0;/, 'ekStageStickyHdr must be sticky at top');
assert.match(cssSrc, /#ekNextStickyBar\s*\{[\s\S]*?position:\s*(?:sticky|fixed);[\s\S]*?bottom:\s*0;/, 'ekNextStickyBar must be sticky at bottom');

// 4. Version parity & module size guardrails
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer >= 258 && swVer === appVer, `sw/app version must be >= v258 and synced: sw=${swVer} app=${appVer}`);
assert.ok(fs.statSync('js/eiken/app-eiken-run.js').size < 81920, 'js/eiken/app-eiken-run.js must stay < 81920B');

console.log('PASS: phase-312-eiken-revenge-ux-issue432-434');
