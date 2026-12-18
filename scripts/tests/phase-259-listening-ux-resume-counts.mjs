import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const coreJs = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-core.js'), 'utf8');
const runJs = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-run.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'js/eiken/app-eiken-finish.js'), 'utf8');
const runBytes = fs.statSync(path.join(root, 'js/eiken/app-eiken-run.js')).size;

assert.ok(runBytes < 81920, `app-eiken-run.js must stay < 80KB (got ${runBytes})`);
assert.ok(coreJs.includes('練習${menuLis.length}問（約${estMin}分）'), 'listening menu must show playable count and estimated minutes');
assert.ok(coreJs.includes('seenQIds') && coreJs.includes('if (seenQIds.has(x.id)) return false'), 'startEikenPart must deduplicate queue by question ID');
assert.ok(coreJs.includes('eigo_flow_ek_part_resume_v1') && coreJs.includes('p259SavePartResume'), 'part resume snapshot must be persisted and restored');
assert.ok(coreJs.includes('preferRevengePrimary = (score < 60'), 'result actions must prioritize revenge CTA when score < 60');

assert.ok(runJs.includes('btnToggleScript.hidden = !!(!isSilent && !app.EK.answered'), 'duplicate script toggle must stay hidden before answering');
assert.ok(runJs.includes('p259-listening-intro'), 'listening intro banner must appear at idx === 0');
assert.ok(runJs.includes("const displayPart = (/第3部/.test(it.part || '') && /^A:/m.test(scriptText)) ? '第2部：会話'"), 'A:/B: dialogue labeled 第3部 must display as 第2部：会話');
assert.ok(runJs.includes('🆘 聞き取れないとき'), 'help button must use unified label 🆘 聞き取れないとき');
assert.ok(runJs.includes('app.EK.idkCount') && runJs.includes('うち「分からない」') && runJs.includes('問おつかれさま！'), 'result message must include idkCount and long-session encouragement');
assert.ok(runJs.includes('window._p259.savePartResume()') && runJs.includes('window._p259.clearPartResume()'), 'back button saves and finish clears resume snapshot');
