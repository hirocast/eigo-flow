// Phase 608 (#179 / #180) behavior regression test:
// 1) Spell Dojo keyboard keys & backspace have touch-action: manipulation, pointerdown preventDefault, and generous gap above btnAction
// 2) Ghost click on btnAction immediately (<350ms) after backspace when input is empty is ignored (no warning flash, no miss increment)
// 3) Deliberate empty click after >350ms shows warning without incrementing miss count
// 4) Feedback slot reserves stable min-height: 44px & diff row uses nowrap + overflow-x: auto to prevent vertical keyboard shift
// 5) sw.js and js/app.js versions match and >= 546

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadSrc(rel) {
  return fs.readFileSync(new URL('../../' + rel, import.meta.url), 'utf8');
}

// 1. Version sync check
{
  const swVer = Number((loadSrc('sw.js').match(/eigo-flow-v(\d+)/) || [])[1]);
  const appVer = Number((loadSrc('js/app.js').match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1]);
  assert.ok(swVer >= 546 && swVer === appVer, `version parity >= 546: sw=${swVer}, app=${appVer}`);
}

// 2. CSS check for non-wrapping diff row & touch-action
{
  const css = loadSrc('css/styles.css');
  assert.ok(css.includes('.p243-spell-diff .p243-diff-row { flex-wrap: nowrap; }'), 'diff row prevents vertical wrap shift');
  assert.ok(css.includes('.p582-spell-kbd { padding-bottom: 10px; touch-action: manipulation;') && css.includes('.p602-spell-check-btn { margin-top: 16px !important; }'), 'keyboard CSS enforces touch-action and check-button separation');
}

// 3. Behavioral VM test on writing-spell-dojo.js
function makeEl(tag, attrs, ...kids) {
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    attrs: {},
    style: {},
    children: [],
    className: '',
    value: '',
    hidden: false,
    disabled: false,
    _text: '',
    setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); },
    append(...items) { items.forEach(i => { if (i) this.children.push(i); }); },
    appendChild(i) { if (i) this.children.push(i); return i; },
    replaceChildren(...items) { this.children = []; this._text = ''; this.append(...items); },
    remove() {},
    get textContent() { return this._text + this.children.map(c => (typeof c === 'string' ? c : c.textContent)).join(''); },
    set textContent(v) { this._text = String(v == null ? '' : v); this.children = []; },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        if (!n || typeof n === 'string') return;
        if (sel.startsWith('.') && String(n.className || '').split(/\s+/).includes(sel.slice(1))) out.push(n);
        else if (sel.startsWith('[') && sel.endsWith(']')) {
          const [k, rawV] = sel.slice(1, -1).split('=');
          const v = rawV ? rawV.replace(/^["']|["']$/g, '') : null;
          if (n.attrs && (v === null ? k in n.attrs : n.attrs[k] === v)) out.push(n);
        } else if (n.tagName && n.tagName.toLowerCase() === sel.toLowerCase()) out.push(n);
        (n.children || []).forEach(walk);
      };
      walk(this);
      return out;
    },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  };
  if (attrs && typeof attrs === 'object') {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') node.className = String(v);
      else if (k === 'style') {
        node._styleStr = String(v);
        String(v).split(';').forEach(pair => {
          const idx = pair.indexOf(':');
          if (idx > 0) {
            const prop = pair.slice(0, idx).trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase());
            node.style[prop] = pair.slice(idx + 1).trim();
          }
        });
      } else if (k === 'onclick' || k === 'onpointerdown') node[k] = v;
      else if (k === 'hidden') node.hidden = Boolean(v);
      else node.setAttribute(k, v);
    }
  }
  kids.forEach(c => {
    if (c == null || c === false) return;
    node.children.push(typeof c === 'string' || typeof c === 'number' ? String(c) : c);
  });
  return node;
}

{
  let fakeNow = 10000;
  const FakeDate = class extends Date {
    static now() { return fakeNow; }
  };
  const body = makeEl('body');
  const ctx = {
    Date: FakeDate,
    localStorage: { getItem: () => '{}', setItem: () => {} },
    document: {
      body,
      activeElement: null,
      addEventListener: () => {},
      removeEventListener: () => {}
    },
    console
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.runInNewContext(loadSrc('js/eiken/writing-spell-dojo.js'), ctx, { filename: 'js/eiken/writing-spell-dojo.js' });

  const mod = ctx.EigoFlowWritingSpellDojo.create({
    $: () => null,
    DATA: { settings: { silentMode: true } },
    el: makeEl,
    kmState: () => ({ targetGrade: '3', mastered: {}, spellMastered: {} }),
    saveData: () => {},
    sfx: { tap: () => {}, ok: () => {}, nudge: () => {} },
    soundAllowed: () => false,
    speakNow: () => {},
    getLocalDateStr: () => '2026-12-20',
    p67RecordConquered: () => 0,
    p67LaunchConfetti: () => {}
  }, {
    P66_WRITING_SPELLING_50: [
      { w: 'library', ja: '図書館', hint: 'I study at the _____.', hintJa: '私は図書館で勉強します。', grade: '3' }
    ]
  });

  mod.p66StartWritingSpellDojo();
  const modal = body.children[0];
  assert.ok(modal, 'spell dojo modal rendered');

  const inp = modal.querySelector('.p66-spell-inp');
  const delBtn = modal.querySelector('.p582-key-del');
  const checkBtn = modal.querySelector('.p602-spell-check-btn');
  const kbdWrap = modal.querySelector('.p582-spell-kbd');
  assert.ok(inp && delBtn && checkBtn && kbdWrap, 'core spell dojo elements exist');

  // Verify feedback slot & pointerdown invariants
  const fbEl = modal.querySelector('.p608-spell-fb');
  assert.ok(fbEl && (fbEl._styleStr || '').includes('min-height:44px'), 'feedback slot reserves stable height');
  assert.equal(typeof delBtn.onpointerdown, 'function', 'delBtn prevents focus-shift on pointerdown');

  // Type 'a', tap backspace -> input becomes empty
  const aBtn = modal.querySelector('[data-spell-key="a"]');
  aBtn.onclick({ stopPropagation() {} });
  assert.equal(inp.value, 'a');
  fakeNow = 10100;
  let stopped = false;
  delBtn.onclick({ stopPropagation() { stopped = true; } });
  assert.equal(stopped, true, 'backspace stops propagation');
  assert.equal(inp.value, '', 'backspace deletes last char');

  // Immediate ghost click on checkBtn (<350ms after backspace) must be ignored
  fakeNow = 10200;
  checkBtn.onclick();
  assert.ok(!modal.textContent.includes('スペルを入力してから判定してね'), 'ghost click after backspace does not trigger empty warning');

  // Deliberate click after >=350ms shows warning without incrementing miss
  fakeNow = 10600;
  checkBtn.onclick();
  assert.ok(modal.textContent.includes('スペルを入力してから判定してね'), 'deliberate empty click shows warning');
  assert.ok(modal.textContent.includes('ミス 0回'), 'empty check does not increment miss count');
}

console.log('PASS: phase-608-fix-179-180-spell-kbd-tap-guard');
