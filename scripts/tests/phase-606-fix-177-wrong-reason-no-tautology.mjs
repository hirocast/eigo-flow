// Phase 606 (#177) behavior regression test:
// 1) Never emit tautological -ing wrong-choice templates ("「X」は -ing 形ですが、この文では「Y」の形を使います。")
// 2) Explain actual usage/grammar for taking/taked/took on passive/irregular questions
// 3) Hide .ek-compare-card when no genuine wrong reason can be determined and .p268-result-heading already exists
// 4) wrong-reason-fix.js and step-promotion.js both detect old tautological -ing templates
// 5) sw.js and js/app.js versions match and >= 544

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadSrc(rel) {
  return fs.readFileSync(new URL('../../' + rel, import.meta.url), 'utf8');
}

// 1. Version sync check
{
  const swMatch = loadSrc('sw.js').match(/eigo-flow-v(\d+)/);
  const appMatch = loadSrc('js/app.js').match(/\bv(5\d\d|[6-9]\d\d)\b/);
  assert.ok(swMatch && appMatch, 'version markers exist');
  const swVer = Number(swMatch[1]);
  const appVer = Number(appMatch[1]);
  assert.equal(swVer, appVer, `sw (${swVer}) === app (${appVer})`);
  assert.ok(swVer >= 544, `version >= 544, got ${swVer}`);
}

// 2. Behavioral VM test on app-diag-clinic.js p13SpecificWrongReason via recordEikenAnswer
{
  let wrappedRec = () => {};
  let currentChosen = '';
  let currentCorrect = '';
  let hasHeading = false;
  let capturedChildren = [];
  const fakeCmp = {
    hidden: false,
    querySelector(sel) {
      if (sel === '.ek-bad') return { textContent: `❌ 選んだ答え：「${currentChosen}」` };
      if (sel === '.ek-good') return { textContent: `⭕ 正解：「${currentCorrect}」` };
      return null;
    },
    replaceChildren(...args) { capturedChildren = args; }
  };
  const sandbox = {
    window: {},
    document: {
      querySelector: (sel) => {
        if (sel === '#ekExplainBox .ek-compare-card') return fakeCmp;
        if (sel === '#ekExplainBox .p268-result-heading') return hasHeading ? { textContent: '❌ おしい！正解は 3番「taken」だよ' } : null;
        return null;
      }
    },
    console
  };
  sandbox.window = sandbox;
  vm.runInNewContext(loadSrc('js/step/app-diag-clinic.js'), sandbox);
  sandbox.EigoFlowDiagClinic.create({
    $: () => null,
    EIKEN_EXAM_DATA: {},
    el: (tag, _attrs, ...kids) => ({ tag, text: kids.map(k => (typeof k === 'string' ? k : (k && k.text) || '')).join('') }),
    wrapFn: (name, mk) => { if (name === 'recordEikenAnswer') wrappedRec = mk(wrappedRec); },
    kmState: () => ({}),
    saveData: () => {},
    renderHome: () => {},
    sfx: { ok: () => {}, ng: () => {}, tap: () => {} },
    soundAllowed: () => false,
    speakNow: () => {},
    toast: () => {}
  });

  const passiveItem = {
    q: 'These photos were ( ) in Hokkaido last winter.',
    exp: 'take - took - taken ! took は過去形なので受動態ではNG。（分野：不規則過去分詞）'
  };

  // Case A: screenshot repro — taking vs taken (passive)
  currentChosen = 'taking'; currentCorrect = 'taken'; hasHeading = true; fakeCmp.hidden = false; capturedChildren = [];
  wrappedRec(passiveItem, false, '');
  const txtA = capturedChildren.map(c => c.text).join(' | ');
  assert.ok(!txtA.includes('の形を使います'), `no tautology for taking: ${txtA}`);
  assert.ok(txtA.includes('進行形') && txtA.includes('受け身'), `explains -ing vs passive: ${txtA}`);
  assert.equal(fakeCmp.hidden, false, 'compare card stays visible when real reason exists');

  // Case B: taked vs taken (non-existent -ed on irregular verb)
  currentChosen = 'taked'; currentCorrect = 'taken'; hasHeading = true; fakeCmp.hidden = false; capturedChildren = [];
  wrappedRec(passiveItem, false, '');
  const txtB = capturedChildren.map(c => c.text).join(' | ');
  assert.ok(txtB.includes('存在しない形') && txtB.includes('不規則動詞'), `explains fake -ed: ${txtB}`);

  // Case C: took vs taken (past tense vs past participle in passive)
  currentChosen = 'took'; currentCorrect = 'taken'; hasHeading = true; fakeCmp.hidden = false; capturedChildren = [];
  wrappedRec(passiveItem, false, '');
  const txtC = capturedChildren.map(c => c.text).join(' | ');
  assert.ok(txtC.includes('過去形') && txtC.includes('受け身'), `explains past vs passive pp: ${txtC}`);

  // Case D: undecidable -ing mismatch -> NO tautology, NO "が間違いの理由", card hidden when heading exists
  currentChosen = 'running'; currentCorrect = 'runner'; hasHeading = true; fakeCmp.hidden = false; capturedChildren = [];
  wrappedRec({ q: 'He is a fast ( ).', exp: '' }, false, '');
  const txtD = capturedChildren.map(c => c.text).join(' | ');
  assert.ok(!txtD.includes('が間違いの理由'), `no fake reason header when undecidable: ${txtD}`);
  assert.ok(!txtD.includes('の形を使います'), `no tautology when undecidable: ${txtD}`);
  assert.equal(fakeCmp.hidden, true, 'hides compare card when no genuine reason and heading exists');

  // Case E: enjoy + gerund
  currentChosen = 'play'; currentCorrect = 'playing'; hasHeading = true; fakeCmp.hidden = false; capturedChildren = [];
  wrappedRec({ q: 'I enjoy ( ) tennis.', exp: 'enjoy の後ろは動名詞。' }, false, '');
  const txtE = capturedChildren.map(c => c.text).join(' | ');
  assert.ok(txtE.includes('enjoy') && txtE.includes('動名詞'), `explains enjoy + gerund: ${txtE}`);
  assert.ok(!txtE.includes('この文の形では'), `no tautology for gerund: ${txtE}`);
}

// 3. Double-layer template guards in wrong-reason-fix.js and step-promotion.js
{
  const s1 = { window: {}, console };
  s1.window = s1; s1.globalThis = s1;
  vm.runInNewContext(loadSrc('js/core/wrong-reason-fix.js'), s1);
  assert.equal(
    s1.EigoFlowWrongReasonFix.isTemplateWrongReasonText('「taking」は -ing 形ですが、この文では「taken」の形を使います。'),
    true,
    'wrong-reason-fix flags old -ing tautology'
  );
  assert.equal(
    s1.EigoFlowWrongReasonFix.isTemplateWrongReasonText('この文の形では「play」ではなく -ing 形の「playing」を使います。'),
    true,
    'wrong-reason-fix flags reverse -ing tautology'
  );

  const s2 = { window: {}, console, document: { createElement: () => ({}), getElementById: () => null } };
  s2.window = s2; s2.globalThis = s2;
  vm.runInNewContext(loadSrc('js/step/step-promotion.js'), s2);
  assert.equal(
    s2.EigoFlowHomeUx.isMeaninglessWrongReasonText('「taking」は -ing 形ですが、この文では「taken」の形を使います。'),
    true,
    'step-promotion flags old -ing tautology'
  );
}

console.log('PASS: phase-606-fix-177-wrong-reason-no-tautology');
