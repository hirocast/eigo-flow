#!/usr/bin/env node
/**
 * Phase 739: During reading prep (#p653ShortSlashPanel open), hide duplicate
 * #p37WpmBar so only one reading-time estimate (#p441TargetGauge) is visible,
 * then reveal #p37WpmBar once prep closes and passage reading starts.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const load = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function makeEl(tag, attrs = {}, ...kids) {
  const listeners = {};
  const classes = new Set(String(attrs.class || '').split(/\s+/).filter(Boolean));
  const node = {
    tagName: tag.toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    hidden: Boolean(attrs.hidden),
    open: Boolean(attrs.open),
    isConnected: true,
    dataset: {},
    style: {},
    textContent: '',
    children: [],
    parentNode: null,
    classList: {
      add(c) { classes.add(c); node.className = [...classes].join(' '); },
      remove(c) { classes.delete(c); node.className = [...classes].join(' '); },
      contains(c) { return classes.has(c); },
    },
    get firstChild() { return this.children[0] || null; },
    appendChild(c) {
      if (c && typeof c === 'object') { c.parentNode = this; this.children.push(c); }
      else if (c != null) this.textContent += String(c);
      return c;
    },
    insertBefore(c, ref) {
      if (!c) return c;
      c.parentNode = this;
      const idx = ref ? this.children.indexOf(ref) : -1;
      if (idx >= 0) this.children.splice(idx, 0, c);
      else this.children.unshift(c);
      return c;
    },
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); },
    addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    dispatch(ev) { (listeners[ev] || []).forEach((fn) => fn()); },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        for (const c of n.children || []) {
          const match = sel.startsWith('#')
            ? c.id === sel.slice(1)
            : (sel.startsWith('.') ? String(c.className || '').split(/\s+/).includes(sel.slice(1)) : c.tagName === sel.toUpperCase());
          if (match) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    },
  };
  kids.flat().forEach((k) => { if (k != null) node.appendChild(k); });
  return node;
}

const dataCtx = vm.createContext({ window: {}, globalThis: {}, console });
dataCtx.window = dataCtx;
dataCtx.globalThis = dataCtx;
vm.runInContext(load('js/data/core-banks.js'), dataCtx);
vm.runInContext(load('js/vocab/reading-slash-flow.js'), dataCtx);

const p4 = dataCtx.EIGO_FLOW_EIKEN_DATA['4'].reading[0];
const q4 = Object.assign({}, p4.questions[0], {
  passageId: p4.id,
  passageTitle: p4.title,
  passage: p4.passage,
  _part: 'reading',
});

const body = makeEl('div', { id: 'ekPlayBody' });
const prepDetails = makeEl('details', { id: 'p653ShortSlashPanel', open: true });
body.appendChild(prepDetails);
body.appendChild(makeEl('button', { class: 'ek-choice' }, '1. Choice A'));

let wrappedLoad = () => {};
const rehCtx = vm.createContext({
  window: { EigoFlowReadingSlashFlow: dataCtx.EigoFlowReadingSlashFlow },
  document: { getElementById: (id) => (id === 'ekPlayBody' ? body : body.querySelector('#' + id)) },
  setInterval: () => 999,
  clearInterval: () => {},
  setTimeout: () => 0,
  Date, Math, Array, Object, String, Number, Boolean, RegExp, console,
});
rehCtx.window.document = rehCtx.document;
vm.runInContext(load('js/eiken/app-exam-rehearsal.js'), rehCtx);

rehCtx.window.EigoFlowExamRehearsal.create({
  EK: { kind: 'part', partKey: 'reading', grade: '4', idx: 0, answered: false, queue: [q4] },
  p98GetStdTimeMs: () => 60000,
  wrapFn: (name, fn) => { if (name === 'loadEikenQuestion') wrappedLoad = fn(wrappedLoad); },
  $: (id) => (id === 'ekPlayBody' ? body : body.querySelector('#' + id)),
  el: makeEl,
  sfx: { tap: () => {} },
  soundAllowed: () => true,
  kmState: () => ({}),
  saveData: () => {},
});

wrappedLoad();

const gauge = body.querySelector('#p441TargetGauge');
const wpmBar = body.querySelector('#p37WpmBar');
assert.ok(gauge && !gauge.hidden, '#p441TargetGauge must remain visible during prep');
assert.ok(wpmBar, '#p37WpmBar must exist in DOM');
assert.equal(wpmBar.hidden, true, '#p37WpmBar must be hidden during prep to avoid duplicate reading-time estimates');

// Closing prep reveals #p37WpmBar for the passage reading stage
prepDetails.open = false;
rehCtx.window.p527StartReadingGauge();
assert.equal(wpmBar.hidden, false, '#p37WpmBar must become visible once prep closes');

// Without prep panel open, #p37WpmBar is visible immediately
const bodyNoPrep = makeEl('div', { id: 'ekPlayBody' });
bodyNoPrep.appendChild(makeEl('button', { class: 'ek-choice' }, '1. Choice A'));
let wrappedLoad2 = () => {};
const rehCtx2 = vm.createContext({
  window: { EigoFlowReadingSlashFlow: dataCtx.EigoFlowReadingSlashFlow },
  document: { getElementById: (id) => (id === 'ekPlayBody' ? bodyNoPrep : bodyNoPrep.querySelector('#' + id)) },
  setInterval: () => 999,
  clearInterval: () => {},
  setTimeout: () => 0,
  Date, Math, Array, Object, String, Number, Boolean, RegExp, console,
});
rehCtx2.window.document = rehCtx2.document;
vm.runInContext(load('js/eiken/app-exam-rehearsal.js'), rehCtx2);
rehCtx2.window.EigoFlowExamRehearsal.create({
  EK: { kind: 'part', partKey: 'reading', grade: '4', idx: 0, answered: false, queue: [q4] },
  p98GetStdTimeMs: () => 60000,
  wrapFn: (name, fn) => { if (name === 'loadEikenQuestion') wrappedLoad2 = fn(wrappedLoad2); },
  $: (id) => (id === 'ekPlayBody' ? bodyNoPrep : bodyNoPrep.querySelector('#' + id)),
  el: makeEl,
  sfx: { tap: () => {} },
  soundAllowed: () => true,
  kmState: () => ({}),
  saveData: () => {},
});
wrappedLoad2();
assert.equal(bodyNoPrep.querySelector('#p37WpmBar').hidden, false, '#p37WpmBar must be visible when prep panel is not open');

console.log('PASS: phase-739 reading prep single estimate line verified');
