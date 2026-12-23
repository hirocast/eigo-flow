import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const kfSrc = fs.readFileSync(path.join(root, 'js/vocab/app-kotoba-flow.js'), 'utf8');
const cssSrc = fs.readFileSync(path.join(root, 'css/styles.css'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

// 1. Static assertions on compact 1-row sticky action bar & wrong-answer example box
assert.ok(
  kfSrc.includes('function renderKfWrongExample725(q)'),
  'app-kotoba-flow.js must define renderKfWrongExample725'
);
assert.ok(
  kfSrc.includes("box.id = 'kfExampleBox'") && kfSrc.includes("box.className = 'p725-kf-example'"),
  'renderKfWrongExample725 must create #kfExampleBox.p725-kf-example'
);
assert.ok(
  kfSrc.includes('const hasExBox725 = renderKfWrongExample725(q);'),
  'wrong-answer handler must render #kfExampleBox via renderKfWrongExample725'
);
assert.ok(
  kfSrc.includes('renderKfWrongExample725(null);'),
  'loadKotobaFlowQuestion / correct answer must reset #kfExampleBox'
);

// 2. Skip button must not force 2-row stacking (no width:100% / margin-top:6px)
const skipBlockIdx = kfSrc.indexOf("skipBtn.id = 'btnKfSkipFix'");
assert.ok(skipBlockIdx > 0, 'btnKfSkipFix creation block must exist');
const skipBlock = kfSrc.slice(skipBlockIdx, skipBlockIdx + 420);
assert.ok(
  !skipBlock.includes('width:100%') && !skipBlock.includes('margin-top:6px'),
  'btnKfSkipFix must not force full-width 2-row stacking'
);
assert.ok(
  skipBlock.includes('white-space:nowrap'),
  'btnKfSkipFix must stay single-line compact'
);
assert.ok(
  kfSrc.includes('緑の正解を選び直す（右でスキップ可）'),
  'disabled #btnKfNext label must explain both green re-pick and right-side skip in 1 line'
);

// 3. CSS sticky 1-row bar & compact example box rules
assert.ok(
  cssSrc.includes('#kfPlay.kf-answered #kfNextStickyBar') &&
    cssSrc.includes('position: sticky;') &&
    cssSrc.includes('flex-wrap: nowrap;'),
  'CSS must keep #kfNextStickyBar sticky at bottom and single-row (flex-wrap: nowrap)'
);
assert.ok(
  cssSrc.includes('#kfPlay.kf-answered #kfExampleBox') && cssSrc.includes('.p725-kf-example[hidden]'),
  'CSS must style #kfExampleBox and hide it when [hidden]'
);

// 4. Version parity
const swVer = (swSrc.match(/eigo-flow-(v\d+)/) || [])[1];
const appVer = (appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'(v\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer, `sw.js (${swVer}) and js/app.js (${appVer}) must match`);

console.log('PASS phase-725-vocab-wrong-skip-fit-and-example');
