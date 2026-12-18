import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../../js/core/answer-translation.js', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../../js/app.js', import.meta.url), 'utf8');

const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((app.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 412, `version mismatch: sw=${swVer} app=${appVer}`);
assert.ok(Buffer.byteLength(src, 'utf8') < 80 * 1024, `answer-translation.js must stay < 80KiB (got ${Buffer.byteLength(src, 'utf8')}B)`);

const sandbox = {
  window: {},
  document: {
    readyState: 'loading',
    addEventListener: () => {},
    querySelectorAll: () => [],
    getElementById: () => null
  },
  MutationObserver: class { observe() {} disconnect() {} },
  console
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox);

const AT = sandbox.EigoFlowAnswerTranslation;
assert.ok(AT && typeof AT.deriveReasoningPath === 'function', 'deriveReasoningPath must be exported');

// Exact #101 repro: conditional if-clause with tomorrow must NOT advise choosing will/be going to
const r101 = AT.deriveReasoningPath(
  'If it ( ) sunny tomorrow, we will go hiking.',
  '条件のifの節の中では未来のことでも現在形（is）を使います。',
  'is'
);
assert.ok(!/will\s*\/\s*be going to/.test(r101), `#101 repro must not recommend will/be going to (got: ${r101})`);
assert.ok(r101.includes('現在形'), `#101 repro must explain present tense in conditional clause (got: ${r101})`);

// Normal future question with will answer MUST still emit future marker rule
const rFut = AT.deriveReasoningPath(
  'We ( ) go to the park tomorrow.',
  '未来の文なので will を使います。',
  'will'
);
assert.ok(rFut.includes('tomorrow') && rFut.includes('will'), `normal future question must keep future rule (got: ${rFut})`);

console.log('PASS phase-468-fix-101-if-tomorrow-reasoning (v' + swVer + ', ' + Buffer.byteLength(src, 'utf8') + 'B)');
