import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const fluencySrc = fs.readFileSync('js/fluency/app-fluency-rally.js', 'utf8');
const htmlSrc = fs.readFileSync('index.html', 'utf8');
const pinnacleSrc = fs.readFileSync('js/fluency/app-pinnacle-drill.js', 'utf8');
const vocabBanksSrc = fs.readFileSync('js/data/vocab-banks.js', 'utf8');
const stylesCss = fs.readFileSync('css/styles.css', 'utf8');
const eikenStudySrc = (fs.readFileSync('js/eiken/app-eiken-study.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8'));

// --- #674: Growth dashboard listening metrics (ekWeak + fsrs + mistakeLog + ekPassed) & report collapse ---
assert.ok(fluencySrc.includes('ekLisWeak') && fluencySrc.includes('ekLisFsrs'),
  '#674: Growth dashboard must count ekWeak and fsrs listening records');
assert.ok(fluencySrc.includes('Math.max(ekLisPassed, ekLisLogs, ekLisWeak, ekLisFsrs)'),
  '#674: ekLisTotal must aggregate all 4 listening sources');
assert.ok(htmlSrc.includes('id="p674ManageDetails"') && htmlSrc.includes('id="p9ReportBar"'),
  '#674: Management/report buttons in Growth Hub must be collapsed inside #p674ManageDetails');

// --- #675: Zero broken mechanical templates across all 1,245 vocab entries + accurate POS ---
{
  const sandbox = {
    window: {},
    Set, Object, Array, String, Number, Math, RegExp, Date, console,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(vocabBanksSrc, sandbox);
  vm.runInContext(pinnacleSrc, sandbox);
  const banks = sandbox.EIGO_FLOW_VOCAB_BANKS || {};
  const appMock = {
    wrapFn: () => {},
    EIKEN_EXAM_DATA: {},
    EIKEN3_FULL_VOCAB: banks.EIKEN3_FULL_VOCAB || [],
    el: () => ({}),
    $: () => null,
    sfx: { tap: () => {} },
    kmState: () => ({}),
    saveData: () => {},
    renderFluencyDojo: () => {},
  };
  sandbox.EigoFlowPinnacleDrill.create(appMock);
  const api = sandbox.EigoFlowVocabExample;

  // Verify reported POS & examples
  assert.equal(api.detectPos('open', '開ける'), 'verb', '#675: open (開ける) must be verb');
  assert.equal(api.detectPos('want', '欲しい・〜したい'), 'verb', '#675: want must be verb');
  assert.equal(api.detectPos('test', 'テスト'), 'noun', '#675: test (テスト) must be noun');
  assert.equal(api.detectPos('study', '勉強する'), 'verb', '#675: study (勉強する) must be verb');
  assert.equal(api.detectPos('present', 'プレゼント'), 'noun', '#675: present (プレゼント) must be noun');
  assert.equal(api.detectPos('watch', '見る・観る'), 'verb', '#675: watch (見る) must be verb');
  assert.equal(api.detectPos('watch', '腕時計'), 'noun', '#675: watch (腕時計) must be noun');

  const forbiddenTemplates = [
    /We .+ every day\./,
    /The .+ helped us a lot\./,
    /We learned the word .+ (today|in English class)\./,
    /We visited (the )?.+ last (week|weekend)\./,
    /She looked very .+ yesterday\./,
  ];

  let checked = 0;
  const bad = [];
  for (const gKey of ['EIKEN5_FULL_VOCAB', 'EIKEN4_FULL_VOCAB', 'EIKEN3_FULL_VOCAB']) {
    for (const cat of (banks[gKey] || [])) {
      for (const it of (cat.items || [])) {
        const en = Array.isArray(it) ? it[0] : it.en;
        const ja = Array.isArray(it) ? it[1] : it.ja;
        if (!en) continue;
        const res = api.getExample(en, ja);
        for (const rx of forbiddenTemplates) {
          if (rx.test(res.en)) {
            bad.push(`${en} (${ja}) => ${res.en}`);
            break;
          }
        }
        checked++;
      }
    }
  }
  assert.ok(checked >= 1200, `#675: Expected >=1200 vocab items checked, got ${checked}`);
  assert.equal(bad.length, 0, `#675: Found forbidden template examples:\n${bad.slice(0, 10).join('\n')}`);

  // Check specific reported words have natural examples
  for (const [w, ja, mustInclude] of [
    ['family', '家族', 'with my family'],
    ['father', '父', 'My father'],
    ['judo', '柔道', 'practices judo'],
    ['trip', '旅行', 'school trip'],
    ['sorry', 'ごめんなさい', 'I am sorry'],
    ['open', '開ける', 'open the window'],
    ['want', '欲しい', 'I want to'],
  ]) {
    const res = api.getExample(w, ja);
    assert.ok(res.en.includes(mustInclude), `#675: ${w} expected "${mustInclude}" in "${res.en}"`);
  }
}

// --- #676: Listening sticky next bar & Grade 3 reading detailed explanation body ---
assert.match(stylesCss, /#ekStageWrap\[data-part="listening"\]:has\(#ekExplainBox:not\(\[hidden\]\)\)\s*>\s*#ekNextStickyBar\s*\{[^}]*position:\s*sticky;[^}]*bottom:\s*0;/s,
  '#676: Listening #ekNextStickyBar must stay sticky at bottom: 0 after grading');
assert.ok(eikenStudySrc.includes("dataset.part = (item && item._part)"),
  '#676: app-eiken-study.js must tag #ekStageWrap with data-part');
assert.ok(eikenStudySrc.includes('p676-reading-detail') && eikenStudySrc.includes('他の選択肢が違う理由'),
  '#676: Reading explanation must include distractor reasons (.p676-reading-detail)');

console.log('PASS phase-388-growth-vocab-listening-explain (#674, #675, #676 verified)');
