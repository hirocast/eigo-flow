import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const g3Src = fs.readFileSync('js/data/g3-master-pack.js', 'utf8');
const atSrc = fs.readFileSync('js/data/answer-translation-data.js', 'utf8') + '\n' + fs.readFileSync('js/core/answer-translation.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 1. Version parity >= v300
const swM = swSrc.match(/eigo-flow-v(\d+)/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 300, 'sw.js & js/app.js must match and be >= v300');

// 2. #515: ev3_67 uses cue -> reasoning -> answer path, grammar name only as supplement, no 美術館 mismatch
const sb = { console };
sb.globalThis = sb;
sb.window = sb;
vm.createContext(sb);
vm.runInContext(g3Src, sb);
vm.runInContext(atSrc, sb);
const g3Vocab = sb.EIGO_FLOW_G3_MASTER.vocab;
const ev367 = g3Vocab.find((x) => x.id === 'ev3_67');
assert.ok(ev367, 'ev3_67 must exist');
assert.ok(ev367.exp.includes('opens today') && ev367.exp.includes('→') && ev367.exp.includes('what time'), '#515: ev3_67 must explain opens today -> what time');
assert.ok(!ev367.exp.includes('美術館'), '#515: ev3_67 must not duplicate mismatched 美術館 translation');
assert.ok(ev367.exp.indexOf('間接疑問文') > ev367.exp.indexOf('what time'), '#515: grammar term must be a trailing supplement');

// 3. No grammar-name + full-translation-only pattern remaining in g3-master-pack
assert.ok(!/間接疑問文「[^」]+」→/.test(g3Src), '#515: no grammar-name + quote-only exp remaining');

// 4. Functional tests on answer-translation.js: dedupe duplicate JA translation & skip redundant reasoning box
const api = sb.EigoFlowAnswerTranslation;
const rIndirect = api.deriveReasoningPath('Do you know (   ) the museum opens today?', '間接疑問文', 'what time');
assert.ok(rIndirect.includes('opens') && rIndirect.includes('what time'), '#515: deriveReasoningPath handles indirect question');

function makeMockDoc(expText, qText) {
  const children = [
    { tagName: 'DIV', className: 'p268-result-heading', textContent: '⭕ 正解！「what time」', getAttribute: () => null },
    { tagName: 'DIV', className: 'p268-explain-body', textContent: expText, getAttribute: () => null, parentNode: null, nextSibling: null }
  ];
  const box = {
    hidden: false,
    children,
    querySelector: (sel) => children.find((c) => sel.includes(c.className)) || null,
    appendChild: (node) => { node.parentNode = box; children.push(node); },
    insertBefore: (node, ref) => { node.parentNode = box; const i = children.indexOf(ref); children.splice(i >= 0 ? i : children.length, 0, node); }
  };
  children[1].parentNode = box;
  return {
    getElementById: (id) => (id === 'ekExplainBox' ? box : null),
    querySelector: (sel) => (sel.includes('.ek-q-box') ? { textContent: qText } : null),
    createElement: (tag) => ({ tagName: tag.toUpperCase(), className: '', style: { cssText: '' }, textContent: '' }),
    _box: box
  };
}

// Skip duplicate translation when exp already contains exact JA translation
const docDup = makeMockDoc('今日博物館が何時に開くか知っていますか？', 'Do you know (   ) the museum opens today?');
assert.equal(api.applyAnswerTranslation(docDup), false, '#515: must skip duplicate translation line');

// Insert translation once when exp uses cue-based reasoning (ev3_67)
const docClean = makeMockDoc(ev367.exp, ev367.q);
assert.equal(api.applyAnswerTranslation(docClean), true, '#515: must insert single clean translation line');
assert.equal(api.applyAnswerReasoning(docClean), false, '#515: must skip redundant reasoning box when exp already has 手がかり→');

console.log('PASS: phase-353-explanation-reasoning-dedupe-issue515');
