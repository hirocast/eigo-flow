import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const studySrc = ['study-suite.js', 'study-bridge.js', 'study-vocab.js']
  .map((f) => fs.readFileSync(path.join(repoRoot, 'js', f), 'utf8'))
  .join('\n');
const kumonSrc = ['kumon-promotion.js', 'study-order.js', 'study-coach.js', 'instant-speaking.js']
  .map((f) => fs.readFileSync(path.join(repoRoot, 'js', f), 'utf8'))
  .join('\n');

function createDomSandbox(extra = {}) {
  const makeNode = (tag, attrs = {}) => {
    const node = {
      tagName: String(tag).toUpperCase(),
      tag: String(tag).toLowerCase(),
      attrs: { ...attrs },
      style: { cssText: attrs.style || '' },
      className: attrs.class || '',
      id: attrs.id || '',
      disabled: !!attrs.disabled,
      open: false,
      children: [],
      listeners: {},
      textContent: '',
      setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); },
      getAttribute(k) { return this.attrs[k]; },
      addEventListener(ev, fn) { (this.listeners[ev] ||= []).push(fn); },
      appendChild(ch) {
        if (!ch) return ch;
        if (typeof ch === 'string') {
          this.textContent += ch;
        } else {
          this.children.push(ch);
        }
        return ch;
      },
      showModal() { this.open = true; },
      close() { this.open = false; (this.listeners.close || []).forEach((fn) => fn()); },
      click() {
        if (this.disabled) return;
        if (typeof this.attrs.onclick === 'function') this.attrs.onclick();
        (this.listeners.click || []).forEach((fn) => fn());
      },
      set innerHTML(val) {
        if (val === '') { this.children = []; this.textContent = ''; }
      },
      get innerHTML() { return ''; }
    };
    if (typeof attrs.onclick === 'function') node.listeners.click = [attrs.onclick];
    return node;
  };

  const allNodes = [];
  const doc = {
    body: makeNode('body'),
    createElement: (t) => { const n = makeNode(t); allNodes.push(n); return n; },
    createTextNode: (s) => String(s),
    getElementById: (id) => allNodes.find((n) => n.id === id) || findAll(doc.body, (n) => n.id === id)[0] || null
  };

  const findAll = (root, pred) => {
    const out = [];
    const walk = (n) => {
      if (!n || typeof n === 'string') return;
      if (pred(n)) out.push(n);
      (n.children || []).forEach(walk);
    };
    walk(root);
    return out;
  };
  const textOf = (n) => {
    if (!n) return '';
    if (typeof n === 'string') return n;
    return (n.textContent || '') + (n.children || []).map(textOf).join('');
  };

  const sb = {
    console, Date, Math, JSON, Array, Object, String, Number, Boolean, RegExp, Error, Set,
    setTimeout, clearTimeout, setInterval, clearInterval,
    document: doc,
    EIGO_FLOW_VOCAB_BANKS: {
      EIKEN5_FULL_VOCAB: [
        { items: [['visit', '訪れる'], ['study', '勉強する'], ['happy', 'うれしい'], ['book', '本']] }
      ],
      EIKEN3_FULL_VOCAB: [
        { items: [['important', '重要な'], ['tomorrow', '明日'], ['government', '政府'], ['pollution', '汚染'], ['look forward to', '〜を楽しみにする']] }
      ]
    },
    ...extra
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(studySrc, sb, { filename: 'study-suite.js' });
  return { sb, doc, findAll, textOf, makeNode };
}

// 1. Receptive vs Productive vocab classification
{
  const { sb } = createDomSandbox();
  const s = sb.EigoFlowStudySuite;
  assert.equal(s.isProductiveVocab({ en: 'visit', grade: '5' }), true);
  assert.equal(s.getVocabMaxLevel({ en: 'visit', grade: '5' }), 5);

  assert.equal(s.isProductiveVocab({ en: 'important', grade: '3' }), true);
  assert.equal(s.isProductiveVocab({ en: 'tomorrow', grade: '3' }), true);
  assert.equal(s.getVocabMaxLevel({ en: 'important', grade: '3' }), 5);

  assert.equal(s.isProductiveVocab({ en: 'government', grade: '3' }), false);
  assert.equal(s.getVocabMaxLevel({ en: 'government', grade: '3' }), 2, 'Read-only 3rd-grade vocab must cap at Lv.2');

  assert.equal(s.isProductiveVocab({ en: 'look forward to', grade: '3' }), false);
  assert.equal(s.getVocabMaxLevel({ en: 'look forward to', grade: '3' }), 2);
}

// 2. Kotoba mastery progression & demotion
{
  const { sb } = createDomSandbox();
  const s = sb.EigoFlowStudySuite;
  const ks = {};

  // Receptive word stops at Lv.2 and marks mastered
  const r1 = s.advanceKotobaMastery(ks, { en: 'government', grade: '3' }, true);
  assert.deepEqual({ ...r1 }, { prev: 1, next: 2, maxLevel: 2, mastered: true });
  const r2 = s.advanceKotobaMastery(ks, { en: 'government', grade: '3' }, true);
  assert.deepEqual({ ...r2 }, { prev: 2, next: 2, maxLevel: 2, mastered: true });

  // Productive word advances Lv.1 -> Lv.5, drops on miss
  const p1 = s.advanceKotobaMastery(ks, { en: 'important', grade: '3' }, true);
  assert.equal(p1.next, 2);
  assert.equal(p1.mastered, false);
  s.advanceKotobaMastery(ks, { en: 'important', grade: '3' }, true); // -> 3
  s.advanceKotobaMastery(ks, { en: 'important', grade: '3' }, true); // -> 4
  const p4 = s.advanceKotobaMastery(ks, { en: 'important', grade: '3' }, false); // -> 3
  assert.equal(p4.next, 3);
  s.advanceKotobaMastery(ks, { en: 'important', grade: '3' }, true); // -> 4
  const p5 = s.advanceKotobaMastery(ks, { en: 'important', grade: '3' }, true); // -> 5
  assert.equal(p5.next, 5);
  assert.equal(p5.mastered, true);
}

// 3. Round options (Lv.1 EN->JA, Lv.2 JA->EN) and Lv.3 Letter Tiles
{
  const { sb } = createDomSandbox();
  const s = sb.EigoFlowStudySuite;
  const pool = s.buildVocabPool(null);
  const w = { en: 'visit', ja: '訪れる', grade: '5' };

  const r1 = s.buildKotobaRoundOptions(pool, w, 1);
  assert.equal(r1.mode, 'en2ja');
  assert.equal(r1.prompt, 'visit');
  assert.equal(r1.correct, '訪れる');
  assert.equal(r1.options.length, 4);
  assert.ok(r1.options.includes('訪れる'));

  const r2 = s.buildKotobaRoundOptions(pool, w, 2);
  assert.equal(r2.mode, 'ja2en');
  assert.equal(r2.prompt, '訪れる');
  assert.equal(r2.correct, 'visit');
  assert.equal(r2.options.length, 4);
  assert.ok(r2.options.includes('visit'));

  const tiles = s.buildKotobaTilePool('visit');
  const chs = tiles.map((t) => t.ch);
  assert.ok(tiles.length >= 7, 'Tiles must include word letters plus decoys');
  for (const c of 'visit') {
    assert.ok(chs.includes(c), 'Tile pool missing letter: ' + c);
  }
}

// 4. Live modal rendering: Lv.1 HAMARU falling 4-choice (no self-grade buttons) + Lv.4 In-App QWERTY (no <input>)
{
  const { sb, doc, findAll, textOf, makeNode } = createDomSandbox();
  const s = sb.EigoFlowStudySuite;
  const fsrsCalls = [];
  const ks = { kotobaMastery: {} };

  const makeCtx = () => ({
    el: (tag, attrs, ...kids) => {
      const n = makeNode(tag, attrs || {});
      kids.forEach((k) => n.appendChild(k));
      return n;
    },
    $: (id) => doc.getElementById(id),
    sfx: { tap: () => {}, ok: () => {} },
    toast: () => {},
    soundAllowed: () => false,
    speakNow: () => {},
    kmState: () => ks,
    saveData: () => {},
    p104RecordFsrs: (id, ok, elapsed, target, meta) => fsrsCalls.push({ id, ok, meta })
  });

  // 4a. Lv.1 HAMARU falling 4-choice
  s.openRapidVocabModal(makeCtx(), '5');
  const dlg = doc.getElementById('p111RapidVocabDlg');
  assert.ok(dlg && dlg.open, 'Dialog must open immediately');
  const fullTxt = textOf(dlg);
  assert.ok(!fullTxt.includes('瞬殺！（分かった）'), 'Self-grading button must be removed');
  assert.ok(!fullTxt.includes('怪しい（もう1周）'), 'Self-grading button must be removed');
  assert.ok(findAll(dlg, (n) => n.className.includes('p144-fall-arena')).length === 1, 'HAMARU falling arena must render');
  assert.ok(findAll(dlg, (n) => n.className.includes('p144-falling-word')).length === 1, 'Falling word card must render');

  const optBtns = findAll(dlg, (n) => n.tag === 'button' && ['訪れる', '勉強する', 'うれしい', '本'].includes(textOf(n)));
  assert.equal(optBtns.length, 4, 'Must render 4 choices below falling arena');
  dlg.close();

  // 4b. Lv.4 In-App QWERTY typing (zero <input>/<textarea>, zero iOS predictive text)
  ks.kotobaMastery = { visit: 4, study: 4, happy: 4, book: 4 };
  s.openRapidVocabModal(makeCtx(), '5');
  assert.equal(findAll(dlg, (n) => n.tag === 'input' || n.tag === 'textarea').length, 0, 'Must NOT render native input/textarea');
  const kbKeys = findAll(dlg, (n) => n.className.includes('p144-kb-key'));
  assert.ok(kbKeys.length >= 28, 'Must render full in-app QWERTY keyboard');

  // Identify current word from Japanese prompt and type it via in-app QWERTY
  const mapJaToEn = { '訪れる': 'visit', '勉強する': 'study', 'うれしい': 'happy', '本': 'book' };
  const dlgTxt = textOf(dlg);
  const matchedJa = Object.keys(mapJaToEn).find((ja) => dlgTxt.includes(ja));
  assert.ok(matchedJa, 'Japanese prompt must be visible');
  const targetWord = mapJaToEn[matchedJa];
  for (const letter of targetWord) {
    const keyBtn = findAll(dlg, (n) => n.className.includes('p144-kb-key') && textOf(n) === letter)[0];
    assert.ok(keyBtn, 'Missing key button for ' + letter);
    keyBtn.click();
  }
  const okBtn = findAll(dlg, (n) => n.className.includes('p144-kb-key') && textOf(n) === '決定')[0];
  okBtn.click();
  assert.equal(ks.kotobaMastery[targetWord], 5, 'Correct Lv.4 typing must advance word to Lv.5');
  assert.ok(fsrsCalls.some((c) => c.id === 'wf:' + targetWord && c.ok === true), 'Must record FSRS success');
  dlg.close();
}

// 5. Integration with EigoFlowStudyOrder Slot 0 (dayIndex: 1 picks s11_rapid_vocab)
{
  const store = {};
  const sb = {
    console, Date, Math, JSON, Array, Object, String, Number, Boolean, RegExp, Error, Set,
    localStorage: {
      getItem: (k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; }
    },
    EigoFlowStudySuite: {
      openMikanTimeAttackModal: () => {},
      openRapidVocabModal: () => {}
    }
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(kumonSrc, sb, { filename: 'kumon-promotion.js' });
  const card = sb.EigoFlowStudyOrder.selectSlotPlan({ tg: '3', silent: true, todayPrintDone: 0, dayIndex: 1 });
  assert.equal(card.id, 's11_rapid_vocab');
  assert.ok(card.badge.includes('落下4択×Kotoba単語'));
}

console.log('PASS phase-144-kotoba-hamaru-vocab.mjs');
