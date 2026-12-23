import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const wcSrc = fs.readFileSync(path.join(root, 'js/eiken/writing-coach.js'), 'utf8');
const anSrc = fs.readFileSync(path.join(root, 'js/home/auto-nav-plugins.js'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

// 1. Version sync >= v644
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 644, 'expected version >= 644, got v' + swVer);

// 2. Source guards
assert.ok(wcSrc.includes('isDupPerfectPraise717') && wcSrc.includes('renderRubricBasis717'), 'writing-coach.js must dedupe full-score praise and render 4-criterion basis');
assert.ok(anSrc.includes('botBtn.disabled = false;') && anSrc.includes('p717-readonly-next-note'), 'auto-nav-plugins.js must keep Next button enabled in readonly mode with note');

// 3. Behavioral VM test: buildWritingCriterionBasis + renderRubricBasis717
function makeNode(tag, cls) {
  return {
    tagName: String(tag || 'div').toUpperCase(),
    className: cls || '',
    hidden: false,
    textContent: '',
    style: {},
    children: [],
    appendChild(c) { this.children.push(c); return c; },
    remove() {},
    querySelector(sel) {
      const cn = sel.startsWith('.') ? sel.slice(1) : '';
      return this.children.find((c) => cn && String(c.className || '').split(/\s+/).includes(cn)) || null;
    },
    querySelectorAll(sel) {
      if (sel === 'div') return this.children.filter((c) => c.tagName === 'DIV');
      return [];
    }
  };
}

const rubricOut = makeNode('div', 'p41-rubric-box');
const genericPraiseDiv = makeNode('div', '');
genericPraiseDiv.textContent = '💡 満点アドバイス：💯 英検3級公式4観点すべて満点基準クリア（お題適合・文構造もOK）！本番でも自信を持って書けます！';
rubricOut.appendChild(genericPraiseDiv);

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

const emailTxt = 'Thank you for your e-mail. I joined the soccer club because I love playing sports with friends. Do you play soccer? When do you practice?';
const basisEmail = sb.EigoFlowWritingCoach.buildWritingCriterionBasis(emailTxt, true, 0);
assert.equal(basisEmail.length, 4, 'must produce 4 criterion basis items');
assert.deepEqual(Array.from(basisEmail, (b) => b.label), ['内容', '構成', '語彙', '文法']);
assert.ok(basisEmail[0].text.includes('逆質問（2つ）'), 'email content basis must cite 2 reverse questions: ' + basisEmail[0].text);
assert.ok(basisEmail[2].text.includes('目安内'), 'email vocab basis must confirm word count in range: ' + basisEmail[2].text);
assert.ok(basisEmail[3].text.includes('誤りは検出されませんでした'), 'grammar basis must confirm 0 errors');

sb.EigoFlowWritingCoach.renderRubricBasis717(emailTxt, true, 0);
const basisBox = rubricOut.querySelector('.p717-rubric-basis');
assert.ok(basisBox && basisBox.children.length === 4, 'rubric basis box must render 4 rows inside #p41RubricOut');
assert.equal(genericPraiseDiv.hidden, true, 'redundant generic full-score advice line must be hidden when 0 issues');

const opinionTxt = 'I think students should study English. First, it helps us talk with people around the world. Second, we can enjoy many movies and books in English.';
const basisOp = sb.EigoFlowWritingCoach.buildWritingCriterionBasis(opinionTxt, false, 0);
assert.ok(basisOp[0].text.includes('自分の立場と理由'), 'opinion content basis must cite stance & reasons');
assert.ok(basisOp[1].text.includes('3文構成'), 'opinion structure basis must cite 3-sentence structure');

console.log('phase-717-writing-rubric-basis-and-readonly-next: ALL PASS');
