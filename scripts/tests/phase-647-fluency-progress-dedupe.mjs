import assert from 'node:assert/strict';
import fs from 'node:fs';

const growth = fs.readFileSync('js/fluency/app-fluency-growth.js', 'utf8');
const rally = fs.readFileSync('js/fluency/app-fluency-rally.js', 'utf8');
const css = fs.readFileSync('css/ux-polish.css', 'utf8');

// 1. Single speed target (not "1.5秒 → 0.5秒")
assert.ok(growth.includes('目標0.5秒'), 'Flash guide must show single speed target 目標0.5秒');
assert.ok(!growth.includes('目標1.5秒 → 0.5秒'), 'Flash guide must not show dual speed target');

// 2. Shadowing step note must not duplicate "1/3" with the 1/3 button label
assert.ok(!growth.includes('ステップ 1/3：まずはゆっくり聞いてマネしよう'), 'Shadowing note must not duplicate 1/3');

// 3. Shadowing mode bar must not duplicate total count ("全N本") alongside (x/N)
assert.ok(!rally.includes('全${app.FL_SHADOW_ITEMS.length}本（連続発話含む）'), 'Shadowing mode bar must not duplicate total item count');

// 4. Global overall counter hidden during active Fluency Dojo drill
assert.match(css, /\.global-pos-bar\.is-fluency-drill\s+#gposOverall\s*\{\s*display:\s*none\s*!important;\s*\}/, 'Global overall counter must be hidden in fluency drill mode');

console.log('PASS phase-647-fluency-progress-dedupe');
