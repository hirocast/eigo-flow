import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const uxCss = fs.readFileSync(path.join(root, 'css/ux-polish.css'), 'utf8');
const stylesCss = fs.readFileSync(path.join(root, 'css/styles.css'), 'utf8');
const pinnacleJs = fs.readFileSync(path.join(root, 'js/fluency/app-pinnacle-drill.js'), 'utf8');

// 1. #753: Readonly banner min-height rule in ux-polish.css must NOT match generic dialog[open] (which stretched #dlgSettings .dlg-head to 100dvh)
assert.ok(
  !/^\s*dialog\[open\]:has\(>\s*\.p743-modal-readonly-banner\)/m.test(uxCss),
  'ux-polish.css must scope :has(> .p743-modal-readonly-banner) min-height rules to fullscreen dialogs only, not generic dialog[open]'
);
assert.ok(
  /#p111RapidVocabDlg\[open\]:has\(>\s*\.p743-modal-readonly-banner\)\s*>\s*:not\(\.p743-modal-readonly-banner\)/.test(uxCss),
  'ux-polish.css must still apply :has(> .p743-modal-readonly-banner) min-height adjustment to fullscreen question dialogs'
);

// #753: #dlgSettings title simplified & advanced multi-save/backup/jargon folded inside collapsed <details id="settingsAdvancedDetails">
const dlgStart = html.indexOf('<dialog id="dlgSettings"');
const dlgEnd = html.indexOf('</dialog>', dlgStart);
assert.ok(dlgStart !== -1 && dlgEnd > dlgStart, '#dlgSettings must exist in index.html');
const dlgHtml = html.slice(dlgStart, dlgEnd);
assert.ok(dlgHtml.includes('<h2 id="dlgSettingsTitle">⚙️ 設定</h2>'), '#dlgSettings title should be concise "⚙️ 設定"');
const advStart = dlgHtml.indexOf('<details id="settingsAdvancedDetails"');
const advEnd = dlgHtml.indexOf('</details>', advStart);
assert.ok(advStart !== -1 && advEnd > advStart, '#settingsAdvancedDetails must exist inside #dlgSettings');
assert.ok(!/<details id="settingsAdvancedDetails"[^>]*\bopen\b/.test(dlgHtml), '#settingsAdvancedDetails must be collapsed by default');
const aboveFoldHtml = dlgHtml.slice(0, advStart);
for (const jargon of ['マルチセーブ管理', '道場Master', '連続/最高WPM', 'RTU1.', 'JSON保存']) {
  assert.ok(!aboveFoldHtml.includes(jargon), `Primary learner view of #dlgSettings must not expose "${jargon}" above collapsed details`);
}
for (const chipId of ['setSound', 'setSpeed', 'setCud', 'setReduce', 'setTheme']) {
  assert.ok(aboveFoldHtml.includes(`id="${chipId}"`), `Primary setting chip #${chipId} must remain above collapsed details`);
}

// 2. #754: Japanese phrase-aware wrapping (word-break: auto-phrase) applied to home & vocab descriptions/cards
assert.ok(
  /\.p85-hero-desc[\s\S]*?\.kf-lv-card[\s\S]*?\.entry-hub-guide[\s\S]*?word-break:\s*auto-phrase;/m.test(stylesCss),
  'css/styles.css must apply word-break: auto-phrase to home & vocab descriptions/cards'
);

// 3. #755: Behavioral test on p30MiniExampleObj — never outputs duplicated "頻出フレーズ / 頻出フレーズ"
const sandbox = {
  window: {},
  document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] },
  EIGO_FLOW_CORE_LOGIC: {
    WORD_EPISODES: [
      {
        w: 'parent',
        word: 'parent',
        collocations: [
          { en: 'my parents', ja: '頻出フレーズ' },
          { en: 'talk with parents', ja: '頻出フレーズ' }
        ]
      },
      {
        w: 'brother',
        word: 'brother',
        memoryHook: '家族の呼び方の基本語',
        collocations: [
          { en: 'older brother', ja: '頻出フレーズ' },
          { en: 'little brother', ja: '頻出フレーズ' }
        ]
      },
      {
        w: 'school',
        word: 'school',
        collocations: [
          { en: 'go to school', ja: '学校へ行く' },
          { en: 'after school', ja: '放課後' }
        ]
      },
      {
        w: 'apple',
        word: 'apple',
        collocations: [
          { en: 'an apple', ja: 'りんご' },
          { en: 'red apple', ja: 'りんご' }
        ]
      }
    ]
  },
  EIGO_FLOW_FLUENCY_DATA: {},
  console,
  setTimeout,
  clearTimeout
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(pinnacleJs, sandbox);
assert.ok(sandbox.EigoFlowPinnacleDrill && typeof sandbox.EigoFlowPinnacleDrill.create === 'function');
const mockApp = {
  $: () => null,
  el: () => ({}),
  wrapFn: () => {},
  sfx: { tap: () => {} },
  saveData: () => {},
  soundAllowed: () => false,
  toast: () => {},
  kmState: () => ({}),
  EIKEN_EXAM_DATA: { 5: {}, 4: {}, 3: {} },
  EIKEN5_FULL_VOCAB: []
};
sandbox.EigoFlowPinnacleDrill.create(mockApp);
assert.ok(sandbox.EigoFlowVocabExample && typeof sandbox.EigoFlowVocabExample.getExample === 'function');

const exParent = sandbox.EigoFlowVocabExample.getExample('parent', '親');
assert.equal(exParent.en, 'my parents / talk with parents');
assert.ok(!exParent.ja.includes('頻出フレーズ'), `parent ja must not contain placeholder 頻出フレーズ, got: ${exParent.ja}`);
assert.equal(exParent.ja, '');

const exBrother = sandbox.EigoFlowVocabExample.getExample('brother', '兄弟');
assert.equal(exBrother.en, 'older brother / little brother');
assert.equal(exBrother.ja, '家族の呼び方の基本語');

const exSchool = sandbox.EigoFlowVocabExample.getExample('school', '学校');
assert.equal(exSchool.en, 'go to school / after school');
assert.equal(exSchool.ja, '学校へ行く / 放課後');

const exApple = sandbox.EigoFlowVocabExample.getExample('apple', 'りんご');
assert.equal(exApple.ja, 'りんご', 'duplicate JA collocation meanings must be deduplicated');

console.log('PASS phase-419-settings-wrap-vocab-dup-issue753-754-755.mjs');
