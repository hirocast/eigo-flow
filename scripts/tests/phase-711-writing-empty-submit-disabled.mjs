import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const coachSrc = fs.readFileSync('js/eiken/writing-coach.js', 'utf8');
const cssSrc = fs.readFileSync('css/ux-polish.css', 'utf8');
const swVer = Number((fs.readFileSync('sw.js', 'utf8').match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((fs.readFileSync('js/app.js', 'utf8').match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1]);
assert.equal(swVer, appVer, 'sw/app version mismatch');
assert.ok(swVer >= 638, `expected >= v638, got v${swVer}`);
assert.ok(cssSrc.includes('#p136UnifiedGradeBtn:disabled') && cssSrc.includes('.is-empty-disabled'), 'CSS must style disabled writing submit CTA');

function mkEl(tag, opts = {}) {
  const listeners = {};
  const attrs = {};
  const cls = new Set(String(opts.className || '').split(/\s+/).filter(Boolean));
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    id: opts.id || '',
    className: opts.className || '',
    textContent: opts.textContent || '',
    value: opts.value || '',
    innerHTML: '',
    hidden: false,
    disabled: false,
    style: { cssText: '', display: '' },
    dataset: {},
    children: [],
    parentNode: null,
    appendChild(c) { if (c) { c.parentNode = this; this.children.push(c); } return c; },
    append(...cs) { cs.forEach((c) => { if (c && typeof c === 'object') this.appendChild(c); }); },
    insertBefore(c) { return this.appendChild(c); },
    addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    removeEventListener() {},
    dispatch(ev) { (listeners[ev] || []).forEach((fn) => fn({ target: this })); },
    setAttribute(k, v) { attrs[k] = String(v); },
    getAttribute(k) { return attrs[k] || ''; },
    classList: {
      contains: (c) => cls.has(c),
      add: (c) => cls.add(c),
      remove: (c) => cls.delete(c),
      toggle: (c, force) => { if (force === undefined) { if (cls.has(c)) cls.delete(c); else cls.add(c); } else if (force) cls.add(c); else cls.delete(c); },
    },
    closest(sel) {
      if (sel === 'div.row') {
        let cur = this.parentNode;
        while (cur) {
          if (cur.tagName === 'DIV' && String(cur.className).includes('row')) return cur;
          cur = cur.parentNode;
        }
      }
      return null;
    },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        for (const c of (n.children || [])) {
          const match =
            (sel.startsWith('#') && c.id === sel.slice(1)) ||
            (sel === 'button' && c.tagName === 'BUTTON') ||
            (sel === 'textarea.ek-write-area' && c.tagName === 'TEXTAREA' && String(c.className).includes('ek-write-area')) ||
            (sel === 'textarea' && c.tagName === 'TEXTAREA') ||
            (sel === ':scope > div.row' && c.tagName === 'DIV' && String(c.className).includes('row'));
          if (match) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    },
  };
  return node;
}

const body = mkEl('div', { id: 'ekPlayBody' });
const ta = mkEl('textarea', { className: 'ek-write-area', value: '' });
const legacyRow = mkEl('div', { className: 'row' });
const btnInstant = mkEl('button', { textContent: '即時採点' });
legacyRow.appendChild(btnInstant);
body.append(ta, legacyRow);

const sandbox = {
  window: null,
  globalThis: null,
  MutationObserver: class { observe() {} },
  document: {
    readyState: 'complete',
    body: mkEl('body'),
    createElement: (tag) => mkEl(tag),
    createTextNode: (t) => ({ textContent: String(t || '') }),
    getElementById: (id) => (id === 'ekPlayBody' ? body : null),
    addEventListener() {},
  },
  localStorage: { getItem: () => null, setItem() {} },
  setTimeout, clearTimeout, setInterval, clearInterval,
  console,
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(coachSrc, sandbox);

const btn = body.querySelector('#p136UnifiedGradeBtn');
assert.ok(btn, 'unified grade button must exist');

// 1. Initially empty -> disabled
assert.equal(btn.disabled, true, 'submit button must be disabled when textarea is empty');
assert.equal(btn.getAttribute('aria-disabled'), 'true', 'aria-disabled must be true when empty');
assert.equal(btn.classList.contains('is-empty-disabled'), true, 'is-empty-disabled class must be present when empty');

// 2. Typing text -> enabled
ta.value = 'I like dogs because they are cute.';
ta.dispatch('input');
assert.equal(btn.disabled, false, 'submit button must be enabled once text is entered');
assert.equal(btn.getAttribute('aria-disabled'), 'false', 'aria-disabled must be false when text is entered');
assert.equal(btn.classList.contains('is-empty-disabled'), false, 'is-empty-disabled class must be removed when text is entered');

// 3. Clearing back to whitespace -> disabled again
ta.value = '   \n  ';
ta.dispatch('input');
assert.equal(btn.disabled, true, 'submit button must return to disabled when cleared to whitespace');
assert.equal(btn.getAttribute('aria-disabled'), 'true', 'aria-disabled must return to true when cleared');

console.log('PASS: phase-711-writing-empty-submit-disabled');
