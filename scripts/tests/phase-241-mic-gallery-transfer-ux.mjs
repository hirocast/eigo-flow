import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(p, 'utf8');

// 1. Version parity (>= v192)
const swM = read('sw.js').match(/eigo-flow-v(\d+)/);
const appM = read('js/app.js').match(/['"]v(\d+)['"]/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 192, 'version must match and be >= 192');

// 2. #186 マイク失敗時の声なし代替案内＆発音完了パネル固定
const audio = read('js/core/app-audio-speech.js');
assert.ok(audio.includes('showMicFallbackNotice'), 'startMicCapture must render inline mic fallback notice');
assert.ok(audio.includes('声なしOK'), 'mic fallback notice must guide learner to silent/keyboard alternative');
const eikenCore = read('js/eiken/app-eiken-core.js') + '\n' + read('js/eiken/app-eiken-aux.js');
assert.ok(eikenCore.includes('_p241PronMicErr'), 'Pron Lab modal must display mic error inline');
const css = read('css/styles.css');
assert.ok(css.includes('#p175PronFinishPanel') && css.includes('position: sticky'), 'Pron finish panel must stick to viewport bottom');

// 3. #187 ごほうび図鑑: raster.js 注記削除・上部独立表示・次解放ヒント
const html = read('index.html');
assert.ok(!html.includes('raster.js'), 'index.html must not expose raster.js to learners');
assert.ok(html.includes('id="kfStagesSection"') && html.includes('id="kfGallerySection"'), 'stages and gallery sections must be separable');
assert.ok(html.includes('id="kfNextUnlockHint"'), 'gallery must include next-unlock hint');
const kf = read('js/vocab/app-kotoba-flow.js');
assert.ok(kf.includes('kfNextUnlockHint') && (kf.includes('あと1ステージで解放') || kf.includes('次の1枚まで')), 'gallery must show remaining stages to next unlock');
const hubs = read('js/home/entry-hubs.js');
assert.ok(hubs.includes("stSecG.hidden = true") && hubs.includes("galSecS.hidden = true"), 'gallery tab must hide stages and stages tab must hide duplicate gallery');

// 4. #190 データ引き継ぎ: 2段カード・上書き仕様・モーダル内インラインエラー
assert.ok(html.includes('id="transferStepCards"'), 'Settings must render 2-step transfer cards');
assert.ok(html.includes('送る端末') && html.includes('受け取る端末'), 'Transfer cards must distinguish sender and receiver');
assert.ok(html.includes('この端末の学習記録はコードの記録に置き換わります'), 'Overwrite specification must be explicit');
assert.ok(html.includes('id="transferInlineStatus"'), 'Inline transfer error/status container must exist inside modal');
const homeBind = read('js/home/app-home-bind.js');
assert.ok(homeBind.includes('showTransferStatus') && homeBind.includes('引き継ぎコードが空欄です'), 'Blank code import must show inline error inside modal');

console.log('PASS: phase-241-mic-gallery-transfer-ux.mjs');
