// Phase 607 (#183 / #184) behavior regression test:
// 1) openWritingBridgeModal never crashes when ctx.sfx lacks nudge() (#184)
// 2) "❓ 分からない（答えを見る）" reveals model answers, tipBox, and nextBtn even after a wrong submit (#184)
// 3) First wrong submit records FSRS miss permanently, shows concrete model corrections (模範修正), tipBox, and optional nextBtn (#183)
// 4) study-order.js & auto-nav-plugins.js both define sfx.nudge
// 5) sw.js and js/app.js versions match and >= 545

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
  assert.ok(swVer >= 545 && swVer === appVer, `version parity >= 545: sw=${swVer}, app=${appVer}`);
}

// 2. Caller sfx.nudge presence check
{
  assert.ok(loadSrc('js/vocab/study-order.js').includes('nudge: function'), 'study-order.js provides sfx.nudge');
  assert.ok(loadSrc('js/home/auto-nav-plugins.js').includes('nudge: () =>'), 'auto-nav-plugins.js provides sfx.nudge');
}

// 3. Minimal fake DOM + VM execution of openWritingBridgeModal WITHOUT sfx.nudge
function makeEl(tag, attrs, ...kids) {
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    attrs: {},
    style: {},
    children: [],
    listeners: {},
    value: '',
    open: false,
    _text: '',
    setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); },
    getAttribute(k) { return this.attrs[k]; },
    addEventListener(ev, fn) { (this.listeners[ev] = this.listeners[ev] || []).push(fn); },
    dispatch(ev) { (this.listeners[ev] || []).forEach(fn => fn({ preventDefault() {} })); },
    click() {
      if (typeof this.onclick === 'function') this.onclick();
      this.dispatch('click');
    },
    appendChild(ch) { if (ch) this.children.push(ch); return ch; },
    showModal() { this.open = true; },
    close() { this.open = false; },
    get textContent() { return this._text + this.children.map(c => (typeof c === 'string' ? c : c.textContent)).join(''); },
    set textContent(v) { this._text = String(v == null ? '' : v); this.children = []; },
    set innerHTML(v) { if (v === '') { this.children = []; this._text = ''; } },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        if (!n || typeof n === 'string') return;
        const mAttr = sel.match(/^\[([^\]]+)\]$/);
        if (mAttr && n.attrs && Object.prototype.hasOwnProperty.call(n.attrs, mAttr[1])) out.push(n);
        else if (sel.startsWith('#') && n.id === sel.slice(1)) out.push(n);
        else if (n.tagName && n.tagName.toLowerCase() === sel.toLowerCase()) out.push(n);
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
      if (k === 'style') {
        String(v).split(';').forEach(pair => {
          const idx = pair.indexOf(':');
          if (idx > 0) {
            const prop = pair.slice(0, idx).trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase());
            node.style[prop] = pair.slice(idx + 1).trim();
          }
        });
      } else if (k === 'onclick' && typeof v === 'function') {
        node.onclick = v;
      } else {
        node.setAttribute(k, v);
      }
    }
  }
  for (const ch of kids) {
    if (ch == null || ch === false) continue;
    if (typeof ch === 'string' || typeof ch === 'number') node.children.push(String(ch));
    else node.children.push(ch);
  }
  return node;
}

{
  const body = makeEl('body');
  const fsrsCalls = [];
  const ctx = {
    document: { body, getElementById: (id) => body.querySelector('#' + id), createElement: (t) => makeEl(t) },
    setTimeout: () => 0,
    console
  };
  ctx.window = ctx;
  vm.runInNewContext(loadSrc('js/core/study-bridge.js'), ctx, { filename: 'js/core/study-bridge.js' });
  const WB = ctx.EigoFlowStudySuite;

  // Deliberately omit sfx.nudge (exact repro of study-order.js / auto-nav-plugins.js bug!)
  WB.openWritingBridgeModal({
    $: (id) => body.querySelector('#' + id),
    el: makeEl,
    sfx: { tap: () => {}, ok: () => {} },
    soundAllowed: () => false,
    speakNow: () => {},
    saveData: () => {},
    p104RecordFsrs: (id, isOk) => fsrsCalls.push({ id, isOk })
  }, 'all');

  const dlg = body.querySelector('#p133WritingBridgeDlg');
  assert.ok(dlg, 'writing bridge modal opened');
  const inputs = dlg.querySelectorAll('input');
  assert.ok(inputs.length >= 1, 'blank inputs rendered');
  const submitBtn = dlg.querySelector('[data-bridge-submit]');
  const giveUpBtn = dlg.querySelector('[data-bridge-giveup]');
  const nextBtn = dlg.querySelectorAll('button').find(b => b.textContent.includes('次の型へ') || b.textContent.includes('結果を見る'));
  assert.ok(submitBtn && giveUpBtn && nextBtn, 'submit, giveUp, next buttons exist');

  // Step 1: Wrong submit must not throw, records miss, shows 模範修正 & nextBtn
  inputs[0].value = 'useually';
  submitBtn.click();
  assert.equal(fsrsCalls.length, 1, 'first wrong submit records FSRS');
  assert.equal(fsrsCalls[0].isOk, false, 'FSRS miss recorded as false');
  assert.ok(dlg.textContent.includes('模範修正'), `auto correction shown: ${dlg.textContent}`);
  assert.ok(dlg.textContent.includes('「useually」→「'), `shows typed -> expected diff: ${dlg.textContent}`);
  assert.ok(dlg.textContent.includes('復習リストに記録済み'), 'states formal miss recorded');
  assert.notEqual(nextBtn.style.display, 'none', 'nextBtn available immediately for optional retry');

  // Step 2: Clicking "❓ 分からない（答えを見る）" after wrong submit must work without throwing
  giveUpBtn.click();
  assert.ok(inputs[0].value && inputs[0].value !== 'useually', 'giveUp fills model answer');
  assert.equal(giveUpBtn.style.display, 'none', 'giveUp button hidden after reveal');
  assert.equal(submitBtn.style.display, 'none', 'submit button hidden after reveal');
  assert.notEqual(nextBtn.style.display, 'none', 'nextBtn visible after reveal');
  assert.equal(fsrsCalls.length, 1, 'does not double-record FSRS on giveUp after wrong submit');
}

console.log('PASS: phase-607-fix-183-184-writing-bridge-sfx-correction');
