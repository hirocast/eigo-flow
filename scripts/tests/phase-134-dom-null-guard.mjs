// ============================================================================
// Eigo Flow — Phase 134 Hotfix Regression Test: DOM Null Guard
// Verifies that Element/DocumentFragment.{append,prepend,replaceChildren,before,after}
// never render literal "null", "undefined", or "false" text nodes when conditional
// expressions evaluate to null/undefined/false (e.g. ekExplainBox.replaceChildren).
// ============================================================================
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

function makeMockProto() {
  return {
    append(...args) { this.children.push(...args.map((a) => (typeof a === 'object' ? a : String(a)))); },
    prepend(...args) { this.children.unshift(...args.map((a) => (typeof a === 'object' ? a : String(a)))); },
    replaceChildren(...args) { this.children = args.map((a) => (typeof a === 'object' ? a : String(a))); },
    before(...args) { this.beforeArgs = args.map((a) => (typeof a === 'object' ? a : String(a))); },
    after(...args) { this.afterArgs = args.map((a) => (typeof a === 'object' ? a : String(a))); }
  };
}

function MockElement() { this.children = []; }
MockElement.prototype = makeMockProto();

function MockFragment() { this.children = []; }
MockFragment.prototype = makeMockProto();

const sandbox = {
  console,
  Math,
  Date,
  JSON,
  Array,
  Object,
  String,
  Number,
  Boolean,
  RegExp,
  Error,
  Element: MockElement,
  DocumentFragment: MockFragment
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.self = sandbox;
vm.createContext(sandbox);

const code = fs.readFileSync(path.join(rootDir, 'js/home/auto-nav-plugins.js'), 'utf8');
vm.runInContext(code, sandbox, { filename: 'js/home/auto-nav-plugins.js' });

assert.equal(sandbox.__eigoFlowDomNullGuardInstalled, true, 'DOM null guard must be installed');

const box = new MockElement();
const okNode = { tag: 'div', text: '⭕ 正解！' };
const fsrsNode = { tag: 'div', text: '🧠 FSRS記憶定着' };
const expNode = { tag: 'div', text: '正解：Do you know where he lives?' };

box.replaceChildren(okNode, null, fsrsNode, null, undefined, false, expNode, null, 0, '');
assert.deepEqual(box.children, [okNode, fsrsNode, expNode, '0', ''], 'replaceChildren must strip null/undefined/false while keeping nodes, 0, and strings');
assert.equal(box.children.includes('null'), false, 'No literal "null" text node allowed');

box.append(null, '音声ボタン', undefined, false);
assert.equal(box.children[box.children.length - 1], '音声ボタン');
assert.equal(box.children.includes('null'), false);

box.prepend(null, '先頭バナー', false);
assert.equal(box.children[0], '先頭バナー');

box.before(null, '前', undefined);
assert.deepEqual(box.beforeArgs, ['前']);

box.after(false, '後', null);
assert.deepEqual(box.afterArgs, ['後']);

const frag = new MockFragment();
frag.append(null, okNode, undefined, false);
assert.deepEqual(frag.children, [okNode]);

console.log('PASS phase-134-dom-null-guard.mjs');
