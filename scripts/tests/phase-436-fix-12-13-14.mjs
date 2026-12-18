// Phase 436 behavioral regression test for logs#12, logs#13, logs#14
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

// 1. #12: Listening explanation renumbering (no 1 -> 3 -> 4 -> 5 gap) & deduplication
{
  const studySrc = (read('js/eiken/app-eiken-study.js') + '\n' + read('js/eiken/eiken-answer-recorder.js'));
  assert.ok(/seq439/.test(studySrc) || /\.replace\(\/\(\^\|\\s\)3\\\.\//.test(studySrc), 'p650BuildListeningPointLine must renumber sequentially after removing 2. 和訳');
  assert.ok(/seq439/.test(studySrc) || /\.replace\(\/\(\^\|\\s\)4\\\.\//.test(studySrc), 'p650BuildListeningPointLine must renumber sequentially');
  assert.ok(/seq439/.test(studySrc) || /\.replace\(\/\(\^\|\\s\)5\\\.\//.test(studySrc), 'p650BuildListeningPointLine must renumber sequentially');

  // Behavioral check of dedupeListeningFeedback
  const fbSrc = read('js/core/answer-feedback.js');
  const sandbox = { window: {}, globalThis: {} };
  sandbox.window = sandbox;
  vm.runInNewContext(fbSrc, sandbox);
  const api = sandbox.EigoFlowAnswerFeedback || sandbox.window.EigoFlowAnswerFeedback;
  assert.ok(api && typeof api.dedupeListeningFeedback === 'function', 'dedupeListeningFeedback exported');

  const mkNode = (text, cls = '') => ({ textContent: text, className: cls, hidden: false });
  const heading = mkNode('❌ おしい！正解は 3番「At the library.」だよ（あとでリベンジ）', 'p268-result-heading');
  const lp = mkNode('🎧 聞き取りポイント（思考の道筋）：1. 根拠文：We will meet at the library. 2. 考え方：場所を確認。 3. 熟語・構文：at the library 4. 誤答の落とし穴：parkは昨日の話。', 'p650-listening-point');
  const ansRow = mkNode('⭕ 正解：「At the library.」');
  const wrongRow = mkNode('❌「At the park.」が間違いの理由：1. 根拠文：We will meet at the library. 2. 和訳：図書館で会います。 3. 考え方：場所を確認。 4. 熟語・構文：at the library 5. 誤答の落とし穴：parkは昨日の話。');
  const compareCard = { children: [ansRow, wrongRow] };
  const fakeBox = {
    querySelector(sel) {
      if (sel === '.p268-result-heading') return heading;
      if (sel === '.p650-listening-point') return lp;
      if (sel === '.ek-compare-card') return compareCard;
      return null;
    }
  };
  const changed = api.dedupeListeningFeedback(fakeBox);
  assert.ok(changed >= 2, 'dedupeListeningFeedback must hide duplicate answer row and replace duplicated explanation');
  assert.equal(ansRow.hidden, true, 'duplicate ⭕ 正解 row must be hidden when heading already shows answer');
  assert.ok(wrongRow.textContent.includes('At the park.'), 'wrong reason must reference the learner chosen option');
  assert.ok(!wrongRow.textContent.includes('1. 根拠文'), 'wrong reason must not repeat full numbered listening explanation');
  assert.ok(!wrongRow.textContent.includes('At the library.'), 'wrong reason must not repeat correct answer again');
}

// 2. #13: Wrong-answer sticky bar has clickable scroll-to-choices button & primary-sized Skip CTA
{
  const studySrc = (read('js/eiken/app-eiken-study.js') + '\n' + read('js/eiken/eiken-answer-recorder.js'));
  assert.match(studySrc, /promptBanner\s*=\s*document\.createElement\('button'\)/, '#ekFixPromptBanner must be a real clickable button');
  assert.match(studySrc, /promptBanner\.onclick\s*=/, '#ekFixPromptBanner must have a click handler to scroll to choices/chips');
  assert.match(studySrc, /skipBtn\.className\s*=\s*'btn primary p654-skip-fix-btn'/, '#btnEkSkipFix must be promoted to primary button');
  const cssSrc = read('css/styles.css');
  assert.match(cssSrc, /#ekNextStickyBar\s+#btnEkSkipFix\s*\{[^}]*flex:\s*1\s+1\s+auto/, '#btnEkSkipFix must flex-grow as the largest element');
  assert.match(cssSrc, /#ekNextStickyBar\s+#ekFixPromptBanner\s*\{[^}]*flex:\s*0\s+0\s+auto/, '#ekFixPromptBanner must stay compact secondary button');
}

// 3. #14: Reading result card full-width & keep-all, single primary CTA, no duplicate Home button, Home goal-met contrast
{
  const cssSrc = read('css/styles.css');
  assert.match(cssSrc, /\.ek-breakdown\s*>\s*\.p116-grade-card,\s*\.ek-breakdown\s*>\s*\.k13-res-card\s*\{[^}]*grid-column:\s*1\s*\/\s*-1/, 'reading result cards must span full grid width');
  assert.match(cssSrc, /\.k13-step-pill,\s*\.k13-master-stamp\s*\{[^}]*word-break:\s*keep-all/, 'step pills must prevent mid-word wrapping');
  assert.match(cssSrc, /#viewHome\s+\.p85-hero-card\[data-goal-met="1"\]/, 'Home goal-met hero card must have contrast rules');

  const unifySrc = read('js/home/numeric-display-unify.js');
  const sandbox = { window: {}, globalThis: {} };
  sandbox.window = sandbox;
  vm.runInNewContext(unifySrc, sandbox);
  const api = sandbox.EigoFlowNumericDisplayUnify;
  assert.ok(api && typeof api.enforceResultActionHierarchy === 'function', 'enforceResultActionHierarchy exported');
  assert.ok(api && typeof api.applyHomeGoalMetHierarchy === 'function', 'applyHomeGoalMetHierarchy exported');

  const mkBtn = (text, classes = []) => {
    const set = new Set(classes);
    return {
      textContent: text,
      hidden: false,
      classList: {
        contains: (c) => set.has(c),
        add: (c) => set.add(c),
        remove: (c) => set.delete(c)
      }
    };
  };
  const b1 = mkBtn('▶ 次のプリントへ進む', ['btn', 'primary']);
  const b2 = mkBtn('🗣️ 重ね音読で獲得', ['btn', 'primary']);
  const bHome1 = mkBtn('🏠 ホームへ', ['btn', 'soft']);
  const bHome2 = mkBtn('🏠 ホームへ戻る', ['btn', 'soft']);
  const wrap = { hidden: false, querySelectorAll: () => [b1, b2, bHome1, bHome2] };
  const fakeDoc = { getElementById: (id) => (id === 'ekResultWrap' ? wrap : null) };
  const changes = api.enforceResultActionHierarchy(fakeDoc);
  assert.equal(changes, 2, 'must demote second primary button and hide duplicate home button');
  assert.equal(b1.classList.contains('primary'), true);
  assert.equal(b2.classList.contains('primary'), false);
  assert.equal(b2.classList.contains('soft'), true);
  assert.equal(bHome1.hidden, false);
  assert.equal(bHome2.hidden, true);

  // Home goal-met attribute propagation
  const attrsHero = {};
  const attrsHome = {};
  const mkAttrEl = (bag) => ({ getAttribute: (k) => bag[k], setAttribute: (k, v) => { bag[k] = v; } });
  const fakeHomeDoc = {
    querySelector: (sel) => (sel === '#viewHome .p85-hero-card' ? mkAttrEl(attrsHero) : null),
    getElementById: (id) => (id === 'viewHome' ? mkAttrEl(attrsHome) : null)
  };
  assert.equal(api.applyHomeGoalMetHierarchy(fakeHomeDoc, true), true);
  assert.equal(attrsHero['data-goal-met'], '1');
  assert.equal(attrsHome['data-goal-met'], '1');
}

console.log('PASS phase-436-fix-12-13-14');
