// Phase 507 (#130): Writing grade button explicitly states online check & text transmission before clicking,
// and shows a pre-click 1-line notice (including readonly mode notice when __EIGO_FLOW_READONLY__ is true).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const coachSrc = fs.readFileSync('js/eiken/writing-coach.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

function runEnhance(isReadonly) {
  function mkEl(tag, opts = {}) {
    const node = {
      tagName: String(tag || 'div').toUpperCase(),
      id: opts.id || '',
      className: opts.className || '',
      textContent: opts.textContent || '',
      value: opts.value || '',
      innerHTML: '',
      hidden: false,
      style: { cssText: '', display: '' },
      dataset: {},
      children: [],
      parentNode: null,
      appendChild(c) { if (c) { c.parentNode = this; this.children.push(c); } return c; },
      append(...cs) { cs.forEach(c => { if (c && typeof c === 'object') this.appendChild(c); }); },
      insertBefore(c) { return this.appendChild(c); },
      addEventListener() {}, setAttribute() {}, getAttribute() { return ''; }, removeEventListener() {}, classList: { contains: () => false, add() {}, remove() {} },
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
              (sel === 'textarea.ek-write-area' && c.tagName === 'TEXTAREA' && String(c.className).includes('ek-write-area')) || (sel === 'textarea' && c.tagName === 'TEXTAREA') || (sel === ':scope > div.row' && c.tagName === 'DIV' && String(c.className).includes('row'));
            if (match) out.push(c);
            walk(c);
          }
        };
        walk(this);
        return out;
      }
    };
    return node;
  }

  const body = mkEl('div', { id: 'ekPlayBody' });
  const ta = mkEl('textarea', { className: 'ek-write-area' });
  const legacyRow = mkEl('div', { className: 'row' });
  const btnInstant = mkEl('button', { textContent: '即時採点' });
  legacyRow.appendChild(btnInstant);
  body.append(ta, legacyRow);

  let tickFn = null;
  const sandbox = {
    window: null,
    globalThis: null,
    __EIGO_FLOW_READONLY__: isReadonly,
    MutationObserver: class { constructor(cb) { tickFn = cb; } observe() {} },
    document: {
      readyState: 'complete',
      body: mkEl('body'),
      createElement: (tag) => mkEl(tag),
      createTextNode: (t) => ({ textContent: String(t || '') }),
      getElementById: (id) => (id === 'ekPlayBody' ? body : null),
      addEventListener() {}
    },
    localStorage: { getItem: () => null, setItem: () => {} },
    setTimeout, clearTimeout, setInterval, clearInterval,
    console
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(coachSrc, sandbox);
  assert.ok(body.querySelector('#p136UnifiedWrap'), 'p136UnifiedWrap must be mounted');
  return {
    btn: body.querySelector('#p136UnifiedGradeBtn'),
    note: body.querySelector('#p130OnlineSendNote')
  };
}

// 1. Normal mode
const normal = runEnhance(false);
assert.ok(normal.btn, 'unified grade button must exist');
assert.ok(normal.btn.textContent.includes('オンライン') && normal.btn.textContent.includes('送信'), 'button must state online + send before clicking');
assert.ok(!normal.btn.textContent.includes('自動'), 'button must not say 自動');
assert.ok(normal.note && normal.note.textContent.includes('オンライン') && normal.note.textContent.includes('送信'), 'pre-click notice must explain online transmission');

// 2. Readonly mode
const ro = runEnhance(true);
assert.ok(ro.note && ro.note.textContent.includes('確認モード') && ro.note.textContent.includes('送信'), 'readonly mode notice must clarify transmission still occurs on click');

// 3. Version parity >= 449
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer >= 449 && swVer === appVer, `sw/app version parity failed: sw=${swVer} app=${appVer}`);

console.log(`PASS phase-507-fix-130-writing-online-send-label (v${swVer})`);
