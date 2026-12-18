// ============================================================================
// Eigo Flow — Phase 146 Modular Regression Tests
// Verifies:
// 1. Eiken Grade 3 (2024 New Format) E-mail dedicated direct correction rules
//    via EigoFlowWritingCoach live hook (load order: kumon-promotion.js -> auto-nav-plugins.js)
// 2. Weakness Log Modal (#p136WeaknessLogDlg) 1-tap review jump button routing
// 3. Phase 144 Vocab Result (#p111RapidVocabDlg) 1-primary-CTA + folded details & 46px keyboard CSS
// 4. Phase 145 G4/G3 multi-word idiom tile split fallback via EIGO_FLOW_VOCAB_BANKS
// 5. Safety invariants (zero alert/confirm, zero UTC date slicing, opinion essay backward compatibility)
// ============================================================================
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const kumonSrc = ['kumon-promotion.js', 'study-order.js', 'study-coach.js', 'instant-speaking.js']
  .map((f) => fs.readFileSync(path.join(repoRoot, 'js', f), 'utf8'))
  .join('\n');
const pluginsSrc = ['auto-nav-plugins.js', 'writing-coach.js']
  .map((f) => fs.readFileSync(path.join(repoRoot, 'js', f), 'utf8'))
  .join('\n');

// 1. Safety invariants
assert.ok(!/\b(alert|confirm)\s*\(/.test(kumonSrc), 'kumon-promotion.js must not call alert() or confirm()');
assert.ok(!/toISOString\(\)\.slice\(0,\s*10\)/.test(kumonSrc), 'kumon-promotion.js must not use UTC date slicing');

// Mini DOM helper
class MiniEl {
  constructor(tag, id = '', cls = '', text = '') {
    this.tagName = String(tag || 'DIV').toUpperCase();
    this.id = id;
    this.className = cls;
    this._text = text;
    this.children = [];
    this.parentNode = null;
    this.dataset = {};
    this.attributes = {};
    this.style = { cssText: '' };
    this.hidden = false;
    this.disabled = false;
    this.open = false;
    this.listeners = {};
    this.closedCount = 0;
  }
  get classList() {
    const self = this;
    return {
      contains(c) { return String(self.className || '').split(/\s+/).filter(Boolean).includes(c); },
      add(c) {
        const list = String(self.className || '').split(/\s+/).filter(Boolean);
        if (!list.includes(c)) list.push(c);
        self.className = list.join(' ');
      }
    };
  }
  get firstChild() { return this.children[0] || null; }
  get firstElementChild() { return this.children[0] || null; }
  get textContent() {
    if (!this.children.length) return this._text;
    return this._text + this.children.map((c) => c.textContent).join(' ');
  }
  set textContent(v) {
    this._text = String(v == null ? '' : v);
    this.children = [];
  }
  setAttribute(k, v) {
    this.attributes[k] = String(v);
    if (k === 'id') this.id = String(v);
    if (k === 'class') this.className = String(v);
  }
  addEventListener(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
  click() { (this.listeners.click || []).forEach((fn) => fn()); }
  close() { this.open = false; this.closedCount += 1; }
  removeChild(ch) {
    const i = this.children.indexOf(ch);
    if (i >= 0) { this.children.splice(i, 1); ch.parentNode = null; }
    return ch;
  }
  appendChild(ch) {
    if (!ch) return ch;
    if (ch.isFragment) {
      ch.children.slice().forEach((c) => this.appendChild(c));
      return ch;
    }
    if (ch.parentNode) ch.parentNode.removeChild(ch);
    ch.parentNode = this;
    this.children.push(ch);
    return ch;
  }
  insertBefore(ch, ref) {
    if (!ref) return this.appendChild(ch);
    if (ch.parentNode) ch.parentNode.removeChild(ch);
    const idx = this.children.indexOf(ref);
    ch.parentNode = this;
    if (idx < 0) this.children.push(ch);
    else this.children.splice(idx, 0, ch);
    return ch;
  }
  replaceChildren(...nodes) {
    this.children = [];
    nodes.forEach((n) => this.appendChild(n));
  }
  matches(sel) {
    const s = sel.trim();
    if (s.startsWith('#')) return this.id === s.slice(1);
    if (s.startsWith('.')) return this.classList.contains(s.slice(1));
    return this.tagName === s.toUpperCase();
  }
  querySelectorAll(sel) {
    const parts = sel.split(',').map((x) => x.trim()).filter(Boolean);
    const out = [];
    const walk = (n) => {
      for (const c of n.children) {
        if (parts.some((p) => c.matches(p))) out.push(c);
        walk(c);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}

// 2. End-to-End E-mail Direct Coach Rules (exact load order: kumon-promotion.js -> auto-nav-plugins.js)
{
  const store = new Map();
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); }
  };
  const sb = {
    console, Date, Math, JSON, Array, Object, String, Number, Boolean, RegExp, Error, Set,
    URLSearchParams, encodeURIComponent, setTimeout, clearTimeout,
    localStorage
  };
  sb.window = sb;
  sb.globalThis = sb;
  sb.self = sb;

  vm.runInNewContext(kumonSrc, sb, { filename: 'js/kumon/kumon-promotion.js' });
  vm.runInNewContext(pluginsSrc, sb, { filename: 'js/home/auto-nav-plugins.js' });

  const coach = sb.EigoFlowWritingCoach;
  assert.ok(coach && coach.__p146EmailEnhanced, 'EigoFlowWritingCoach must be auto-enhanced by Phase 146 hook');

  // 2a. E-mail with classic Grade 3 mistakes + short word count
  const emailDraft = "Thank you for your mail. I will go to home at next Sunday and I'm looking forward to see you in Saturday.";
  const res = coach.mergeAndCorrectEssay(emailDraft, [], true);
  assert.equal(res.changed, true, 'E-mail mistakes must produce correctedText');
  assert.ok(res.correctedText.includes('your email'), 'Must fix "your mail" -> "your email"');
  assert.ok(res.correctedText.includes('go home'), 'Must fix "go to home" -> "go home"');
  assert.ok(res.correctedText.includes('next Sunday'), 'Must fix "at next Sunday" -> "next Sunday"');
  assert.ok(res.correctedText.includes('looking forward to seeing'), 'Must fix "looking forward to see" -> "looking forward to seeing"');
  assert.ok(res.correctedText.includes('on Saturday'), 'Must fix "in Saturday" -> "on Saturday"');
  assert.ok(res.emailRuleCount >= 5, 'Must detect all 5 E-mail specific rules');

  // 2b. Short 1-sentence E-mail detects both word-count shortage and 2-question response gap
  const shortEmail = 'Thank you for your email.';
  const shortIssues = coach.analyzeEmailSpecificRules(shortEmail);
  assert.ok(shortIssues.some((x) => x.category === 'Eメール語数不足'), 'Must flag word count < 15');
  assert.ok(shortIssues.some((x) => x.category === 'Eメール2質問応答'), 'Must flag single-sentence E-mail');

  // 2c. Over-length E-mail (> 25 words) detects word-count excess
  const longEmail = 'Thank you very much for your nice email about the big school music concert. I really want to go there with my good friends on Sunday afternoon and listen to many songs.';
  const longIssues = coach.analyzeEmailSpecificRules(longEmail);
  assert.ok(longIssues.some((x) => x.category === 'Eメール語数超過'), 'Must flag word count > 25');

  // 2d. Opinion essay (isEmail = false) remains 100% backward compatible (no E-mail rule interference)
  const opinionRes = coach.mergeAndCorrectEssay('I like sports. Because, I play soccer.', [], false);
  assert.ok(opinionRes.correctedText.includes('First, I play soccer'), 'Opinion essay rules must remain intact');
  assert.ok(!opinionRes.issues.some((x) => x.source === 'eiken3_email_rule'), 'E-mail rules must NOT fire on opinion essays');
}

// 3. Weakness Modal 1-Tap Review Jump, Phase 144 Result Consolidation & G3 Multi-Word Idiom Split
{
  const store = new Map();
  store.set('eigo_flow_weakness_log_v1', JSON.stringify([
    { category: 'Eメール構成', detail: 'First, 誤用' },
    { category: 'Eメール構成', detail: '語数不足' }
  ]));
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); }
  };

  const head = new MiniEl('head');
  const body = new MiniEl('body');

  // Weakness Modal DOM
  const weakDlg = new MiniEl('dialog', 'p136WeaknessLogDlg');
  weakDlg.open = true;
  const weakWrap = new MiniEl('div');
  weakWrap.appendChild(new MiniEl('div', '', 'between', '📊 自分の弱点・間違い履歴'));
  weakWrap.appendChild(new MiniEl('div', '', '', '🎯 よくある間違いトップ傾向'));
  weakDlg.appendChild(weakWrap);
  body.appendChild(weakDlg);

  // Phase 144 Result Modal DOM
  const vocabDlg = new MiniEl('dialog', 'p111RapidVocabDlg');
  vocabDlg.open = true;
  const vocabWrap = new MiniEl('div');
  vocabWrap.appendChild(new MiniEl('div', '', '', '🎉 10語 0ミス完全突破！（24秒）'));
  const vocabBtns = new MiniEl('div');
  const btnNext = new MiniEl('button', '', 'btn xs primary', '▶ 次のプリントへ進む');
  const btnNew = new MiniEl('button', '', 'btn xs', '🚀 新しい10語に挑戦');
  const btnClose = new MiniEl('button', '', 'btn xs soft', '閉じる');
  vocabBtns.appendChild(btnNext);
  vocabBtns.appendChild(btnNew);
  vocabBtns.appendChild(btnClose);
  vocabWrap.appendChild(vocabBtns);
  vocabDlg.appendChild(vocabWrap);
  body.appendChild(vocabDlg);

  // Phase 145 G3 Multi-Word Idiom Tile Slots DOM ("look forward to" = 4 + 7 + 2 = 13 chars)
  const kfPromptMain = new MiniEl('div', 'kfPromptMain', '', '〜を楽しみにする');
  const kfSyllableHint = new MiniEl('div', 'kfSyllableHint', '', '13文字');
  const kfTileSlots = new MiniEl('div', 'kfTileSlots');
  for (let i = 0; i < 13; i++) {
    kfTileSlots.appendChild(new MiniEl('button', '', 'kf-slot', ''));
  }
  body.appendChild(kfPromptMain);
  body.appendChild(kfSyllableHint);
  body.appendChild(kfTileSlots);

  const byId = new Map([
    ['p136WeaknessLogDlg', weakDlg],
    ['p111RapidVocabDlg', vocabDlg],
    ['kfPromptMain', kfPromptMain],
    ['kfSyllableHint', kfSyllableHint],
    ['kfTileSlots', kfTileSlots]
  ]);

  const doc = {
    readyState: 'complete',
    head,
    body,
    createElement: (t) => new MiniEl(t),
    createTextNode: (s) => new MiniEl('span', '', '', String(s)),
    createDocumentFragment: () => {
      const f = { isFragment: true, children: [], appendChild(c) { f.children.push(c); return c; } };
      return f;
    },
    getElementById: (id) => byId.get(id) || head.querySelector('#' + id) || body.querySelector('#' + id) || null,
    querySelectorAll: (sel) => body.querySelectorAll(sel)
  };

  const calls = [];
  const sb = {
    console, Date, Math, JSON, Array, Object, String, Number, Boolean, RegExp, Error, Set,
    document: doc,
    localStorage,
    EigoFlowStudySuite: {
      openWritingBridgeModal: () => calls.push('writing_bridge'),
      openRapidVocabModal: () => calls.push('vocab_trainer')
    },
    EIGO_FLOW_VOCAB_BANKS: {
      EIKEN3_FULL_VOCAB: [
        { items: [['look forward to', '〜を楽しみにする']] }
      ]
    }
  };
  sb.window = sb;
  sb.globalThis = sb;

  vm.runInNewContext(kumonSrc, sb, { filename: 'js/kumon/kumon-promotion.js' });
  const p146 = sb.EigoFlowPhase146;
  assert.ok(p146, 'EigoFlowPhase146 must be exported');

  // Run enhancers directly (headless VM without live MutationObserver)
  p146.enhanceWeaknessLogModal();
  p146.refinePhase144VocabResult();
  p146.applyPhase146IdiomTileSplitFallback();

  // 3a. Weakness jump card & 1-tap launch
  const jumpBtn = weakDlg.querySelector('.p146-weak-jump-btn');
  assert.ok(jumpBtn, 'Weakness modal must display 1-tap review jump button');
  assert.ok(jumpBtn.textContent.includes('★ おすすめ本線'), 'Jump button must display ★ おすすめ本線');
  assert.ok(jumpBtn.textContent.includes('Eメール構成'), 'Jump button must name top weakness category');
  jumpBtn.click();
  assert.equal(weakDlg.closedCount, 1, 'Tapping jump button must close weakness modal');
  assert.deepEqual(calls, ['writing_bridge'], 'E-mail weakness must route to writing_bridge');

  // 3b. Phase 144 result consolidation: 1 primary CTA visible, extra buttons folded into closed <details>
  assert.equal(vocabBtns.children.length, 1, 'Phase 144 result row must keep only 1 primary CTA visible');
  assert.equal(vocabBtns.children[0], btnNext, 'Primary CTA must be 次のプリントへ進む');
  assert.ok(btnNext.textContent.includes('★ おすすめ本線'), 'Primary CTA must show ★ おすすめ本線');
  const vocabMore = vocabDlg.querySelector('.p146-vocab-res-more');
  assert.ok(vocabMore && vocabMore.tagName === 'DETAILS', 'Extra buttons must move into closed <details>');
  assert.equal(vocabMore.open, false, 'Extra actions details must be closed by default');

  // 3c. G3 multi-word idiom ("look forward to") split into 3 word groups (4 + 7 + 2)
  assert.equal(kfTileSlots.children.length, 3, 'look forward to must split into 3 word groups');
  assert.equal(kfTileSlots.children[0].children.length, 4);
  assert.equal(kfTileSlots.children[1].children.length, 7);
  assert.equal(kfTileSlots.children[2].children.length, 2);
  assert.equal(kfSyllableHint.textContent, '3語（4 + 7 + 2文字）');
}

console.log('PASS phase-146-email-rules-weakness-jump.mjs');
