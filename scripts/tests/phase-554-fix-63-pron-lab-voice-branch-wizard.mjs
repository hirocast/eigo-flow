import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..', '..');

const auxSrc = fs.readFileSync(path.join(repoRoot, 'js/eiken/app-eiken-aux.js'), 'utf8');
const finishSrc = fs.readFileSync(path.join(repoRoot, 'js/fluency/pron-lab-finish.js'), 'utf8');

function makeNode(tag, attrs) {
  const node = {
    tagName: String(tag || 'DIV').toUpperCase(),
    attrs: Object.assign({}, attrs || {}),
    children: [],
    style: {},
    className: (attrs && attrs.class) || '',
    id: (attrs && attrs.id) || '',
    disabled: !!(attrs && attrs.disabled),
    listeners: {},
    parentNode: null,
    get textContent() {
      return this.children.map((c) => (typeof c === 'string' ? c : c.textContent)).join('');
    },
    set textContent(v) {
      this.children = [String(v)];
    },
    get innerHTML() {
      return this.textContent;
    },
    set innerHTML(v) {
      this.children = v ? [String(v)] : [];
    },
    setAttribute(k, v) {
      this.attrs[k] = String(v);
      if (k === 'id') this.id = String(v);
      if (k === 'class') this.className = String(v);
    },
    getAttribute(k) {
      return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null;
    },
    append(...items) {
      for (const it of items) {
        if (it === null || it === undefined || it === false) continue;
        if (typeof it === 'object') it.parentNode = this;
        this.children.push(it);
      }
    },
    appendChild(it) {
      this.append(it);
      return it;
    },
    remove() {
      if (!this.parentNode) return;
      const idx = this.parentNode.children.indexOf(this);
      if (idx !== -1) this.parentNode.children.splice(idx, 1);
      this.parentNode = null;
    },
    addEventListener(type, fn) {
      this.listeners[type] = this.listeners[type] || [];
      this.listeners[type].push(fn);
    },
    click() {
      if (this.attrs.onclick) this.attrs.onclick();
      for (const fn of this.listeners.click || []) fn();
    },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        if (!n || typeof n !== 'object') return;
        for (const c of n.children || []) {
          if (typeof c !== 'object') continue;
          const matchId = sel.startsWith('#') && c.id === sel.slice(1);
          const matchCls = sel.startsWith('.') && String(c.className || '').split(/\s+/).includes(sel.slice(1));
          const matchTag = !sel.startsWith('#') && !sel.startsWith('.') && !sel.startsWith('[') && c.tagName === sel.toUpperCase();
          const matchAttr = sel.startsWith('[') && sel.endsWith(']') && (() => {
            const inner = sel.slice(1, -1);
            const [k, rawV] = inner.split('=');
            const val = rawV ? rawV.replace(/^["']|["']$/g, '') : null;
            return val !== null ? c.getAttribute(k) === val : c.getAttribute(k) !== null;
          })();
          if (matchId || matchCls || matchTag || matchAttr) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    },
    querySelector(sel) {
      return this.querySelectorAll(sel)[0] || null;
    }
  };
  return node;
}

function buildEnv(soundOn) {
  const body = makeNode('BODY');
  const document = {
    body,
    getElementById(id) {
      return body.querySelector('#' + id);
    },
    createElement(tag) {
      return makeNode(tag);
    },
    addEventListener() {}
  };
  const el = (tag, attrs, ...children) => {
    const n = makeNode(tag, attrs);
    for (const c of children.flat()) {
      if (c === null || c === undefined || c === false) continue;
      n.append(typeof c === 'object' ? c : String(c));
    }
    return n;
  };

  const sandbox = {
    window: null,
    document,
    navigator: { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [] }) } },
    MediaRecorder: function () {},
    SpeechRecognition: function () {},
    localStorage: { getItem: () => null, setItem: () => {} },
    console
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  vm.runInNewContext(auxSrc, sandbox);
  vm.runInNewContext(finishSrc, sandbox);

  let spokenCount = 0;
  let overlapCount = 0;
  const api = sandbox.EigoFlowEikenAux.create({
    $: (id) => document.getElementById(id),
    el,
    app: { state: { silentMode: !soundOn }, activeRec: null },
    sfx: { ok() {}, nudge() {} },
    soundAllowed: () => soundOn,
    speakNow: () => { spokenCount += 1; },
    stopMicRec: () => {},
    SpeechRecAPI: sandbox.SpeechRecognition,
    p67LaunchConfetti: () => {},
    p101PlayOverlapSequence: () => { overlapCount += 1; },
    p101StopOverlap: () => {},
    p102DetectConnectedSpeech: (s) => ({
      linkedText: s.replace('want to', 'want ‿ to'),
      links: ['want ‿ to'],
      reductions: [],
      flaps: []
    }),
    p102YouGlishUrl: (q) => 'https://youglish.com/pronounce/' + encodeURIComponent(q),
    evaluatePronunciation: () => ({ pct: 100, hit: 4, total: 4, details: [{ w: 'I', ok: true }] })
  });

  return {
    api,
    document,
    finishApi: sandbox.EigoFlowPronLabFinish,
    getSpokenCount: () => spokenCount,
    getOverlapCount: () => overlapCount
  };
}

// 1. Entry gate: shows 1-time voice/silent branch choice and hides silent finish panel initially
{
  const { api, document, finishApi } = buildEnv(true);
  api.p102OpenPronLabModal(['I want to go home.', 'She likes apples.'], 0, 'Test Title');
  const modal = document.getElementById('p102PronModal');
  assert.ok(modal, 'modal opens');
  const card = modal.querySelector('.p35-modal-card');
  assert.equal(card.getAttribute('data-pron-branch'), 'choose', 'initial state is branch choice gate');
  assert.ok(card.querySelector('#p554PronBranchGate'), 'entry branch gate renders');
  const voicePick = card.querySelector('[data-pron-branch-pick="voice"]');
  const silentPick = card.querySelector('[data-pron-branch-pick="silent"]');
  assert.ok(voicePick && silentPick, 'both voice and silent branch buttons exist');
  assert.ok(voicePick.className.includes('primary'), 'voice branch is primary when soundAllowed is true');

  finishApi.ensurePanel();
  assert.equal(card.querySelector('#p175PronFinishPanel'), null, 'silent finish checklist is hidden at entry gate');
}

// 2. Voice branch: step-by-step wizard (1 -> 2 -> 3) with secondary tools collapsed inside <details>
{
  const { api, document, finishApi, getSpokenCount, getOverlapCount } = buildEnv(true);
  api.p102OpenPronLabModal(['I want to go home.', 'She likes apples.'], 0, 'Test Title');
  const card = document.getElementById('p102PronModal').querySelector('.p35-modal-card');

  card.querySelector('[data-pron-branch-pick="voice"]').click();
  assert.equal(card.getAttribute('data-pron-branch'), 'voice', 'switched to voice branch');
  assert.equal(card.querySelector('#p554VoiceWizardStep').getAttribute('data-voice-step'), '1', 'starts at step 1');
  assert.ok(card.querySelector('details'), '0.75x / YouGlish / manual rec are collapsed inside <details>');
  finishApi.ensurePanel();
  assert.equal(card.querySelector('#p175PronFinishPanel'), null, 'silent finish panel stays hidden before mic diagnosis in voice branch');

  // Step 1 -> Step 2
  const step1Primary = card.querySelector('#p554VoiceWizardStep').querySelector('.primary');
  assert.ok(step1Primary && step1Primary.textContent.includes('お手本を聞く'), 'step 1 primary CTA is listen to model');
  step1Primary.click();
  assert.equal(getSpokenCount(), 1, 'step 1 plays model speech');
  assert.equal(card.querySelector('#p554VoiceWizardStep').getAttribute('data-voice-step'), '2', 'advances to step 2');

  // Step 2 -> Step 3
  const step2Primary = card.querySelector('#p554VoiceWizardStep').querySelector('.primary');
  assert.ok(step2Primary && step2Primary.textContent.includes('続けて言う'), 'step 2 primary CTA is overlap repeat');
  step2Primary.click();
  assert.equal(getOverlapCount(), 1, 'step 2 plays overlap sequence');
  assert.equal(card.querySelector('#p554VoiceWizardStep').getAttribute('data-voice-step'), '3', 'advances to step 3');
  assert.ok(card.querySelector('#p633PlayMyVoiceBtn'), 'step 3 exposes auto-recording playback button');
}

// 3. Silent branch: recommends silent when soundAllowed is false and shows silent finish panel
{
  const { api, document, finishApi } = buildEnv(false);
  api.p102OpenPronLabModal(['I want to go home.'], 0, 'Silent Test');
  const card = document.getElementById('p102PronModal').querySelector('.p35-modal-card');
  const silentPick = card.querySelector('[data-pron-branch-pick="silent"]');
  assert.ok(silentPick.className.includes('primary'), 'silent branch is primary when silentMode is on');

  silentPick.click();
  assert.equal(card.getAttribute('data-pron-branch'), 'silent', 'switched to silent branch');
  assert.equal(card.querySelector('#p554VoiceWizardStep'), null, 'voice wizard is not rendered in silent branch');
  finishApi.ensurePanel();
  const finishPanel = card.querySelector('#p175PronFinishPanel');
  assert.ok(finishPanel, 'silent finish checklist renders in silent branch');
  assert.ok(finishPanel.textContent.includes('声なしで完了して次のプリントへ'), 'silent completion CTA is visible');
}

console.log('PASS phase-554-fix-63-pron-lab-voice-branch-wizard');
