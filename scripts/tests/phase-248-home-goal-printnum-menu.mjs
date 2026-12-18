import assert from 'node:assert/strict';
import fs from 'node:fs';

const swJs = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const kumonCoreJs = fs.readFileSync('js/kumon/app-kumon-core.js', 'utf8');
const focusHomeJs = fs.readFileSync('js/home/app-focus-home.js', 'utf8');
const eikenRunJs = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const kumonRunJs = fs.readFileSync('js/kumon/app-kumon-run.js', 'utf8');
const indexHtml = fs.readFileSync('index.html', 'utf8');

// 1. Dynamic version parity (>= v198)
const swMatch = swJs.match(/eigo-flow-v(\d+)/);
const appMatch = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swMatch && appMatch, 'Version markers must exist');
assert.equal(swMatch[1], appMatch[1], 'sw.js and js/app.js versions must match');
assert.ok(Number(swMatch[1]) >= 198, 'Version must be >= v198');

// 2. #196: Goal-met hero card shows clear completion title/desc & responsive toast on Done button
assert.ok(focusHomeJs.includes('const todayActualDone = p116PrintStats.done;'), '#196: actual done count must not be clamped when displaying completed count');
assert.ok(focusHomeJs.includes('🎉 今日の目標クリア！'), '#196: hero title must reflect completion state instead of contradictory weak drill heading');
assert.ok(focusHomeJs.includes('今日は終了してOK！おつかれさま。'), '#196/#335: goal-met desc must reassure user they can stop today while main CTA launches next print');

// 3. #244: Always-visible print number (including 6th+ print) across Home, Eiken Play, Kumon Play, and Result
assert.ok(indexHtml.includes('id="ekPrintNumBadge"') && indexHtml.includes('id="kmPrintNumBadge"'), '#244: in-study print number badges must exist in index.html');
assert.ok(eikenRunJs.includes('📄 今日 ${st248.nextNum}枚目'), '#244: Eiken play header must show current print number');
assert.ok(kumonRunJs.includes('📄 今日 ${st248.nextNum}枚目'), '#244: Kumon play header must show current print number');
assert.ok(kumonCoreJs.includes('💮 今日 ${st.done}枚完了！（目標 ${st.goal}枚＋追加 ${st.done - st.goal}枚・次は ${st.nextNum}枚目）'), '#244: print stack bar must display exact count and next print number beyond goal');

// 4. #224: Remove contradictory "もう1枚すすめてもOK" and double question counts in sprint grid
assert.ok(!kumonCoreJs.includes('もう1枚すすめてもOK'), '#224: contradictory prompt must be removed from completed print stack header');
assert.ok(focusHomeJs.includes('▸ 追加で練習する（任意・${todayActualDone + 1}枚目）'), '#224: optional extra practice summary must clarify optionality and print number');
assert.ok(!focusHomeJs.includes('⚡ ⑤ ケアレスミス撲滅ドリル（10問）'), '#224: double question count and internal circled number removed');
assert.ok(focusHomeJs.includes('⚡ ケアレスミス撲滅ドリル'), '#224: clean careless drill button label present');

console.log('PASS: phase-248-home-goal-printnum-menu (#196, #244, #224, v198+)');
