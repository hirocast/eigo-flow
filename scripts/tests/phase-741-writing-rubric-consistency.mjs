import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const wcSrc = fs.readFileSync(path.join(root, 'js/eiken/writing-coach.js'), 'utf8');
const anSrc = fs.readFileSync(path.join(root, 'js/home/auto-nav-plugins.js'), 'utf8');
const awaSrc = fs.readFileSync(path.join(root, 'js/eiken/app-writing-accent.js'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

// 1. Version parity >= v666
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 666, 'expected version >= 666, got v' + swVer);

// 2. Source guards for offline vocab spell deduction & single primary CTA
assert.ok(awaSrc.includes('sp741') && awaSrc.includes('buildOfflineSpellingCoachIssues'), 'p41ScoreOfficial16 must deduct vocab on offline spelling errors');
assert.ok(wcSrc.includes('hasUnresolvedDraftGaps ? \'btn xs soft\' : \'btn xs primary\''), 'applyBtn must demote to soft when draft gaps remain');
assert.ok(anSrc.includes('needsRewrite741 ? \'btn soft\' : \'btn primary\''), 'bottom Next CTA must demote to soft when rewrite CTA is primary');

// 3. Behavioral VM test for 1-reason 19-word essay with spelling error "wurds"
function makeNode(tag, cls) {
  return {
    tagName: String(tag || 'div').toUpperCase(),
    className: cls || '',
    dataset: {},
    hidden: false,
    textContent: '',
    style: {},
    children: [],
    appendChild(c) { this.children.push(c); return c; },
    remove() {},
    querySelector(sel) {
      if (sel.startsWith('.')) {
        const cn = sel.slice(1);
        return this.children.find((c) => String(c.className || '').split(/\s+/).includes(cn)) || null;
      }
      const tn = sel.toUpperCase();
      return this.children.find((c) => c.tagName === tn) || null;
    },
    querySelectorAll(sel) {
      const parts = sel.split(',').map((x) => x.trim());
      const out = [];
      const walk = (n) => {
        for (const c of n.children || []) {
          const hit = parts.some((p) => p.startsWith('.')
            ? String(c.className || '').split(/\s+/).includes(p.slice(1))
            : c.tagName === p.toUpperCase());
          if (hit) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    }
  };
}

const rubricOut = makeNode('div', 'p41-rubric-box');
const headRef = makeNode('div', '');
headRef.textContent = '参考スコア：13 / 16点（目安未達のため参考表示）';
rubricOut.appendChild(headRef);
const grid = makeNode('div', 'p41-rubric-grid');
[['内容', '3/4'], ['構成', '2/4'], ['語彙', '4/4'], ['文法', '4/4']].forEach(([lbl, val]) => {
  const cell = makeNode('div', 'p41-rubric-cell');
  const sp = makeNode('span', ''); sp.textContent = lbl;
  const st = makeNode('strong', ''); st.textContent = val;
  cell.appendChild(sp);
  cell.appendChild(st);
  grid.appendChild(cell);
});
rubricOut.appendChild(grid);

const docMock = {
  readyState: 'complete',
  getElementById(id) { return id === 'p41RubricOut' ? rubricOut : null; },
  createElement(tag) { return makeNode(tag, ''); },
  createTextNode(t) { return { tagName: '#TEXT', textContent: String(t) }; },
  addEventListener() {},
  querySelector() { return null; },
  querySelectorAll() { return []; }
};

const sb = {
  window: {},
  document: docMock,
  localStorage: { getItem: () => null, setItem: () => {} },
  setTimeout,
  clearTimeout,
  console
};
sb.window = sb;
sb.globalThis = sb;
vm.runInNewContext(wcSrc, sb);

const reproTxt = 'I think students should read more books. First, reading books really helps us learn many new wurds every day.';
const reproIssues = [
  { id: 'rule_opinion_word_count_short', category: '語数', bad: '19語', reasonJa: '25語以上にしよう' },
  { id: 'rule_opinion_second_reason', category: '構成', bad: '理由1つ', reasonJa: '理由を2つ入れよう' },
  { id: 'lt_spell_1', category: 'スペル', bad: 'wurds', replacement: 'words', reasonJa: 'スペルを確認' }
];

const basis = sb.EigoFlowWritingCoach.buildWritingCriterionBasis(reproTxt, false, reproIssues);
assert.equal(basis.length, 4);
assert.ok(!basis[0].text.includes('明確に書けています'), 'Content must NOT praise when short & only 1 reason: ' + basis[0].text);
assert.ok(basis[0].text.includes('19語') && basis[0].text.includes('理由を2つ'), 'Content must cite word-count & 2-reason gap: ' + basis[0].text);
assert.ok(basis[2].text.includes('スペルミスが1件'), 'Vocab must cite spelling error: ' + basis[2].text);
assert.ok(basis[3].text.includes('文法の誤りは検出されませんでした'), 'Grammar must NOT mix in word-count/spelling issues: ' + basis[3].text);

// Sync displayed Vocabulary cell from 4/4 -> 3/4 and total from 13 -> 12
sb.EigoFlowWritingCoach.renderRubricBasis717(reproTxt, false, reproIssues);
const vocabStrong = grid.children[2].children[1];
assert.equal(vocabStrong.textContent, '3/4', 'Displayed Vocab cell must drop from 4/4 to 3/4 on spelling error');
assert.ok(headRef.textContent.includes('12 / 16点'), 'Displayed total score must update to 12 / 16点: ' + headRef.textContent);

// Calling renderRubricBasis717 a second time on same cells must NOT double-deduct
sb.EigoFlowWritingCoach.renderRubricBasis717(reproTxt, false, reproIssues);
assert.equal(vocabStrong.textContent, '3/4', 'Re-rendering basis must not double-deduct Vocab');

console.log('phase-741-writing-rubric-consistency: ALL PASS');
