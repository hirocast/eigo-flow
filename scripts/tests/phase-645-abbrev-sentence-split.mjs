import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const rsfSrc = fs.readFileSync('js/vocab/reading-slash-flow.js', 'utf8');
const ctx = { window: {}, console };
vm.createContext(ctx);
vm.runInContext(rsfSrc, ctx);
const rsf = ctx.window.EigoFlowReadingSlashFlow;
assert.ok(rsf && typeof rsf.splitPassageSentences === 'function', 'splitPassageSentences must be exported');

// 1. Midori Library notice must keep "Open: Tuesday - Sunday, 9:00 a.m. to 6:00 p.m." as 1 unit (6 total, not 7)
const midori = 'Welcome to Midori Library!\nOpen: Tuesday - Sunday, 9:00 a.m. to 6:00 p.m.\nClosed: Mondays\nNotice: We have a new English book corner on the second floor. Students can borrow five books for two weeks. Please do not eat or drink in the library.';
const sents = rsf.splitPassageSentences(midori);
assert.equal(sents.length, 6, `Expected 6 sentences for Midori Library, got ${sents.length}: ${JSON.stringify(sents)}`);
assert.equal(sents[1], 'Open: Tuesday - Sunday, 9:00 a.m. to 6:00 p.m.');
assert.equal(sents[2], 'Closed: Mondays');

// 2. Other abbreviations must not split sentences
const abbrevText = 'Mr. Tanaka met Dr. Smith at St. Mary Hospital at 8:30 a.m. before Room No. 5 opened. They left at 5:00 p.m. happily.';
const abbrevSents = rsf.splitPassageSentences(abbrevText);
assert.equal(abbrevSents.length, 2, `Abbreviations must not split sentences: ${JSON.stringify(abbrevSents)}`);

// 3. slashSplitPassage keeps a.m. / p.m. intact
const slashed = rsf.slashSplitPassage('Open: Tuesday - Sunday, 9:00 a.m. to 6:00 p.m.');
assert.ok(!slashed.includes('a.m.  to'), `slashSplitPassage must not break after a.m.: ${slashed}`);

// 4. Call sites reuse splitPassageSentences with abbreviation-safe fallback
const auxSrc = fs.readFileSync('js/eiken/app-eiken-aux.js', 'utf8');
const recSrc = fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8');
assert.ok(auxSrc.includes('EigoFlowReadingSlashFlow.splitPassageSentences(passageText)'), 'app-eiken-aux.js must use splitPassageSentences');
assert.ok(recSrc.includes('EigoFlowReadingSlashFlow.splitPassageSentences(item.passage)'), 'eiken-answer-recorder.js must use splitPassageSentences');

console.log('PASS phase-645-abbrev-sentence-split');
