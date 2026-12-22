import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const runSrc = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-run.js'), 'utf8');
const recSrc = fs.readFileSync(path.join(root, 'js/eiken/eiken-answer-recorder.js'), 'utf8');
const fbSrc = fs.readFileSync(path.join(root, 'js/core/answer-feedback.js'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

// 1. Version sync >= v606
const swM = swSrc.match(/eigo-flow-v(\d+)/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 606, `sw/app version must match >= 606 (got sw=${swM?.[1]}, app=${appM?.[1]})`);

// 2. revealListeningAfterAnswer always hides scriptJaEl (never duplicates #ekExplainBox even when scriptJa is absent)
assert.ok(runSrc.includes('if (jaGuideText && it.exp) scriptJaEl.hidden = true;'), 'revealListeningAfterAnswer must hide scriptJaEl even when only it.exp exists');

// 3. Behavioral test of answer-feedback.js: dedupeListeningFeedback + single praise consolidation
class FakeEl {
  constructor(tag, cls = '', text = '') {
    this.tagName = String(tag || 'div').toUpperCase();
    this.className = cls;
    this.children = [];
    this.parentNode = null;
    this.dataset = {};
    this.style = {};
    this.hidden = false;
    this._text = text;
  }
  get textContent() {
    return this._text + this.children.map((c) => c.textContent).join('');
  }
  set textContent(v) {
    this._text = String(v == null ? '' : v);
    this.children = [];
  }
  appendChild(node) {
    if (node.parentNode) node.parentNode.removeChild(node);
    node.parentNode = this;
    this.children.push(node);
    return node;
  }
  removeChild(node) {
    const i = this.children.indexOf(node);
    if (i >= 0) this.children.splice(i, 1);
    node.parentNode = null;
    return node;
  }
  matchesClass(sel) {
    const cls = sel.replace(/^\./, '');
    return this.className.split(/\s+/).includes(cls);
  }
  querySelectorAll(selector) {
    const sels = selector.split(',').map((s) => s.trim()).filter(Boolean);
    const out = [];
    const walk = (node) => {
      for (const ch of node.children) {
        if (sels.some((sel) => sel.startsWith('.') ? ch.matchesClass(sel) : ch.tagName === sel.toUpperCase())) {
          out.push(ch);
        }
        walk(ch);
      }
    };
    walk(this);
    return out;
  }
  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null;
  }
}

const playBody = new FakeEl('div');
const scriptText = 'A: How much is this jacket? B: It is two hundred dollars. Q: How much is the jacket?';
const scriptBox1 = new FakeEl('div', 'ek-passage p728-script-box');
scriptBox1.appendChild(new FakeEl('div', 'p668-script-head', '📄 文字で見る（スクリプト）'));
scriptBox1.appendChild(new FakeEl('div', 'p728-script-body', scriptText));
const scriptJa1 = new FakeEl('div', 'sub p465-script-ja', '🇯🇵 和訳・内容ポイント：\nジャケットは200ドル');
scriptBox1.appendChild(scriptJa1);
playBody.appendChild(scriptBox1);

const scriptBox2 = new FakeEl('div', 'ek-passage p728-script-box');
scriptBox2.appendChild(new FakeEl('div', 'p728-script-body', scriptText));
playBody.appendChild(scriptBox2);

const explainBox = new FakeEl('div');
explainBox.dataset.scriptUsed = '1';
explainBox.appendChild(new FakeEl('div', 'p268-result-heading', '⭕ 正解！'));
const dupScriptInExplain = new FakeEl('div', 'p268-explain-body', scriptText);
explainBox.appendChild(dupScriptInExplain);
const metaRow = new FakeEl('div', 'p547-meta-notice-row');
const praiseChip = new FakeEl('span', 'p586-praise-chip p547-meta-chip is-ok', '📖 スクリプトを見て正解！（次は音だけで挑戦しよう）');
metaRow.appendChild(praiseChip);
explainBox.appendChild(metaRow);
const fsrsBadge = new FakeEl('span', 'p547-meta-chip is-info', '🧠 忘却曲線で定着（即答マスター）: 次回 6日後 / 安定度 7日');
explainBox.appendChild(fsrsBadge);

const sb = {
  console,
  setTimeout,
  document: {
    body: new FakeEl('body'),
    documentElement: new FakeEl('html'),
    getElementById: (id) => (id === 'ekExplainBox' ? explainBox : id === 'ekPlayBody' ? playBody : null),
    createElement: (tag) => new FakeEl(tag),
  },
  MutationObserver: class { observe() {} },
};
sb.window = sb;
sb.globalThis = sb;
vm.createContext(sb);
vm.runInContext(fbSrc, sb);

sb.EigoFlowAnswerFeedback.refineAnswerFeedback(Date.now());

assert.equal(scriptBox1.hidden, false, 'Primary script box remains visible');
assert.equal(scriptBox2.hidden, true, 'Duplicate script box must be hidden');
assert.equal(scriptJa1.hidden, true, 'scriptJaEl inside scriptBox must be hidden once #ekExplainBox is shown');
assert.equal(dupScriptInExplain.hidden, true, 'Verbatim script repeat inside #ekExplainBox must be hidden');
assert.equal(fsrsBadge.hidden, true, 'FSRS badge must not turn into a second praise line when .p586-praise-chip already exists');
assert.equal(fsrsBadge.textContent, '', 'Suppressed FSRS badge text must be empty');

// 4. Behavioral check of eiken-answer-recorder.js: listening correct keeps 1 praise (no heading fast-merge + no duplicate speed praise chip)
assert.ok(recSrc.includes("item._part !== 'listening'"), 'eiken-answer-recorder must not merge fast-praise into heading on listening');
assert.ok(recSrc.includes('isDupLisPraise675'), 'eiken-answer-recorder must suppress duplicate praise-like speed chip on listening');

console.log('phase-675-listening-explain-dedupe: PASS');
