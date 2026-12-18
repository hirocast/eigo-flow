import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const speechSrc = fs.readFileSync(path.join(root, 'js/core/app-audio-speech.js'), 'utf8');
const eikenRunSrc = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-run.js'), 'utf8');
const swJs = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appJs = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

const swVer = (swJs.match(/eigo-flow-(v\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION\s*=\s*'(v\d+)'/) || [])[1];
assert.equal(swVer, appVer, 'sw.js and js/app.js version mismatch');
assert.ok(Number(swVer.slice(1)) >= 234, 'Expected version >= v234');
assert.ok(fs.statSync(path.join(root, 'js/eiken/app-eiken-run.js')).size < 81920, 'app-eiken-run.js must stay < 80 KB');

assert.ok(eikenRunSrc.includes('formatChipForTts(obj.t, it.ans)'), 'Order chip click must route through formatChipForTts');
assert.ok(eikenRunSrc.includes('}, obj.t));') || eikenRunSrc.includes('formatOrderChipText?.(obj.t)') || eikenRunSrc.includes('formatOrderChipText(obj.t)'), 'Chip display text routes cleanly');

const sb = { window: {}, console };
vm.createContext(sb);
vm.runInContext(speechSrc, sb);
const fmt = sb.window.EigoFlowAudioSpeech.formatChipForTts;
assert.equal(typeof fmt, 'function');

assert.equal(fmt('I', 'I used to play soccer here.'), 'eye');
assert.equal(fmt('I,', 'Yes, I do.'), 'eye');
assert.equal(fmt('A', 'A boy is running.'), 'uh');

assert.equal(fmt('lives?', 'Do you know where he lives?'), 'livz');
assert.equal(fmt('lives.', 'Doctors save many lives.'), 'lives');
assert.equal(fmt('read', 'I have read this book twice.'), 'red');
assert.equal(fmt('read', 'I want to read this book.'), 'reed');
assert.equal(fmt('wind', 'The wind is very strong today.'), 'wind');
assert.equal(fmt('wind', 'Please wind up the clock.'), 'wynd');
assert.equal(fmt('close', 'She lives close to the station.'), 'cloce');
assert.equal(fmt('close', 'Please close the door.'), 'cloze');
assert.equal(fmt('lead', 'This road will lead to the park.'), 'leed');
assert.equal(fmt('lead', 'The pipe is made of lead.'), 'led');
assert.equal(fmt('tear', 'Do not tear the paper.'), 'tare');
assert.equal(fmt('tear', 'A tear fell from her eye.'), 'teer');
assert.equal(fmt('bow', 'He tied a red bow on the box.'), 'boh');
assert.equal(fmt('bow', 'People bow to each other in Japan.'), 'bough');
assert.equal(fmt('present', 'This is a birthday present for you.'), 'prezent');
assert.equal(fmt('present', 'She will present her idea tomorrow.'), 'prizent');
assert.equal(fmt('record', 'He broke the world record.'), 'rekord');
assert.equal(fmt('record', 'I will record the song today.'), 'rikord');
assert.equal(fmt('where he lives?', 'Do you know where he lives?'), 'where he livz');

console.log('PASS: phase-288-order-chip-tts-issue359-361');
