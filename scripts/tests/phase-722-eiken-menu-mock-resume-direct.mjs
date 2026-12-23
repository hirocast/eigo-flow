import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 648, `version must be >= 648 (got ${swVer})`);

const coreSrc = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-core.js'), 'utf8');
assert.ok(Buffer.byteLength(coreSrc, 'utf8') < 81920, 'app-eiken-core.js must stay < 80 KiB');

function makeNode(tag, attrs) {
  const node = {
    tagName: String(tag || 'DIV').toUpperCase(),
    attrs: Object.assign({}, attrs || {}),
    children: [],
    className: (attrs && attrs.class) || '',
    id: (attrs && attrs.id) || '',
    hidden: false,
    parentNode: null,
    dataset: {},
    classList: { toggle() {}, add() {}, remove() {} },
    get textContent() {
      return this.children.map((c) => (typeof c === 'string' ? c : c.textContent)).join('');
    },
    set textContent(v) { this.children = [String(v)]; },
    replaceChildren(...items) {
      this.children = [];
      for (const it of items) {
        if (it === null || it === undefined || it === false) continue;
        if (typeof it === 'object') it.parentNode = this;
        this.children.push(it);
      }
    },
    appendChild(it) {
      if (it !== null && it !== undefined && it !== false) {
        if (typeof it === 'object') it.parentNode = this;
        this.children.push(it);
      }
      return it;
    },
    insertBefore(it, ref) {
      if (!it) return it;
      if (typeof it === 'object') it.parentNode = this;
      const idx = this.children.indexOf(ref);
      if (idx >= 0) this.children.splice(idx, 0, it);
      else this.children.push(it);
      return it;
    },
    remove() {
      if (this.parentNode) {
        this.parentNode.children = this.parentNode.children.filter((c) => c !== this);
        this.parentNode = null;
      }
    },
    click() {
      if (typeof this.attrs.onclick === 'function') this.attrs.onclick();
    },
    findAll(pred) {
      const out = [];
      const walk = (n) => {
        if (!n || typeof n !== 'object') return;
        if (pred(n)) out.push(n);
        for (const c of n.children || []) walk(c);
      };
      walk(this);
      return out;
    }
  };
  return node;
}

function runScenario({ hasMock, hasPart }) {
  const accordion = makeNode('DETAILS', { id: 'ekPartAccordion' });
  const ekPartGrid = makeNode('DIV', { id: 'ekPartGrid' });
  accordion.appendChild(ekPartGrid);

  const byId = {
    ekMenuWrap: makeNode('DIV', { id: 'ekMenuWrap' }),
    ekStageWrap: makeNode('DIV', { id: 'ekStageWrap' }),
    ekResultWrap: makeNode('DIV', { id: 'ekResultWrap' }),
    btnEkWeakDrill: makeNode('BUTTON', { id: 'btnEkWeakDrill' }),
    ekTodayRecBox: makeNode('DIV', { id: 'ekTodayRecBox' }),
    ekPartGrid,
    ekMockCard: makeNode('DIV', { id: 'ekMockCard' })
  };
  const el = (tag, attrs, ...children) => {
    const n = makeNode(tag, attrs);
    for (const c of children.flat()) {
      if (c === null || c === undefined || c === false) continue;
      n.appendChild(typeof c === 'object' ? c : String(c));
    }
    return n;
  };

  let mockResumed = 0;
  let partResumed = 0;
  const store = {};
  if (hasPart) {
    store['eigo_flow_ek_part_resume_v1'] = JSON.stringify({
      grade: '5',
      kind: 'vocab',
      title: '短文・会話4択',
      idx: 2,
      queueIds: ['v1', 'v2', 'v3', 'v4', 'v5'],
      ok: 2,
      ng: 0,
      savedAt: Date.now()
    });
  }

  const sandbox = {
    window: null,
    document: {
      querySelectorAll: () => [],
      getElementById: (id) => byId[id] || null
    },
    localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; }
    },
    console
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  if (hasMock) {
    sandbox._p242PausedMock = {
      grade: '5',
      kind: 'mock',
      idx: 3,
      queue: new Array(24).fill({ id: 'v1' }),
      remainSec: 900,
      submitted: false
    };
    sandbox._p242ResumePausedMock = () => { mockResumed += 1; };
  }
  vm.runInNewContext(coreSrc, sandbox);

  const kmObj = { eikenWeak: {}, eikenPassed: {}, eikenSolved: {}, mockBest: {} };
  const sampleExam = {
    vocab: [
      { id: 'v1', q: 'I ___ a pen.', c: ['have', 'has', 'am', 'is'], a: 0 },
      { id: 'v2', q: 'She ___ a cat.', c: ['has', 'have', 'am', 'is'], a: 0 },
      { id: 'v3', q: 'We ___ happy.', c: ['are', 'is', 'am', 'be'], a: 0 },
      { id: 'v4', q: 'He ___ soccer.', c: ['plays', 'play', 'is', 'am'], a: 0 },
      { id: 'v5', q: 'They ___ here.', c: ['live', 'lives', 'is', 'am'], a: 0 }
    ],
    order: [{ id: 'o1', jp: 'test', words: ['I', 'am'], ans: 'I am' }],
    reading: [{ id: 'r1', title: 'P1', passage: 'Hello.', questions: [{ id: 'rq1', q: 'Q?', c: ['A', 'B'], a: 0 }] }],
    listening: [{ id: 'l1', script: 'Hi', q: 'Q?', c: ['A', 'B'], a: 0 }],
    speaking: [{ id: 's1', q: 'How are you?' }]
  };

  const appObj = {
    $: (id) => byId[id] || null,
    el,
    ekGrade: '5',
    EIKEN_EXAM_DATA: { '5': sampleExam },
    startEikenSpeaking: () => {},
    renderEikenMenu: () => {},
    sfx: { tap() {} },
    kmState: () => kmObj,
    showView: () => {},
    renderEikenStage: () => { partResumed += 1; },
    openEikenStage: () => { partResumed += 1; },
    loadEikenQuestion: () => {},
    stopEikenTimer: () => {}
  };
  const core = sandbox.EigoFlowEikenCore.create({ ...appObj, app: appObj });
  core.renderEikenMenuBase();
  return { byId, accordion, getMockResumed: () => mockResumed, getPartResumed: () => partResumed };
}

// Scenario 1: Both paused mock and paused short-sentence part exist
{
  const { byId, accordion, getMockResumed, getPartResumed } = runScenario({ hasMock: true, hasPart: true });
  const primaryBtns = [
    ...byId.ekTodayRecBox.findAll((n) => n.tagName === 'BUTTON' && n.className.includes('primary')),
    ...accordion.findAll((n) => n.tagName === 'BUTTON' && n.className.includes('primary')),
    ...byId.ekMockCard.findAll((n) => n.tagName === 'BUTTON' && n.className.includes('primary'))
  ];
  assert.equal(primaryBtns.length, 1, 'exactly 1 primary CTA across menu when both mock and part are paused');
  assert.ok(primaryBtns[0].id === 'btnEkTodayRec', 'top rec button is the single primary CTA');
  assert.ok(primaryBtns[0].textContent.includes('中断中の5級模試を再開（4/24問目）'), 'primary CTA prioritizes paused mock with explicit label');
  primaryBtns[0].click();
  assert.equal(getMockResumed(), 1, 'clicking primary CTA directly resumes paused mock');

  const partSubBtn = byId.ekTodayRecBox.findAll((n) => n.id === 'btnEkTodayRecPartSub')[0];
  assert.ok(partSubBtn, 'short-part resume is provided as a demoted secondary button');
  assert.ok(partSubBtn.className.includes('soft') && !partSubBtn.className.includes('primary'), 'short-part resume button is soft, not primary');
  assert.ok(partSubBtn.textContent.includes('短文・会話4択の続きから（2/5問）'), 'secondary button names the short-part target explicitly');
  partSubBtn.click();
  assert.equal(getPartResumed(), 1, 'clicking secondary short-part button resumes short part');

  const bannerPartBtn = accordion.findAll((n) => n.id === 'btnEkPartResume')[0];
  assert.ok(bannerPartBtn && bannerPartBtn.className.includes('soft'), 'accordion part resume button is also demoted to soft');
  assert.ok(bannerPartBtn.textContent.includes('短文・会話4択'), 'accordion part resume button names target explicitly');
}

// Scenario 2: Only paused short-sentence part exists (no mock)
{
  const { byId } = runScenario({ hasMock: false, hasPart: true });
  const recPrimary = byId.ekTodayRecBox.findAll((n) => n.tagName === 'BUTTON' && n.className.includes('primary'));
  assert.equal(recPrimary.length, 1, 'single primary CTA when only short part is paused');
  assert.ok(recPrimary[0].textContent.includes('短文・会話4択を再開（2/5問済み）'), 'primary CTA names target part explicitly');
}

console.log('phase-722-eiken-menu-mock-resume-direct: PASS');
