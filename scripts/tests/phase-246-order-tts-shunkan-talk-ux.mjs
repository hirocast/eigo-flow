import assert from 'node:assert/strict';
import fs from 'node:fs';

const swJs = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const eikenRunJs = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const shunkanJs = fs.readFileSync('js/fluency/app-shunkan.js', 'utf8');
const g5TalkJs = fs.readFileSync('js/fluency/app-g5-talk.js', 'utf8');
const indexHtml = fs.readFileSync('index.html', 'utf8');
const stylesCss = fs.readFileSync('css/styles.css', 'utf8');

// 1. Dynamic version parity (>= v196)
const swMatch = swJs.match(/eigo-flow-v(\d+)/);
const appMatch = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swMatch && appMatch, 'Version markers must exist in sw.js and js/app.js');
assert.equal(swMatch[1], appMatch[1], 'sw.js and js/app.js versions must match');
assert.ok(Number(swMatch[1]) >= 196, 'Version must be >= v196');

// 2. #237: Word Order chip tap speaks word when soundAllowed(), silent on undo/deselect
const orderStart = eikenRunJs.indexOf("else if (it._part === 'order')");
assert.ok(orderStart > -1, 'order branch must exist in js/eiken/app-eiken-run.js');
const orderSlice = eikenRunJs.slice(orderStart, orderStart + 2600);
assert.ok(orderSlice.includes('if (soundAllowed()) speakNow(obj.t);') || (orderSlice.includes('if (soundAllowed())') && orderSlice.includes('speakNow(') && orderSlice.includes('formatChipForTts(obj.t, it.ans)')), '#237: pool chip tap must speak obj.t (or formatted chip TTS) when soundAllowed()');
assert.ok(orderSlice.includes('if (picked.some(p => p.i === obj.i)) return;'), '#237: prevent duplicate selection/speech on already-used chip');
// Ensure undo handler (picked.splice(pi, 1)) does NOT call speakNow
const undoIdx = orderSlice.indexOf('picked.splice(pi, 1)');
const undoBlock = orderSlice.slice(undoIdx, undoIdx + 160);
assert.ok(!undoBlock.includes('speakNow'), '#237: undo/deselect must stay silent');

// 3. #218: Step 0 entry count/time, aligned wording, ①②③ step order, brief completion feedback
assert.ok(indexHtml.includes('id="btnStartShRepeat"') && indexHtml.includes('全8文・約2分'), '#218: Step 0 entry must display count and estimated time');
assert.ok(indexHtml.includes('class="btn sh-repeat-start-btn"'), '#218: Step 0 entry button must have distinct prominence class');
assert.ok(indexHtml.includes('① 🔊 お手本を聞く') && indexHtml.includes('③ ✅ 言えた！（次へ）'), '#218: Step 0 buttons must show clear ①/③ order');
assert.ok(shunkanJs.includes("'② 🎙 声でリピート判定'"), '#218: mic button in repeat mode must show ② and aligned wording');
assert.ok(shunkanJs.includes('① 聞く → ② 声でリピート判定（または音読） → ③ 言えたら次へ'), '#218: guide text must align with mic button and show ①→②→③ order');
assert.ok(shunkanJs.includes('✅ ナイス音読！次の文へ進むよ…') && shunkanJs.includes('setTimeout(() => {'), '#218: pressing Done must show brief completion feedback before advancing');

// 4. #210: Basic Conversation collapsible secondary controls, hide answer controls on pass, sticky Next button >=44px
assert.ok(indexHtml.includes('id="g5QaAnswerControls"') && indexHtml.includes('id="g5QaHelpDetails"'), '#210: answer controls wrapper and collapsible help details must exist');
assert.ok(indexHtml.includes('id="btnG5QaLifeboat1"') && indexHtml.includes('id="btnG5QaLifeboat2"'), '#210: lifeboat phrase buttons preserved inside collapsible details');
assert.ok(g5TalkJs.includes("if (ok && $('g5QaAnswerControls')) $('g5QaAnswerControls').hidden = true;"), '#210: collapse answer controls after passing answer');
assert.ok(g5TalkJs.includes("if ($('g5QaAnswerControls')) $('g5QaAnswerControls').hidden = false;"), '#210: restore answer controls on next question');
assert.ok(g5TalkJs.includes('g5-qa-next-btn') && g5TalkJs.includes('scrollIntoView'), '#210: Next CTA must use high-visibility class and scroll into view');
assert.ok(stylesCss.includes('.g5-qa-feedback') && stylesCss.includes('position: sticky;') && stylesCss.includes('.g5-qa-next-btn') && stylesCss.includes('min-height: 44px;'), '#210: sticky feedback bar and >=44px Next CTA CSS must exist');

console.log('PASS: phase-246-order-tts-shunkan-talk-ux (#237, #218, #210, v196+)');
