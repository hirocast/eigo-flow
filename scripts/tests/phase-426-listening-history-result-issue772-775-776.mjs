#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const runSrc = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-run.js'), 'utf8');
const finishSrc = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-finish.js'), 'utf8');
const studySrc = (fs.readFileSync(path.join(root, 'js/eiken/app-eiken-study.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'js/eiken/eiken-answer-recorder.js'), 'utf8'));
const coreSrc = (fs.readFileSync(path.join(root, 'js/eiken/app-eiken-core.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'js/eiken/eiken-svg-scenes.js'), 'utf8'));
const kumonSrc = fs.readFileSync(path.join(root, 'js/kumon/app-kumon-core.js'), 'utf8');
const dialogsSrc = fs.readFileSync(path.join(root, 'js/home/app-dialogs.js'), 'utf8');
const unifySrc = fs.readFileSync(path.join(root, 'js/home/numeric-display-unify.js'), 'utf8');
const uxCss = fs.readFileSync(path.join(root, 'css/ux-polish.css'), 'utf8');

function makeEl(tag, attrs, ...children) {
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    className: '',
    hidden: false,
    disabled: false,
    style: {},
    dataset: {},
    children: [],
    classList: {
      _s: new Set(),
      add(...xs) { xs.forEach(x => this._s.add(x)); node.className = [...this._s].join(' '); },
      remove(...xs) { xs.forEach(x => this._s.delete(x)); node.className = [...this._s].join(' '); },
      toggle(x, f) { if (f === undefined ? !this._s.has(x) : f) this.add(x); else this.remove(x); },
      contains(x) { return this._s.has(x); }
    },
    _text: '',
    get textContent() {
      if (this.children.length) return this.children.map(c => typeof c === 'string' ? c : (c.textContent || '')).join('');
      return this._text;
    },
    set textContent(v) { this.children = []; this._text = String(v == null ? '' : v); },
    appendChild(c) { if (c != null) { if (typeof c === 'object') c.parentNode = this; this.children.push(c); } return c; },
    append(...cs) { cs.forEach(c => this.appendChild(c)); },
    replaceChildren(...cs) { this.children = []; this._text = ''; cs.forEach(c => { if (c != null) this.appendChild(typeof c === 'string' ? { textContent: c } : c); }); },
    addEventListener(ev, fn) { if (ev === 'click') this.onclick = fn; },
    click() { if (typeof this.onclick === 'function') this.onclick(); },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        if (!n || typeof n !== 'object') return;
        for (const c of (n.children || [])) {
          if (typeof c === 'object') {
            if ((sel.startsWith('.') && String(c.className || '').split(/\s+/).includes(sel.slice(1))) ||
                (sel.toUpperCase() === c.tagName)) out.push(c);
            walk(c);
          }
        }
      };
      walk(this);
      return out;
    },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  };
  if (attrs && typeof attrs === 'object') {
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') { node.className = String(v); String(v).split(/\s+/).filter(Boolean).forEach(c => node.classList._s.add(c)); }
      else if (k === 'hidden') node.hidden = !!v;
      else if (k === 'onclick') node.onclick = v;
      else if (k === 'style') node.style.cssText = String(v);
      else node[k] = v;
    }
  }
  for (const ch of children.flat()) {
    if (ch == null || ch === false) continue;
    if (typeof ch === 'string' || typeof ch === 'number') {
      if (!node.children.length) node._text += String(ch);
      else node.children.push({ textContent: String(ch) });
    } else node.appendChild(ch);
  }
  return node;
}

// 1. #772: Listening script hidden before answer even in silentMode, AND word-order records user's built answer
{
  const dom = {
    ekStageWrap: makeEl('div', { id: 'ekStageWrap' }),
    ekPlayBody: makeEl('div', { id: 'ekPlayBody' }),
    ekExplainBox: makeEl('div', { id: 'ekExplainBox', hidden: true }),
    ekProgBadge: makeEl('span', { id: 'ekProgBadge' }),
    ekOkCnt: makeEl('span', { id: 'ekOkCnt' }),
    ekNgCnt: makeEl('span', { id: 'ekNgCnt' }),
    btnEkNext: makeEl('button', { id: 'btnEkNext', hidden: true }),
    ekNextStickyBar: makeEl('div', { id: 'ekNextStickyBar', hidden: true })
  };
  const sandbox = { window: {}, document: { getElementById: id => dom[id] || null }, Date, Math, Set, Array, Object, String, Number, RegExp, localStorage: { getItem: () => null, setItem: () => {} }, setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {} };
  sandbox.window = sandbox;
  vm.runInNewContext(runSrc, sandbox);

  const recorded = [];
  const app = {
    DATA: { settings: { silentMode: true } },
    EK: {
      kind: 'weak', grade: '5', partKey: 'weak', idx: 0, ok: 0, ng: 0, missed: [], answered: false,
      queue: [
        { id: 'el5_5', _part: 'listening', part: '第2部：会話', script: 'A: Can you play tennis?\nB: Sorry, I help my mother.\nQ: What does Yumi do?', scriptJa: 'A：テニスできる？', audio: ['Can you play tennis?'], opts: ['Play tennis', 'Help her mother', 'Go to school', 'Watch TV'], ans: 1, exp: 'help her mother' },
        { id: 'eo5_3', _part: 'order', ja: 'ケンは毎日理科を熱心に勉強します。', chunks: ['Ken', 'studies', 'science', 'hard', 'every day.'], ans: 'Ken studies science hard every day.', exp: '主語 + 動詞 + 目的語' }
      ]
    },
    $: id => dom[id] || null,
    el: makeEl,
    saveData: () => {},
    sfx: { tap: () => {}, ok: () => {}, ng: () => {}, nudge: () => {} },
    soundAllowed: () => false,
    speakNow: () => {},
    speakDialogue: () => {},
    toast: () => {},
    nsSpeakSlow: () => {},
    kmState: () => ({}),
    recordEikenAnswer: (it, isOk, exp, chosen) => { recorded.push({ id: it.id, isOk, exp, chosen }); }
  };
  const mod = sandbox.window.EigoFlowEikenRun.create(app);
  mod.loadEikenQuestionBase();

  const scriptBox = dom.ekPlayBody.querySelector('.p728-script-box');
  const scriptBody = dom.ekPlayBody.querySelector('.p728-script-body');
  assert.equal(scriptBox.hidden, true, '#772: listening scriptBox must stay hidden before answer even in silentMode');
  assert.equal(scriptBody.textContent, '', '#772: listening scriptBody must stay empty before answer');

  // Switch to Q2 (word order) and assemble wrong order
  app.EK.idx = 1;
  mod.loadEikenQuestionBase();
  const bankBtns = dom.ekPlayBody.querySelectorAll('button');
  // Click in wrong order: Ken, hard, studies, science, every day.
  const byText = (t) => bankBtns.find(b => b.textContent === t);
  byText('Ken').click();
  byText('hard').click();
  byText('studies').click();
  byText('science').click();
  byText('every day.').click();
  const checkBtn = dom.ekPlayBody.querySelectorAll('button').find(b => b.textContent.includes('答え合わせ'));
  assert.ok(checkBtn, '#772: order check button must exist');
  checkBtn.click();
  assert.equal(recorded.length, 1, '#772: order answer recorded');
  assert.equal(recorded[0].isOk, false, '#772: wrong order marked false');
  assert.equal(recorded[0].chosen, 'Ken hard studies science every day.', '#772: order wrong answer must record user built sentence');

  // Internal jargon removed on result
  assert.ok(!finishSrc.includes('今回シート母数'), '#772: finish screen must not expose 今回シート母数');
  assert.ok(!coreSrc.includes('★ おすすめ本線'), '#772: eiken result CTA must not expose おすすめ本線');
}

// 2. #775: History summary uses choice category matching row label + know->known classifies as inflection + modal readonly banner never clips .dlg-head
{
  const kSandbox = { window: {}, Date, Math, Array, Object, String, Number, RegExp, Set };
  kSandbox.window = kSandbox;
  vm.runInNewContext(kumonSrc, kSandbox);
  const km = kSandbox.window.EigoFlowKumonCore.create({
    DATA: { kumon: { mistakeLogs: [], mistakeStats: {} } },
    saveData: () => {},
    cleanEn: (s) => String(s || '').trim(),
    kmState: () => ({ mistakeLogs: [], mistakeStats: {} })
  });
  const cChoice = km.kmClassifyMistakeEntry({ mode: 'eiken_vocab', target: 'walk', userAns: 'talk' });
  assert.equal(cChoice.kind, 'choice', '#775: choice-mode miss classifies as choice');
  assert.equal(cChoice.label, '選択ミス（語彙・意味・文法）', '#775: choice-mode label matches summary chip');
  assert.ok(dialogsSrc.includes("'choice'"), '#775: history summary chips include choice category');

  const cKnown = km.kmAnalyzeAnswerDiff('know', 'known');
  assert.equal(cKnown.kind, 'inflection', '#775: know -> known must classify as inflection (not typo)');
  const cEaten = km.kmAnalyzeAnswerDiff('eat', 'eaten');
  assert.equal(cEaten.kind, 'inflection', '#775: eat -> eaten must classify as inflection');

  assert.match(uxCss, /#dlgHistory\[open\]:has\(>\s*\.p743-modal-readonly-banner\)\s*>\s*\.dlg-head[\s\S]*?top:\s*32px/s, '#775: #dlgHistory .dlg-head must sit below sticky readonly banner without clipping');
}

// 3. #776: Consolidated readonly notice on result screen + duplicate listening evidence suppressed + retry-fixed note
{
  assert.ok(finishSrc.includes('p743-result-readonly-notice'), '#776: single primary readonly notice kept on result screen');
  assert.ok(!finishSrc.includes('確認モードのプレビュー表示です（記録・苦手リスト・枚数には反映されません）'), '#776: duplicate readonly text removed from grade card');
  assert.ok(!studySrc.includes('確認モードのため結果は記録されません'), '#776: duplicate readonly text removed from miss summary');
  assert.ok(!unifySrc.includes('確認モードのため合格ロードの進捗は記録されません'), '#776: duplicate readonly text removed from roadmap pill');
  assert.ok(studySrc.includes('explainTrim776.includes(rawExpTrim776)'), '#776: duplicate listening evidence sentence suppressed');
  assert.ok(studySrc.includes('やり直しで正解した問題も、初回ミスとして復習一覧に残しています'), '#776/#779: retry-fixed note explains why retried question remains in miss list');
}

console.log('[PASS] phase-426-listening-history-result-issue772-775-776 (#772/#775/#776 verified)');
