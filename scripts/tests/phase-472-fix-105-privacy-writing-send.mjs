import assert from 'node:assert/strict';
import fs from 'node:fs';

const cloudSrc = fs.readFileSync('js/core/cloud-sync.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.ok(swVer >= 416 && swVer === appVer, `version sync >= 416 required (sw=${swVer}, app=${appVer})`);

assert.ok(
  cloudSrc.includes('外部の添削サービス（LanguageTool API）へ英文を送信（英作文で「採点＆精密添削」または「オンライン添削」を押した時。確認モードでも送信されます）'),
  '#105 privacy table must accurately state external send happens on grade button and in readonly mode'
);
assert.ok(
  !cloudSrc.includes('LanguageTool APIへ英文を送信（「オンライン添削」押下時のみ）'),
  '#105 outdated misleading copy must be removed'
);

console.log('PASS phase-472-fix-105-privacy-writing-send (v' + swVer + ')');
