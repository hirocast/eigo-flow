import assert from 'node:assert/strict';
import fs from 'node:fs';

const swJs = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const eikenRunJs = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const eikenCoreJs = (fs.readFileSync('js/eiken/app-eiken-core.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/eiken-svg-scenes.js', 'utf8'));
const pinnacleJs = fs.readFileSync('js/fluency/app-pinnacle-drill.js', 'utf8');

// 1. Dynamic version parity (>= v220)
const swMatch = swJs.match(/eigo-flow-v(\d+)/);
const appMatch = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swMatch && appMatch, 'Version markers must exist');
assert.equal(swMatch[1], appMatch[1], 'sw.js and js/app.js versions must match');
assert.ok(Number(swMatch[1]) >= 220, 'Version must be >= v220');

// 2. Issue #336: Dynamic choice count in listening intro & keyboard hint (3-choice shows 3択 / 1〜3キー)
assert.ok(
  !eikenRunJs.includes('まず音声を聞いて4択で答えよう'),
  '#336: listening intro must not hardcode 4択 when 3-choice Part 1 questions exist'
);
assert.ok(
  !eikenRunJs.includes('⌨️ 1〜4キーで選択・矢印キーで移動・Enterで次へ'),
  '#336: keyboard hint must not hardcode 1〜4キー'
);
assert.ok(
  eikenRunJs.includes('const nOpt = (typeof body.querySelectorAll === \'function\' ? body.querySelectorAll(\'.ek-choice\').length : 0) || 4;') &&
  eikenRunJs.includes('⌨️ ${nOpt}択から選ぶ（1〜${nOpt}キー／タップ'),
  '#336: keyboard hint must derive choice count dynamically from rendered .ek-choice buttons'
);

// 3. Issue #336: Clock SVG geometry matches exact 7:00 (210 deg) and 2:00 (60 deg)
const handMatch = eikenCoreJs.match(/const hx = is7 \? (\d+) : (\d+), hy = is7 \? (\d+) : (\d+);/);
assert.ok(handMatch, '#336: clock7/clock2 hour hand coordinates must exist');
const [, hx7, hx2, hy7, hy2] = handMatch.map(Number);
// Angle clockwise from 12 o'clock (0 deg = up, 180 deg = 6:00, 210 deg = 7:00, 60 deg = 2:00)
const degFrom12 = (x, y) => {
  const rad = Math.atan2(x - 180, 75 - y);
  return ((rad * 180 / Math.PI) + 360) % 360;
};
const ang7 = degFrom12(hx7, hy7);
const ang2 = degFrom12(hx2, hy2);
assert.ok(Math.abs(ang7 - 210) <= 1.5, `#336: clock7 hour hand must point to 7:00 (210 deg), got ${ang7.toFixed(1)} deg`);
assert.ok(Math.abs(ang2 - 60) <= 1.5, `#336: clock2 hour hand must point to 2:00 (60 deg), got ${ang2.toFixed(1)} deg`);
assert.ok(eikenCoreJs.includes('Array.from({ length: 12 }'), '#336: clock face must render 12 hour tick marks so time stays readable when text is masked');

// 4. Neutral icon for p30_time Part 1 generic time scene (no misleading 3:00 clock emoji)
assert.ok(!pinnacleJs.includes("p30_time:   { bg: '#eef2ff', icon: '🕒'"), '#336: p30_time should not use 3:00 clock face emoji');
assert.ok(pinnacleJs.includes("p30_time:   { bg: '#eef2ff', icon: '🗓️'"), '#336: p30_time should use neutral calendar icon');

// 5. Stage 4 file-size cap check (< 81,920 B)
assert.ok(fs.statSync('js/eiken/app-eiken-run.js').size < 81920, 'js/eiken/app-eiken-run.js must stay < 80KB');

console.log(`PASS: phase-274-g5-listening-clock-issue336 (#336, v220+, clock7=${ang7.toFixed(1)}deg, clock2=${ang2.toFixed(1)}deg)`);
