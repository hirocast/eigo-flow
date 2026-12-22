import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const runSrc = read('js/eiken/app-eiken-run.js');
const recSrc = read('js/eiken/eiken-answer-recorder.js');
const finSrc = read('js/eiken/app-eiken-finish.js');
const swSrc = read('sw.js');
const appSrc = read('js/app.js');

// 1. Version sync >= v554 & static size / wiring checks
const swM = swSrc.match(/eigo-flow-v(\d+)/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 554, `Version sync >= 554 required (sw=${swM?.[1]}, app=${appM?.[1]})`);
assert.ok(fs.statSync(path.join(root, 'js/eiken/app-eiken-run.js')).size < 80 * 1024, 'app-eiken-run.js must stay < 80KiB');
assert.ok(fs.statSync(path.join(root, 'js/eiken/eiken-answer-recorder.js')).size < 80 * 1024, 'eiken-answer-recorder.js must stay < 80KiB');
assert.ok(fs.statSync(path.join(root, 'js/eiken/app-eiken-finish.js')).size < 80 * 1024, 'app-eiken-finish.js must stay < 80KiB');
assert.ok(runSrc.includes('it._p617ViewedScriptBeforeAnswer = isSilent') && runSrc.includes('if (!app.EK.answered) it._p617ViewedScriptBeforeAnswer = true'), 'app-eiken-run.js must track pre-answer script viewing and silent mode');
assert.ok(recSrc.includes('p617ScriptAssisted') && recSrc.includes('_p617ScriptAssistedOk'), 'eiken-answer-recorder.js must separate script-assisted listening answers');
assert.ok(finSrc.includes('scriptAssisted617'), 'app-eiken-finish.js must display factual script-assisted highlight');

// 2. Behavioral VM verification of recorder & finish highlight logic
function evalListeningCase({ viewedScript, silentMode, isPerfect, extraMastered = [] }) {
  const recSlice = recSrc.slice(
    recSrc.indexOf('const p617ScriptAssisted ='),
    recSrc.indexOf('const p586OkSavedNotice =')
  );
  const finSlice = finSrc.slice(
    finSrc.indexOf('const gHighlights = [];'),
    finSrc.indexOf('if (gHighlights.length > 0)')
  );
  const app = {
    DATA: { settings: { silentMode: !!silentMode } },
    EK: {
      grade: '5',
      reviewMode: false,
      ok: isPerfect ? 2 : 1,
      _p586OkStreak: 1,
      _p586MasteredPoints: extraMastered.slice(),
      _p617ScriptAssistedOk: 0
    }
  };
  const item = {
    _part: 'listening',
    opts: ['He has one hundred yen left.', 'Two hundred yen.'],
    ans: 0,
    _p617ViewedScriptBeforeAnswer: !!viewedScript
  };
  const sb = {
    app,
    item,
    isOk: true,
    conqueredNowTotal: 0,
    isPerfect: !!isPerfect,
    isRo743: false,
    score: isPerfect ? 100 : 50,
    gInfo: { prevScore: null, diff: null, isNewBest: false, conquered: 0 },
    ekFindRelatedUnit: null
  };
  vm.runInNewContext(
    `${recSlice}\n${finSlice}\nthis._out = { praise: p586PraiseText, label: p586ConcreteLabel, mastered: app.EK._p586MasteredPoints, scriptCnt: app.EK._p617ScriptAssistedOk, highlights: gHighlights };`,
    sb
  );
  return sb._out;
}

// Case A: Script viewed before answer -> MUST NOT claim listening mastery
const caseA = evalListeningCase({ viewedScript: true, silentMode: false, isPerfect: false });
assert.equal(caseA.scriptCnt, 1, 'Script-viewed listening must increment _p617ScriptAssistedOk');
assert.ok(!caseA.mastered.includes('リスニング聞き取り'), 'Script-viewed listening must not add リスニング聞き取り to mastered points');
assert.ok(caseA.praise.includes('スクリプトを見て正解'), `Praise must be factual, got: ${caseA.praise}`);
const hlA = caseA.highlights.join('\n');
assert.ok(hlA.includes('スクリプトを見て正解') && !hlA.includes('聞き取り') && !hlA.includes('が身についた'), `Result highlight must not claim listening mastery: ${hlA}`);

// Case B: Silent mode -> also factual script-assisted
const caseB = evalListeningCase({ viewedScript: false, silentMode: true, isPerfect: true });
assert.equal(caseB.scriptCnt, 1, 'Silent-mode listening must increment _p617ScriptAssistedOk');
assert.ok(!caseB.mastered.includes('リスニング聞き取り'), 'Silent-mode listening must not claim audio listening mastery');
assert.ok(caseB.highlights.join('\n').includes('スクリプトを見て正解'), 'Silent-mode perfect result must include factual script-assisted note');

// Case C: Audio-only listening -> normal listening mastery preserved
const caseC = evalListeningCase({ viewedScript: false, silentMode: false, isPerfect: false });
assert.equal(caseC.scriptCnt, 0, 'Audio-only listening must keep _p617ScriptAssistedOk at 0');
assert.ok(caseC.mastered.includes('リスニング聞き取り'), 'Audio-only listening must record リスニング聞き取り');
assert.ok(caseC.highlights.join('\n').includes('リスニング聞き取り') && caseC.highlights.join('\n').includes('が身についた'), 'Audio-only listening keeps mastery highlight');

// Case D: Mixed set (other mastery + script-assisted listening)
const caseD = evalListeningCase({ viewedScript: true, silentMode: false, isPerfect: false, extraMastered: ['現在進行形'] });
const hlD = caseD.highlights.join('\n');
assert.ok(hlD.includes('現在進行形') && hlD.includes('スクリプトを見て正解') && !hlD.includes('リスニング聞き取り'), `Mixed set must keep non-script mastery and separate script note: ${hlD}`);

console.log(`PASS phase-617-fix-204-listening-script-fact-label (v${swM[1]})`);
