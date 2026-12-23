// Phase 747 behavior regression test:
// Grade 3 writing rubric must:
// 1. Not deduct Grammar score for spelling-only issues (hasGrammarErr excludes spelling)
// 2. Sync Grammar cell to 4/4 and recompute /16 total when 0 grammar errors are detected
// 3. Never say "理由を2つに増やそう" when First/Second 2 reasons already exist (21-word repro)
// 4. Hide redundant "💡 満点アドバイス：" line when primary warning/issues exist (single next step)

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const gradingSrc = fs.readFileSync('js/core/grading.js', 'utf8');
const coachSrc = fs.readFileSync('js/eiken/writing-coach.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 673, 'expected version >= 673, got v' + swVer);

function makeNode(tag, text) {
  const n = {
    tagName: String(tag || 'DIV').toUpperCase(),
    className: '',
    textContent: text || '',
    hidden: false,
    dataset: {},
    style: {},
    children: [],
    appendChild(c) { this.children.push(c); return c; },
    remove() {},
    querySelector(sel) {
      if (sel.startsWith('.')) {
        const cls = sel.slice(1);
        return this.querySelectorAll(sel)[0] || null;
      }
      return this.children.find((c) => c.tagName === sel.toUpperCase()) || null;
    },
    querySelectorAll(sel) {
      const parts = sel.split(',').map((s) => s.trim());
      const out = [];
      const walk = (node) => {
        for (const c of node.children || []) {
          const hit = parts.some((p) =>
            p.startsWith('.') ? String(c.className || '').split(/\s+/).includes(p.slice(1)) : c.tagName === p.toUpperCase()
          );
          if (hit) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    }
  };
  return n;
}

const rubricOut = makeNode('div');
const warnHead = makeNode('div');
warnHead.className = 'p309-writing-warn-head';
const totalDiv = makeNode('div', '参考スコア：10 / 16点（目安未達のため参考表示）');
warnHead.appendChild(totalDiv);
rubricOut.appendChild(warnHead);

function makeCell(label, scoreText) {
  const c = makeNode('div');
  c.className = 'p41-rubric-cell';
  c.appendChild(makeNode('span', label));
  c.appendChild(makeNode('strong', scoreText));
  return c;
}
const cContent = makeCell('内容', '3/4');
const cStruct = makeCell('構成', '4/4');
const cVocab = makeCell('語彙', '4/4');
const cGrammar = makeCell('文法', '1/4');
rubricOut.appendChild(cContent);
rubricOut.appendChild(cStruct);
rubricOut.appendChild(cVocab);
rubricOut.appendChild(cGrammar);

const dupAdvice = makeNode('div', '💡 満点アドバイス：意見＋理由2つ（First / Second）を足して内容を充実させよう！');
rubricOut.appendChild(dupAdvice);

const sb = {
  window: {},
  document: {
    getElementById(id) { return id === 'p41RubricOut' ? rubricOut : null; },
    createElement(tag) { return makeNode(tag); },
    createTextNode(t) { return { textContent: t }; }
  },
  console
};
sb.window = sb;
sb.globalThis = sb;
vm.runInNewContext(gradingSrc, sb);
vm.runInNewContext(coachSrc, sb);

// 1. hasGrammarErr must ignore spelling-only issues
assert.equal(
  sb.EigoFlowGrading.hasGrammarErr(['スペル確認: wurds → words'], ['⚠ スペル確認：「idears」']),
  false,
  'spelling-only issues must NOT count as grammar errors'
);
assert.equal(
  sb.EigoFlowGrading.hasGrammarErr([], ['⚠ 文法「He don\'t」：doesn\'t にします']),
  true,
  'real grammar issues must still count as grammar errors'
);

// 2. Exact repro input: 21 words, 2 reasons (First + Second), 2 spelling errors (wurds / idears), 0 grammar errors
const reproTxt = 'I think students should read more books. First, reading is fun and we learn many wurds. Second, books give new idears.';
const reproIssues = [
  { id: 'lt_spell_1', category: 'スペル', bad: 'wurds', suggestion: 'words' },
  { id: 'lt_spell_2', category: 'スペル', bad: 'idears', suggestion: 'ideas' }
];
const basis = sb.EigoFlowWritingCoach.buildWritingCriterionBasis(reproTxt, false, reproIssues);
const contentBasis = basis.find((b) => b.label === '内容');
const vocabBasis = basis.find((b) => b.label === '語彙');
const grammarBasis = basis.find((b) => b.label === '文法');

assert.ok(contentBasis && contentBasis.text.includes('語数が足りないため'), 'content basis must state word count shortage');
assert.ok(!contentBasis.text.includes('理由を2つに増やそう'), 'must NOT say 理由を2つに増やそう when First+Second already exist');
assert.ok(vocabBasis && vocabBasis.text.includes('スペルミスが2件'), 'vocab basis must report 2 spelling errors');
assert.ok(grammarBasis && grammarBasis.text.includes('文法の誤りは検出されませんでした'), 'grammar basis must report 0 grammar errors');

// 3. DOM sync must adjust Vocab (4->2), sync Grammar (1->4), update total (3+4+2+4 = 13/16), and hide redundant advice
sb.EigoFlowWritingCoach.renderRubricBasis717(reproTxt, false, reproIssues);
assert.equal(cVocab.querySelector('strong').textContent, '2/4', 'Vocab must deduct 2 for 2 spelling errors');
assert.equal(cGrammar.querySelector('strong').textContent, '4/4', 'Grammar must sync to 4/4 when 0 grammar errors detected');
assert.ok(totalDiv.textContent.includes('13 / 16点'), `Total must resync to 13 / 16点, got: ${totalDiv.textContent}`);
assert.equal(dupAdvice.hidden, true, 'Redundant 満点アドバイス line must be hidden when primary warning/issues exist');

console.log('PASS: phase-747-writing-rubric-grammar-and-next verified');
