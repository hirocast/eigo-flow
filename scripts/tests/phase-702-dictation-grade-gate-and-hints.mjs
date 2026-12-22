import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const dictJs = fs.readFileSync('js/fluency/study-suite-rlu-dictation.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((appSrc.match(/v(6\d\d|[7-9]\d\d)/) || [])[1]);
assert.equal(swVer, appVer, `sw(v${swVer}) and app(v${appVer}) must match`);
assert.ok(swVer >= 630, `expected >= v630, got v${swVer}`);

function makeEl(tag, attrs, ...children) {
  attrs = attrs || {};
  const listeners = {};
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    value: attrs.value || '',
    placeholder: attrs.placeholder || '',
    open: false,
    textContent: '',
    style: { cssText: attrs.style || '', color: '', borderColor: '', background: '' },
    children: [],
    onclick: attrs.onclick || null,
    appendChild(c) { if (c != null) node.children.push(c); return c; },
    addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    dispatch(ev) { (listeners[ev] || []).forEach(fn => fn({ target: node })); },
    click() { if (typeof node.onclick === 'function') node.onclick(); node.dispatch('click'); },
    showModal() { node.open = true; },
    close() { node.open = false; },
    set innerHTML(v) { if (v === '') { node.children = []; node.textContent = ''; } },
    get innerHTML() { return ''; },
    querySelectorAll(sel) {
      const out = [];
      const cls = sel.startsWith('.') ? sel.slice(1) : null;
      const tagM = !cls && !sel.startsWith('#') ? sel.toUpperCase() : null;
      const walk = (n) => {
        for (const c of n.children || []) {
          if (typeof c === 'string') continue;
          if (cls && String(c.className || '').split(/\s+/).includes(cls)) out.push(c);
          else if (tagM && c.tagName === tagM) out.push(c);
          walk(c);
        }
      };
      walk(node);
      return out;
    },
    allText() {
      let t = node.textContent || '';
      for (const c of node.children || []) {
        if (typeof c === 'string') t += ' ' + c;
        else if (c && typeof c.allText === 'function') t += ' ' + c.allText();
      }
      return t;
    }
  };
  for (const ch of children.flat()) {
    if (ch == null) continue;
    if (typeof ch === 'string' || typeof ch === 'number') node.textContent += String(ch);
    else node.children.push(ch);
  }
  return node;
}

const dlg = makeEl('dialog', { id: 'p111DictationDlg' });
const appCtx = {
  el: makeEl,
  $: (id) => (id === 'p111DictationDlg' ? dlg : null),
  sfx: { tap() {}, ok() {}, ng() {} },
  toast() {},
  soundAllowed: () => false,
  speakNow() {},
  saveData() {},
  p104RecordFsrs() {},
  kmState: () => ({}),
  p102DetectConnectedSpeech: () => ({ items: [] })
};

const vmCtx = {
  window: {
    EIGO_FLOW_STORY_READERS: {
      STORIES: [
        {
          id: 'st_kyoto',
          grade: '4',
          sentences: [
            { en: 'Last summer, Riku visited his grandparents in Kyoto.', ja: '去年の夏、リクは京都の祖父母を訪ねました。' },
            { en: 'He wanted to see the old big temple.', ja: '彼は古いお寺を見たかったのです。' }
          ]
        }
      ]
    }
  },
  document: { getElementById: appCtx.$, body: makeEl('body') },
  setTimeout: () => 0,
  Date, Math, Array, Object, String, Number, Boolean, RegExp
};
vmCtx.window.window = vmCtx.window;
vm.runInNewContext(dictJs, vmCtx);

const scriptText = 'Last summer, Riku visited his grandparents in Kyoto.\nHe wanted to see the old big temple.';
vmCtx.window.EigoFlowStudySuite.openSentenceDictationModal(appCtx, scriptText, '京都の旅');

// Sentence 1: type wrong word ("went" instead of "visited") and click action button -> must grade in-place, NOT advance
const inputs1 = dlg.querySelectorAll('input');
assert.ok(inputs1.length >= 2, 'sentence 1 should have >= 2 cloze blanks');
inputs1[0].value = 'Last';
inputs1[1].value = 'went';
const btn1 = dlg.querySelectorAll('.p526-dict-next-btn')[0];
assert.ok(btn1.textContent.includes('答え合わせ'), `before grading, button must say 答え合わせ, got: ${btn1.textContent}`);
btn1.click();

// Still on sentence 1 (文 1 / 2), reveal box shows comparison + JA translation + specific hint
const txtAfterCheck1 = dlg.allText();
assert.ok(txtAfterCheck1.includes('文 1 / 2'), 'must stay on sentence 1 after wrong input check');
assert.ok(txtAfterCheck1.includes('あなたの入力：went'), 'reveal must show user wrong input');
assert.ok(txtAfterCheck1.includes('去年の夏、リクは京都の祖父母を訪ねました。'), 'reveal must show Japanese translation from EIGO_FLOW_STORY_READERS');
const btn1Next = dlg.querySelectorAll('.p526-dict-next-btn')[0];
assert.ok(btn1Next.textContent.includes('次の文へ'), 'after grading, button promotes to 次の文へ');

// Click 次の文へ -> moves to sentence 2
btn1Next.click();
assert.ok(dlg.allText().includes('文 2 / 2'), 'second click advances to sentence 2');

// Sentence 2: leave empty and click button -> must NOT jump to result; must show empty notice + JA + word-specific hints for wanted/temple
const btn2 = dlg.querySelectorAll('.p526-dict-next-btn')[0];
btn2.click();
const txtAfterCheck2 = dlg.allText();
assert.ok(txtAfterCheck2.includes('文 2 / 2'), 'empty input must stay on sentence 2 to review answer first');
assert.ok(txtAfterCheck2.includes('未入力のため「分からない」扱い'), 'must explain empty input is treated as IDK');
assert.ok(txtAfterCheck2.includes('彼は古いお寺を見たかったのです。'), 'sentence 2 must show Japanese translation');
assert.ok(txtAfterCheck2.includes('/ɪd/'), 'wanted must explain /ɪd/ pronunciation');
assert.ok(txtAfterCheck2.includes('-ple') && txtAfterCheck2.includes('プル'), 'temple must explain weak -ple ending instead of r/l template');
assert.ok(!txtAfterCheck2.includes('r/l'), 'temple must NOT get misleading r/l template');

// Advance to result screen -> must show user input comparison and JA translations
const btn2Result = dlg.querySelectorAll('.p526-dict-next-btn')[0];
assert.ok(btn2Result.textContent.includes('結果を見る'), 'final sentence promotes to 結果を見る');
btn2Result.click();
const resTxt = dlg.allText();
assert.ok(resTxt.includes('ディクテーション完了'), 'result screen rendered');
assert.ok(resTxt.includes('あなたの入力：went'), 'result screen must show user wrong input');
assert.ok(resTxt.includes('未入力'), 'result screen must show unanswered label');
assert.ok(resTxt.includes('去年の夏、リクは京都の祖父母を訪ねました。'), 'result screen must include sentence 1 JA');
assert.ok(resTxt.includes('彼は古いお寺を見たかったのです。'), 'result screen must include sentence 2 JA');

console.log('PASS: phase-702-dictation-grade-gate-and-hints');
