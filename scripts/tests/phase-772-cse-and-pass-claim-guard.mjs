import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const finishSrc = fs.readFileSync('js/eiken/app-eiken-finish.js', 'utf8');
const rallySrc = fs.readFileSync('js/fluency/app-fluency-rally.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swV = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appV = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swV, appV, 'sw.js and js/app.js versions must match');
assert.ok(swV >= 698, `version must be >= 698, got v${swV}`);

// 1. Verify app-eiken-finish.js gates "合格ライン達成！" strictly to full mocks (>=20Q)
assert.ok(finishSrc.includes("const isFullMock772 = app.EK.kind === 'mock' && total >= 20;"), 'app-eiken-finish.js must gate pass claim to full mocks >=20Q');
assert.ok(finishSrc.includes("isFullMock772 ? '🎉 合格ライン達成！' : '👍 6割以上をクリア！'"), 'single-part / small-set 60%+ badge must not claim exam pass');

// 2. Behavioral test of Phase 23 CSE card wrapper in app-fluency-rally.js
function makeEl(tag, attrs, ...children) {
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    id: (attrs && attrs.id) || '',
    className: (attrs && attrs.class) || '',
    children: children.flat().filter(Boolean),
    textContent: '',
    insertBefore(n, ref) {
      const i = this.children.indexOf(ref);
      if (i >= 0) this.children.splice(i, 0, n);
      else this.children.unshift(n);
      return n;
    }
  };
  const flat = children.flat().filter((c) => c != null);
  if (flat.length === 1 && typeof flat[0] === 'string') node.textContent = flat[0];
  return node;
}
function collectText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (node.children && node.children.length) return node.children.map(collectText).join('\n');
  return node.textContent || '';
}

// Extract the Phase 23 CSE block from app-fluency-rally.js and run it for (a) 10Q listening and (b) 30Q full mock
const p23Start = rallySrc.indexOf('const P23_CSE_SPEC = {');
const p23End = rallySrc.indexOf('// PHASE 24:', p23Start);
assert.ok(p23Start > 0 && p23End > p23Start, 'Must locate Phase 23 CSE block in app-fluency-rally.js');
const p23Snippet = rallySrc.slice(p23Start, p23End);

function runCseScenario(ek) {
  const bd = makeEl('div', { id: 'ekResBreakdown' });
  let wrappedFn = () => {};
  const app = {
    EK: ek,
    wrapFn(_name, factory) { wrappedFn = factory(() => {}); }
  };
  const sb = {
    app,
    $: (id) => (id === 'ekResBreakdown' ? bd : null),
    el: makeEl,
    Math
  };
  vm.runInNewContext(p23Snippet, sb);
  wrappedFn();
  return collectText(bd);
}

// Scenario A: Grade 3 Listening 10Q, 6/10 -> must NOT claim 合格基準 +, must show ±158点, リスニング10問, 未受験の筆記・面接, 合否を保証しません
const txt10 = runCseScenario({ grade: '3', kind: 'part', partKey: 'listening', ok: 6, queue: new Array(10).fill({}) });
assert.ok(!txt10.includes('合格基準 +'), `10Q listening must not claim definitive 合格基準 +, got: ${txt10}`);
assert.ok(txt10.includes('±158点'), `10Q Grade 3 CSE must show ±158点 swing, got: ${txt10}`);
assert.ok(txt10.includes('リスニング10問だけからの参考換算'), `10Q listening must state single-part premise, got: ${txt10}`);
assert.ok(txt10.includes('未受験の筆記・面接は含まれず、合否を保証しません'), `Grade 3 single-part must state unassessed sections & disclaimer, got: ${txt10}`);

// Scenario B: Grade 3 Full Mock 30Q, 24/30 -> shows 合格基準 + and mock disclaimer
const txtMock = runCseScenario({ grade: '3', kind: 'mock', partKey: 'mock', ok: 24, queue: new Array(30).fill({}) });
assert.ok(txtMock.includes('合格基準 +'), `30Q full mock may show 合格基準 +, got: ${txtMock}`);
assert.ok(txtMock.includes('本番の合否を保証しません'), `Full mock must still include disclaimer, got: ${txtMock}`);

console.log('PASS phase-772-cse-and-pass-claim-guard');
