/* ============================================================================
 * Eigo Flow — Local PC Mobile E2E Verification Suite (iPhone 390x844)
 * Requires Playwright (playwright / playwright-core). Kept completely separate
 * from scripts/check.mjs so check.mjs stays zero-dependency for 512MB RAM NAS.
 * Usage: node scripts/e2e.mjs
 * ============================================================================ */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const ROOT = resolve(process.cwd());
const VIEWPORT = { width: 390, height: 844 };

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

async function loadPlaywright() {
  const candidates = [];
  if (process.env.PLAYWRIGHT_MODULE) candidates.push(process.env.PLAYWRIGHT_MODULE);
  candidates.push('playwright', 'playwright-core');

  for (const mod of candidates) {
    try {
      return await import(mod);
    } catch (_) {}
  }

  // Fallback 1: global npm modules
  try {
    const globalRoot = execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim();
    for (const pkg of ['playwright', 'playwright-core']) {
      const idx = join(globalRoot, pkg, 'index.mjs');
      const cjs = join(globalRoot, pkg, 'index.js');
      if (existsSync(idx)) return await import(pathToFileURL(idx).href);
      if (existsSync(cjs)) return await import(pathToFileURL(cjs).href);
    }
  } catch (_) {}

  // Fallback 2: Python playwright bundled Node driver (common in Linux/devbox setups)
  try {
    const pyDriver = execFileSync('python3', [
      '-c',
      'import playwright, os; print(os.path.join(os.path.dirname(playwright.__file__), "driver", "package", "index.mjs"))'
    ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (pyDriver && existsSync(pyDriver)) {
      return await import(pathToFileURL(pyDriver).href);
    }
  } catch (_) {}

  throw new Error(
    'Playwright not found. Install locally with: npm i -D playwright && npx playwright install chromium'
  );
}

async function launchBrowser(pw) {
  try {
    return await pw.chromium.launch({ headless: true });
  } catch (firstErr) {
    const chromeCandidates = [
      process.env.CHROME_PATH,
      '/usr/bin/google-chrome',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    ].filter(Boolean);
    for (const exe of chromeCandidates) {
      if (existsSync(exe)) {
        return await pw.chromium.launch({ executablePath: exe, headless: true });
      }
    }
    throw firstErr;
  }
}

function startStaticServer() {
  return new Promise((resolveServer, rejectServer) => {
    const server = createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const fullPath = resolve(ROOT, rel);
      if (!fullPath.startsWith(ROOT) || !existsSync(fullPath) || !statSync(fullPath).isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not found');
        return;
      }
      const ext = extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      res.end(readFileSync(fullPath));
    });
    server.on('error', rejectServer);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolveServer({ server, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function typeViaMobileKb(page, text, useShift = true) {
  for (const ch of text) {
    if (ch >= 'A' && ch <= 'Z') {
      if (useShift) {
        await page.locator('#btnKmFlowShift').click();
      }
      await page.locator(`#kmFlowKb .km-flow-key[data-fk="${ch.toLowerCase()}"]`).click();
    } else if (ch >= 'a' && ch <= 'z') {
      await page.locator(`#kmFlowKb .km-flow-key[data-fk="${ch}"]`).click();
    } else if (ch === ' ' || ch === "'" || ch === '.' || ch === '?' || ch === ',' || ch === '!' || ch === '-') {
      await page.locator(`#kmFlowKb .km-flow-key[data-fk="${ch}"]`).click();
    } else {
      // Fallback for digits or rare symbols not on the minimal mobile QWERTY
      await page.evaluate((c) => {
        const inp = document.getElementById('kmAnswerInput');
        if (inp) {
          inp.value += c;
          inp.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }, ch);
    }
  }
}

async function assertNoNullLiterals(page, label) {
  const hits = await page.evaluate(() => {
    const out = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent) continue;
      const tag = parent.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE') continue;
      if (parent.closest('[hidden]')) continue;
      const st = window.getComputedStyle(parent);
      if (st.display === 'none' || st.visibility === 'hidden') continue;
      const txt = node.nodeValue || '';
      if (/\b(null|undefined)\b/.test(txt)) {
        out.push(`${tag}.${parent.className || ''}: ${txt.trim().slice(0, 80)}`);
      }
    }
    return out;
  });
  assert(hits.length === 0, `Literal null/undefined exposed in [${label}]:\n${hits.join('\n')}`);
}

async function createE2EPage(browser, url, opts) {
  const context = await browser.newContext(opts);
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  await page.route(/^https:\/\/www\.gstatic\.com\//, (route) => {
    route.fulfill({ status: 200, contentType: "application/javascript", body: "/* offline E2E stub */" });
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => {
    pageErrors.push(String(err && err.stack ? err.stack : err));
  });
  return { context, page, consoleErrors, pageErrors };
}

async function run() {
  const t0 = Date.now();
  const pw = await loadPlaywright();
  const { server, url } = await startStaticServer();
  const browser = await launchBrowser(pw);

  try {
    const mobileOpts = { viewport: VIEWPORT, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };

    const SMOKE_MODE = process.env.E2E_MODE === 'smoke';
    const workerA = async () => {
      const { context, page, consoleErrors, pageErrors } = await createE2EPage(browser, url, mobileOpts);
      try {
    // 1. Load Home at iPhone 390x844 & check K19 grade-ahead badge + zero null/undefined
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForSelector('#viewHome:not([hidden])');
    await page.waitForSelector('#p50SprintCard');
    await page.waitForSelector('#p50SprintCard .k19-ahead-badge');

    const homeLayout = await page.evaluate(() => {
      const k19 = document.querySelector('#p50SprintCard .k19-ahead-badge');
      const k19Rect = k19 ? k19.getBoundingClientRect() : null;
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        k19Text: k19 ? k19.innerText.trim() : '',
        k19Right: k19Rect ? k19Rect.right : 0,
        k19ScrollW: k19 ? k19.scrollWidth : 0,
        k19ClientW: k19 ? k19.clientWidth : 0
      };
    });
    assert(
      homeLayout.scrollWidth <= homeLayout.innerWidth + 1,
      `Home screen horizontal overflow: scrollWidth=${homeLayout.scrollWidth} > innerWidth=${homeLayout.innerWidth}`
    );
    assert(
      homeLayout.k19Text.includes('学年先相当') || homeLayout.k19Text.includes('到達ステージ'),
      `K19 grade-ahead badge text missing: "${homeLayout.k19Text}"`
    );
    assert(
      homeLayout.k19Right <= homeLayout.innerWidth + 1 && homeLayout.k19ScrollW <= homeLayout.k19ClientW + 2,
      `K19 badge overflowed mobile viewport: right=${homeLayout.k19Right}, scrollW=${homeLayout.k19ScrollW}, clientW=${homeLayout.k19ClientW}`
    );
    await assertNoNullLiterals(page, 'Mobile Home');
    console.log(`PASS [1/12]: Home & K19「◯学年先相当」badge fit 390x844 cleanly (scrollWidth=${homeLayout.scrollWidth})`);

    // 2. Verify Focus Home Sprint Card & Silent Mode Toggle + Drawer
    const heroText = await page.locator('#p50SprintCard').innerText();
    assert(heroText.includes('試験日逆算の目安') || heroText.includes('今日のプリント'), 'Missing today quota (reverse-calc or print stack) in #p50SprintCard');
    assert(!heroText.includes('今日のプリント束'), 'Legacy 今日のプリント束 exposed on Focus Home');

    const silentBtn = page.locator('#hdrSilentBtn');
    const silentBefore = (await silentBtn.innerText()).trim();
    assert(silentBefore.includes('いま：声あり'), `Expected initial state to clearly show voice ON, got "${silentBefore}"`);
    await silentBtn.click();
    await page.waitForTimeout(100);
    const silentAfterOn = (await silentBtn.innerText()).trim();
    const sprintSilentText = await page.locator('#p50SprintCard .p85-hero-card').innerText();
    assert(silentAfterOn.includes('いま：声なし'), `Expected silent button to show active state, got "${silentAfterOn}"`);
    assert(sprintSilentText.includes('声なし・無音OK'), 'Sprint card did not reflect silent mode ON');

    // Toggle back to voice ON via header button (Phase 138 declutter hides duplicate .p70-mode-seg)
    await silentBtn.click();
    await page.waitForTimeout(100);
    const silentAfterOff = (await silentBtn.innerText()).trim();
    assert(silentAfterOff.includes('いま：声あり'), `Silent mode did not toggle back to voice ON: "${silentAfterOff}"`);
    const p446HomeCheck = await page.evaluate(() => {
      const cta = document.querySelector('#p50SprintCard .p85-main-cta');
      const r = cta ? cta.getBoundingClientRect() : null;
      const viewHome = document.getElementById('viewHome');
      const visText = viewHome ? String(viewHome.innerText || '') : '';
      const clearHits = ['今日の目標クリア', '今日の目安クリア', '今日の分クリア'].filter((k) => visText.includes(k));
      return {
        hasCta: !!cta,
        left: r ? r.left : -1,
        right: r ? r.right : 9999,
        height: r ? r.height : 0,
        innerWidth: window.innerWidth,
        clearHits
      };
    });
    assert(p446HomeCheck.hasCta, 'Missing primary CTA (.p85-main-cta) on Home');
    assert(
      p446HomeCheck.left >= -1 && p446HomeCheck.right <= p446HomeCheck.innerWidth + 1 && p446HomeCheck.height >= 44,
      `Primary CTA bounds failed on mobile: ${JSON.stringify(p446HomeCheck)}`
    );
    assert(
      p446HomeCheck.clearHits.length <= 1,
      `Duplicate clear wording visible on Home: ${JSON.stringify(p446HomeCheck.clearHits)}`
    );
    console.log('PASS [2/12]: Focus Home & Voice/Silent (🔊 いま：声あり ⇄ 🤫 いま：声なし) toggle + CTA bounds/dedupe verified');
    if (SMOKE_MODE) return { consoleErrors, pageErrors };

    // 3. Open Drawer, verify ?dev=1 gating & zero learner jargon on Home, then launch Grade 4 Fast Scan
    await page.locator('#p50SprintCard .p85-more-toggle').click();
    await page.waitForSelector('#p50SprintCard .p85-drawer:not([hidden])');
    const stage1Check = await page.evaluate(() => {
      const ghBtn = document.getElementById('btnP85GhSync');
      const classicBtn = document.getElementById('btnP85ClassicMenu');
      const classicOldGone = !document.getElementById('btnSwitchToClassic');
      const legacyGen2Gone = ['#simpleHeroCard', '#ultraSubLinks', '#simpleMoreDrawer', '.simple-tile-grid', '.simple-quickbar', '#btnHdrHistory']
        .every((sel) => !document.querySelector(sel));
      const homeEl = document.getElementById('viewHome');
      const visibleHomeText = homeEl ? (homeEl.innerText || '') : '';
      const jargonRe = /忘却曲線|FSRS|コアイメージ|プリント束|A4\s*Anki|リーチ救済|難敵（Leech）/;
      const m = visibleHomeText.match(jargonRe);
      return {
        ghHidden: !!(ghBtn && ghBtn.hidden),
        classicHidden: !!(classicBtn && classicBtn.hidden),
        classicOldGone,
        legacyGen2Gone,
        jargonHit: m ? m[0] : ''
      };
    });
    assert(stage1Check.ghHidden && stage1Check.classicHidden && stage1Check.classicOldGone && stage1Check.legacyGen2Gone,
      `Dev-only buttons leaked or Gen 2 UI present: ${JSON.stringify(stage1Check)}`);
    assert(!stage1Check.jargonHit, `Learner-facing home leaked internal jargon: ${stage1Check.jargonHit}`);
    const otherGradeFold3 = page.locator('#p522OtherGradeDetails');
    if (await otherGradeFold3.count()) {
      const isOpen3 = await otherGradeFold3.first().evaluate((el) => el.open);
      if (!isOpen3) await otherGradeFold3.first().locator('> summary').click();
    }
    await page.locator('#p50SprintCard .p85-drawer button', { hasText: '4級 抜け漏れ確認' }).click();
    await page.waitForSelector('#viewKumon:not([hidden])');
    await page.waitForSelector('#kmTestWrap:not([hidden])');
    await page.waitForSelector('#kmAnswerWrap:not([hidden])');
    await page.waitForSelector('#kmFlowKb');

    const kbLayout = await page.evaluate(() => {
      const kb = document.getElementById('kmFlowKb');
      const rect = kb.getBoundingClientRect();
      const keys = Array.from(kb.querySelectorAll('.km-flow-key')).filter((k) => k.offsetParent !== null);
      let maxKeyRight = 0;
      let minKeyLeft = Infinity;
      for (const k of keys) {
        const r = k.getBoundingClientRect();
        if (r.right > maxKeyRight) maxKeyRight = r.right;
        if (r.left < minKeyLeft) minKeyLeft = r.left;
      }
      const enterBtn = document.getElementById('btnKmFlowEnter');
      const enterRect = enterBtn ? enterBtn.getBoundingClientRect() : null;
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight,
        kbLeft: rect.left,
        kbRight: rect.right,
        kbWidth: rect.width,
        enterBottom: enterRect ? enterRect.bottom : 0,
        minKeyLeft,
        maxKeyRight,
        visibleKeys: keys.length,
        isXlDefault: document.body.classList.contains('kb-xl-mode')
      };
    });
    assert(kbLayout.visibleKeys >= 26, `Expected >=26 visible mobile keys, got ${kbLayout.visibleKeys}`);
    assert(kbLayout.isXlDefault, 'Expected XL key mode (kb-xl-mode) to be default ON');
    assert(
      kbLayout.enterBottom > 0 && kbLayout.enterBottom <= kbLayout.innerHeight,
      `#btnKmFlowEnter pushed below viewport! enterBottom=${kbLayout.enterBottom.toFixed(1)} > innerHeight=${kbLayout.innerHeight}`
    );
    assert(
      kbLayout.scrollWidth <= kbLayout.innerWidth + 1,
      `Input screen horizontal overflow: scrollWidth=${kbLayout.scrollWidth} > innerWidth=${kbLayout.innerWidth}`
    );
    assert(
      kbLayout.kbLeft >= -1 && kbLayout.kbRight <= kbLayout.innerWidth + 1,
      `Keyboard exceeds viewport width: left=${kbLayout.kbLeft}, right=${kbLayout.kbRight}, vw=${kbLayout.innerWidth}`
    );
    assert(
      kbLayout.minKeyLeft >= -1 && kbLayout.maxKeyRight <= kbLayout.innerWidth + 1,
      `Keyboard key exceeds viewport width: minLeft=${kbLayout.minKeyLeft}, maxRight=${kbLayout.maxKeyRight}`
    );
    console.log(
      `PASS [3/12]: Grade 4 Fast Scan opened; mobile keyboard fits 390px cleanly (scrollWidth=${kbLayout.scrollWidth}, kbRight=${kbLayout.kbRight.toFixed(1)}, keys=${kbLayout.visibleKeys})`
    );

    // 4. Verify ⇧ Shift key produces uppercase and NEVER types literal "SHIFT"
    const shiftBtn = page.locator('#btnKmFlowShift');
    const ansInput = page.locator('#kmAnswerInput');
    await shiftBtn.click();
    assert((await shiftBtn.getAttribute('aria-pressed')) === 'true', 'Shift button did not activate');
    assert((await ansInput.inputValue()) === '', `Shift click unexpectedly typed into input: "${await ansInput.inputValue()}"`);
    const keyACap = (await page.locator('#kmFlowKb .km-flow-key[data-fk="a"]').innerText()).trim();
    assert(keyACap === 'A', `Expected uppercase keycap "A" while Shift active, got "${keyACap}"`);

    await page.locator('#kmFlowKb .km-flow-key[data-fk="i"]').click();
    const afterShiftI = await ansInput.inputValue();
    assert(afterShiftI === 'I', `Expected "I" after Shift+i, got "${afterShiftI}"`);
    assert(!afterShiftI.includes('SHIFT'), `Literal "SHIFT" leaked into input: "${afterShiftI}"`);
    assert((await shiftBtn.getAttribute('aria-pressed')) === 'false', 'Shift did not auto-release after 1 letter');

    await page.locator('#kmFlowKb .km-flow-key[data-fk="a"]').click();
    assert((await ansInput.inputValue()) === 'Ia', `Expected "Ia" after lowercase a, got "${await ansInput.inputValue()}"`);

    await page.locator('#kmFlowKb .km-flow-key[data-fk="BACKSPACE"]').click();
    await page.locator('#kmFlowKb .km-flow-key[data-fk="BACKSPACE"]').click();
    assert((await ansInput.inputValue()) === '', 'Backspace did not clear test input');
    console.log('PASS [4/12]: ⇧ Shift key enters uppercase, auto-releases, and never types "SHIFT"');

    const lookupCurrentTarget = async () => {
      return await page.evaluate(() => {
        const ja = (document.getElementById('kmJa')?.textContent || '').trim();
        const units = window.EIGO_FLOW_STUDY_UNITS || [];
        for (const u of units) {
          for (const st of ['grammar', 'idioms', 'words']) {
            for (const item of (u[st] || [])) {
              if (Array.isArray(item) && item[2] && String(item[2]).trim() === ja) return String(item[1]);
              if (item && item.ja && String(item.ja).trim() === ja) return String(item.en);
            }
          }
        }
        return '';
      });
    };

    // 5. Strict uppercase grading test (reject all-lowercase)
    const target1 = await lookupCurrentTarget();
    assert(target1 && /[A-Z]/.test(target1), `Expected current Grade 4 prompt to require uppercase, got "${target1}"`);
    await typeViaMobileKb(page, target1.toLowerCase(), false);
    assert((await ansInput.inputValue()) === target1.toLowerCase(), 'Lowercase input mismatch before submit');
    await page.locator('#btnKmFlowEnter').click();

    const wrongState = await page.evaluate(() => {
      const inp = document.getElementById('kmAnswerInput');
      const diff = document.getElementById('kmAnswerDiff');
      return {
        isNg: inp.classList.contains('ng'),
        isOk: inp.classList.contains('ok'),
        diffVisible: diff && !diff.hidden,
        diffText: diff ? diff.textContent : '',
        missCnt: document.getElementById('kmMissCnt')?.textContent?.trim()
      };
    });
    assert(wrongState.isNg && !wrongState.isOk, `Lowercase answer "${target1.toLowerCase()}" was NOT rejected as NG`);
    assert(wrongState.diffVisible && wrongState.diffText.includes('大文字ミス'), `Expected uppercase warning in diff, got "${wrongState.diffText}"`);
    assert(wrongState.missCnt === '1', `Expected miss count 1, got "${wrongState.missCnt}"`);
    console.log(`PASS [5/12]: Strict uppercase rejection verified ("${target1.toLowerCase()}" -> NG 大文字ミス)`);

    // 6. Advance and type exact uppercase -> MUST PASS + XL/OS KB toggle
    await page.locator('#btnKmFlowEnter').click();
    await page.waitForTimeout(100);
    const target2 = await lookupCurrentTarget();
    assert(target2 && /[A-Z]/.test(target2), `Expected next Grade 4 prompt to require uppercase, got "${target2}"`);
    await typeViaMobileKb(page, target2, true);
    assert((await ansInput.inputValue()) === target2, `Expected typed value "${target2}"`);
    await page.locator('#btnKmFlowEnter').click();

    const rightState = await page.evaluate(() => ({
      isOk: document.getElementById('kmAnswerInput').classList.contains('ok'),
      isNg: document.getElementById('kmAnswerInput').classList.contains('ng'),
      cleanCnt: document.getElementById('kmCleanCnt')?.textContent?.trim()
    }));
    assert(rightState.isOk && !rightState.isNg, `Correct uppercase answer "${target2}" was NOT accepted as OK`);
    assert(rightState.cleanCnt === '1', `Expected clean count 1, got "${rightState.cleanCnt}"`);

    await page.locator('#btnKmKbXl').click();
    assert(await page.evaluate(() => !document.body.classList.contains('kb-xl-mode')), 'XL key toggle OFF failed');
    await page.locator('#btnKmKbXl').click();
    assert(await page.evaluate(() => document.body.classList.contains('kb-xl-mode')), 'XL key toggle ON failed');
    await page.locator('#btnKmKbOs').click();
    assert(await page.evaluate(() => document.body.classList.contains('kb-os-mode')), 'OS KB toggle ON failed');
    await page.locator('#btnKmKbOs').click();
    assert(await page.evaluate(() => !document.body.classList.contains('kb-os-mode')), 'OS KB toggle OFF failed');
    console.log(`PASS [6/12]: Correct uppercase input via ⇧ Shift accepted & XL/OS toggles verified`);

    // 7. K8: Verify E-Pencil 1-sentence tap & highlight across unit list in viewKumon (voice + silent)
    await page.locator('#btnKmBackMap').click();
    await page.waitForSelector('#kmMapWrap:not([hidden])');
    const firstUnitDetails = page.locator('#kmUnitList .k8-epencil-details').first();
    await firstUnitDetails.locator('summary').click();
    const k8VoiceSent = firstUnitDetails.locator('.k8-ep-sent-btn').first();
    assert((await k8VoiceSent.innerText()).includes('🔊'), 'K8 voice mode sentence should show 🔊');
    await k8VoiceSent.click();
    assert(await k8VoiceSent.evaluate(el => el.classList.contains('active')), 'K8 sentence did not highlight on tap');
    assert((await page.locator('#kmUnitList .k8-epencil-details').count()) === 8, 'Expected 8 unit E-Pencil drawers on Grade tab');
    // Toggle silent mode while on map and confirm 📖 highlight-only behavior
    await silentBtn.click();
    await page.waitForTimeout(80);
    const firstUnitSilent = page.locator('#kmUnitList .k8-epencil-details').first();
    await firstUnitSilent.locator('summary').click();
    const k8SilentSent = firstUnitSilent.locator('.k8-ep-sent-btn').first();
    assert((await k8SilentSent.innerText()).includes('📖'), 'K8 silent mode sentence should show 📖');
    await k8SilentSent.click();
    assert(await k8SilentSent.evaluate(el => el.classList.contains('active')), 'K8 silent sentence did not highlight on tap');
    await silentBtn.click();
    await page.waitForTimeout(80);
    await assertNoNullLiterals(page, 'Kumon Map K8');
    await page.locator('#btnKmHome').click();
    await page.waitForSelector('#viewHome:not([hidden])');
    console.log('PASS [7/12]: K8 unit E-Pencil 1-sentence tap & highlight (voice 🔊 + silent 📖) verified');

        return { consoleErrors, pageErrors };
      } finally {
        await context.close();
      }
    };

    const workerB = async () => {
      const { context, page, consoleErrors, pageErrors } = await createE2EPage(browser, url, mobileOpts);
      try {
        await page.goto(url, { waitUntil: "networkidle" });
        await page.waitForSelector("#viewHome:not([hidden])");
        await page.waitForSelector("#p50SprintCard");
        const silentBtn = page.locator("#hdrSilentBtn");
    // 8. K15: Pattern Drill Modal (27 sets / 9 chips per grade, wrapping without text cutoff, 🔊 音声ヒント)
    for (const g of ['5', '4', '3']) {
      await page.evaluate((grade) => window.p117OpenPatternDrill(grade), g);
      await page.waitForSelector('#p117PatternModal');
      const hintBtn = page.locator('#p117PatternModal .k15-hint-toggle');
      if (await hintBtn.count()) await hintBtn.first().click();
      const patInfo = await page.evaluate(() => {
        const modal = document.getElementById('p117PatternModal');
        const card = modal.firstElementChild;
        const chips = Array.from(modal.querySelectorAll('.k15-set-chips button'));
        const hearBtn = Array.from(modal.querySelectorAll('button')).find(b => b.textContent.includes('音声ヒント'));
        const cardRect = card.getBoundingClientRect();
        const unclosedParen = chips.some(c => (c.textContent.match(/（/g) || []).length !== (c.textContent.match(/）/g) || []).length);
        return {
          chipCount: chips.length,
          unclosedParen,
          hasHearBtn: !!hearBtn,
          cardOverflow: card.scrollWidth > card.clientWidth + 1,
          outsideViewport: cardRect.right > window.innerWidth + 1 || cardRect.left < -1,
          docOverflow: document.documentElement.scrollWidth > window.innerWidth + 1
        };
      });
      assert(patInfo.chipCount === 9, `K15 Grade ${g} expected 9 set chips, got ${patInfo.chipCount}`);
      assert(!patInfo.unclosedParen, `K15 Grade ${g} has cut-off parenthesis in chip label`);
      assert(patInfo.hasHearBtn, `K15 Grade ${g} missing 🔊 音声ヒント button`);
      assert(!patInfo.cardOverflow && !patInfo.outsideViewport && !patInfo.docOverflow, `K15 Grade ${g} mobile overflow: ${JSON.stringify(patInfo)}`);
      await assertNoNullLiterals(page, `K15 Grade ${g}`);
      await page.locator('#p117PatternModal button[aria-label="閉じる"]').click();
    }
    console.log('PASS [8/12]: K15 Pattern Drill Modal (27 sets / 9 chips per grade, clean wrapping & 🔊 音声ヒント) verified at 390px');

    // 9. K10 / K11 / K13: Story Multi-Reading Modal (gauge, slash reading, top-bar overlap, K13 voice master vs silent non-blocking)
    const drawerHidden9 = await page.locator('#p50SprintCard .p85-more-drawer').evaluate((el) => el.hidden).catch(() => false);
    if (drawerHidden9) await page.locator('#p50SprintCard .p85-more-toggle').click();
    const p138Details = page.locator('#p50SprintCard details.p138-home-details');
    if (await p138Details.count()) {
      const isOpen = await p138Details.first().evaluate((el) => el.open);
      if (!isOpen) await p138Details.first().locator('> summary').click();
    }
    await page.locator('#p50SprintCard button', { hasText: 'ストーリー多読' }).click();
    await page.waitForSelector('#p100StoryModal');
    const gaugeInfo = await page.evaluate(() => {
      const m = document.getElementById('p100StoryModal');
      const c = m.querySelector('.p35-modal-card');
      const g = m.querySelector('.k10-gauge-box');
      return {
        gaugeText: g ? g.innerText : '',
        overflow: c.scrollWidth > c.clientWidth + 1,
        docOverflow: document.documentElement.scrollWidth > window.innerWidth + 1
      };
    });
    assert(gaugeInfo.gaugeText.includes('累計多読') && gaugeInfo.gaugeText.includes('語'), `K10 gauge text invalid: ${gaugeInfo.gaugeText}`);
    assert(!gaugeInfo.overflow && !gaugeInfo.docOverflow, 'K10 Story list overflowed 390px');

    // Open first story in voice mode -> test slash toggle, K11 top bar overlap button, and K13 🏅 音読マスター印
    await page.locator('#p100StoryModal .p35-modal-card > div[style*="cursor:pointer"]').first().click();
    await page.waitForSelector('#p100StoryModal .k11-top-action-bar');
    const p242Tools = page.locator('#p242StoryTools');
    if (await p242Tools.count()) {
      const isOpenTools = await p242Tools.evaluate((el) => el.open);
      if (!isOpenTools) await p242Tools.locator('> summary').click();
    }
    const slashBtn = page.locator('#p100StoryModal button', { hasText: 'スラッシュ直読' });
    assert((await slashBtn.innerText()).includes('OFF'), 'Slash reading should default OFF');
    await slashBtn.click();
    assert((await slashBtn.innerText()).includes('ON'), 'Slash reading failed to toggle ON');
    const hasSlashText = await page.evaluate(() => {
      const sents = Array.from(document.querySelectorAll('#p100StoryModal button[style*="text-align:left"]'));
      return sents.some(b => b.innerText.includes('／') || b.innerText.includes('/'));
    });
    assert(hasSlashText, 'Slash reading ON did not insert slashes into story text');

    // Verify #262 staged primary button (まず聞く -> 重ねて言う) & initial hidden translation toggle
    const primaryStoryBtn = page.locator('#p264StoryPrimaryBtn');
    assert((await primaryStoryBtn.count()) === 1, '#262 staged primary button missing in Story modal');
    assert((await primaryStoryBtn.innerText()).includes('まず聞く'), 'Primary button must start with まず聞く');
    await page.locator('#p100StoryModal button[style*="text-align:left"]').first().click();
    assert((await primaryStoryBtn.innerText()).includes('重ねて言う'), 'Primary button must advance to 重ねて言う after listening');
    const jaToggleBtn = page.locator('#p264ToggleJaBtn');
    assert((await jaToggleBtn.innerText()).includes('訳を見る'), 'Japanese translation should default hidden (訳を見る)');
    await assertNoNullLiterals(page, 'K10 Story Voice Mode');
    await page.locator('#p100StoryModal button', { hasText: /[✕×]/ }).first().click();

    // Test Silent mode in Story modal -> shows sound-OFF notice near primary button
    await silentBtn.click();
    await page.waitForTimeout(80);
    const p138Details2 = page.locator('#p50SprintCard details.p138-home-details');
    if (await p138Details2.count()) {
      const isOpen2 = await p138Details2.first().evaluate((el) => el.open);
      if (!isOpen2) await p138Details2.first().locator('> summary').click();
    }
    await page.locator('#p50SprintCard button', { hasText: 'ストーリー多読' }).click();
    await page.waitForSelector('#p100StoryModal');
    await page.locator('#p100StoryModal .p35-modal-card > div[style*="cursor:pointer"]').nth(1).click();
    const soundOffBanner = await page.locator('#p264SoundOffNotice').innerText();
    assert(soundOffBanner.includes('いま音OFFです'), `#262 sound-OFF notice missing: "${soundOffBanner}"`);
    await page.locator('#p100StoryModal button', { hasText: /[✕×]/ }).first().click();
    await silentBtn.click();
    await page.waitForTimeout(80);
    console.log('PASS [9/12]: K10 Story Modal (#262 fullscreen, staged primary btn, hidden JA, sound-OFF notice, slash toggle) verified');

    const ensureHomeDrawerOpen = async () => {
      const isOpen = await page.evaluate(() => {
        const d = document.querySelector('#p50SprintCard .p85-drawer');
        return !!(d && !d.hidden);
      });
      if (!isOpen) await page.locator('#p50SprintCard .p85-more-toggle').click();
      await page.waitForSelector('#p50SprintCard .p85-drawer:not([hidden])');
      const otherFold = page.locator('#p522OtherGradeDetails');
      if (await otherFold.count()) {
        const foldOpen = await otherFold.first().evaluate((el) => el.open);
        if (!foldOpen) await otherFold.first().locator('> summary').click();
      }
    };

    // 10. K11 / K13: Eiken Reading Passage view (stage-separated prep -> passage + K13 3-step badge + 390px overflow)
    await ensureHomeDrawerOpen();
    await page.locator('#p50SprintCard .p85-drawer button', { hasText: '3級 長文読解' }).click();
    await page.waitForSelector('#viewEiken:not([hidden])');
    const revealReadBtn = page.locator('#ekPlayBody .p527-prep-done-btn');
    if (await revealReadBtn.count() && await revealReadBtn.first().isVisible()) {
      const stageHiddenDuringPrep = await page.locator('#ekPlayBody .p583-reading-passage-stage').evaluate((el) => el.hidden);
      assert(stageHiddenDuringPrep, 'Phase 583: reading passage stage must stay hidden while short-slash prep is open');
      await revealReadBtn.first().click();
    }
    // Phase 593 (#62): Before answering, speed-reading & read-aloud finish panel must stay hidden
    const preAnswerState = await page.evaluate(() => ({
      finishHidden: Boolean(document.querySelector('#ekPlayBody .p593-reading-finish-stage')?.hidden),
      speedHidden: Boolean(document.querySelector('#ekPlayBody #p657SpeedBtn')?.hidden),
      stage: document.querySelector('#ekPlayBody .p593-reading-step-bar')?.dataset?.stage || ''
    }));
    assert(preAnswerState.finishHidden, 'Phase 593: read-aloud finish stage must stay hidden before answering');
    assert(preAnswerState.speedHidden, 'Phase 593: speed-reading button must stay hidden before answering');
    assert(preAnswerState.stage === 'question', `Phase 593: expected stage="question" before answering, got "${preAnswerState.stage}"`);
    await page.locator('#ekPlayBody .ek-choice').first().click();
    await page.waitForSelector('#ekPlayBody .p593-reading-finish-stage:not([hidden])');
    const postAnswerSpeedHidden = await page.locator('#ekPlayBody #p657SpeedBtn').evaluate((el) => el.hidden);
    assert(!postAnswerSpeedHidden, 'Phase 593: speed-reading button must appear after answering');
    await page.waitForSelector('#ekPlayBody .p256-reading-audio-details summary');
    await page.locator('#ekPlayBody .p256-reading-audio-details summary').click();
    await page.waitForSelector('#ekPlayBody .k11-top-action-bar');
    const readInfo = await page.evaluate(() => ({
      hasOverlapTop: !!Array.from(document.querySelectorAll('#ekPlayBody .k11-top-action-bar button')).find(b => b.textContent.includes('重ね音読')),
      k13Text: document.querySelector('#ekPlayBody .k13-step-bar')?.innerText || '',
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1
    }));
    assert(readInfo.hasOverlapTop, 'K11 top-bar 重ね音読 button missing in Eiken Reading view');
    assert(readInfo.k13Text.includes('手順1 聞く') && readInfo.k13Text.includes('手順2 重ねて言う') && readInfo.k13Text.includes('手順3 音読確認'), `K13 3-step badge incomplete: "${readInfo.k13Text}"`);
    assert(!readInfo.overflow, 'Eiken Reading view overflowed 390px');
    // Tap "① 本文を聞く" in top action bar and confirm K13 grants 🏅 音読マスター印
    await page.locator('#ekPlayBody .k11-top-action-bar button', { hasText: '本文を聞く' }).click();
    const readStamp = await page.locator('#ekPlayBody .k13-step-bar').innerText();
    assert(readStamp.includes('🏅 音読マスター印'), `Eiken Reading top-bar audio did not grant 🏅 音読マスター印: "${readStamp}"`);
    await assertNoNullLiterals(page, 'Eiken Reading K11/K13');
    await page.locator('#btnEkBackMenu').click();
    const leaveReadingBtn = page.locator('button', { hasText: '形式選択へ戻る' });
    if (await leaveReadingBtn.count() && await leaveReadingBtn.first().isVisible()) {
      await leaveReadingBtn.first().click();
    }
    await page.waitForSelector('#btnEkHome:not([hidden])');
    await page.locator('#btnEkHome').click();
    await page.waitForSelector('#viewHome:not([hidden])');
    console.log('PASS [10/12]: K11 top-bar overlap & K13 3-step progress bar + 🏅 master stamp verified in Eiken Reading at 390px');

    // 11. Z-kai 5-Item Writing Checklist & Paraphrase Suggestions (Grade 3 Opinion + E-mail)
    await ensureHomeDrawerOpen();
    await page.locator('#p50SprintCard .p85-drawer button', { hasText: '3級 英作文・Eメール' }).click();
    await page.waitForSelector('#viewEiken:not([hidden])');
    const ensureWritingDetailsOpen = async () => {
      await page.evaluate(() => {
        document.querySelectorAll('#ekPlayBody details').forEach((d) => { d.open = true; });
      });
    };
    await page.waitForSelector('#ekPlayBody textarea');
    await ensureWritingDetailsOpen();
    const gradeBtnSel = (await page.locator('#p136UnifiedGradeBtn').count()) ? '#p136UnifiedGradeBtn' : '#p41RubricBtn';
    await page.waitForSelector(gradeBtnSel);
    const sampleEssay = 'I think studying English is good. I have two reasons. First, it is good for traveling abroad. Second, we can make many friends.';
    await page.locator('#ekPlayBody textarea').first().fill(sampleEssay);
    await page.locator(gradeBtnSel).click();
    await page.waitForSelector('#p41RubricOut:not([hidden])');
    const zkaiInfo = await page.evaluate(() => {
      const box = document.getElementById('p41RubricOut');
      return {
        text: box ? box.innerText : '',
        boxOverflow: box ? box.scrollWidth > box.clientWidth + 1 : false,
        docOverflow: document.documentElement.scrollWidth > window.innerWidth + 1
      };
    });
    assert(zkaiInfo.text.includes('減点ゼロ5項目チェック'), `Z-kai 5-item checklist missing: "${zkaiInfo.text}"`);
    assert(zkaiInfo.text.includes('論理構成'), `Opinion essay misclassified as E-mail! "${zkaiInfo.text}"`);
    assert(zkaiInfo.text.includes('言い換え（パラフレーズ）提案'), `Paraphrase suggestion missing for repeated "good": "${zkaiInfo.text}"`);
    assert(!zkaiInfo.boxOverflow && !zkaiInfo.docOverflow, `Z-kai box overflowed 390px: ${JSON.stringify(zkaiInfo)}`);
    await assertNoNullLiterals(page, 'Z-kai Writing Result');
    // Also verify E-mail filter prompt
    await ensureWritingDetailsOpen();
    await page.locator('#ekPlayBody button', { hasText: '📧 Eメール' }).click();
    await page.waitForSelector('#ekPlayBody textarea');
    await ensureWritingDetailsOpen();
    const gradeBtnSel2 = (await page.locator('#p136UnifiedGradeBtn').count()) ? '#p136UnifiedGradeBtn' : '#p41RubricBtn';
    await page.waitForSelector(gradeBtnSel2);
    await page.locator('#ekPlayBody textarea').first().fill('Thank you for your e-mail. I joined the soccer club because I like playing sports with my friends. See you soon!');
    await page.locator(gradeBtnSel2).click();
    await page.waitForSelector('#p41RubricOut:not([hidden])');
    const emailZkaiText = await page.locator('#p41RubricOut').innerText();
    assert(emailZkaiText.includes('減点ゼロ5項目チェック') && emailZkaiText.includes('返信構成'), `E-mail Z-kai check failed: "${emailZkaiText}"`);
    await page.locator('#btnEkBackMenu').click();
    const leaveWritingBtn = page.locator('button', { hasText: '形式選択へ戻る' });
    if (await leaveWritingBtn.count() && await leaveWritingBtn.first().isVisible()) {
      await leaveWritingBtn.first().click();
    }
    await page.waitForSelector('#btnEkHome:not([hidden])');
    await page.locator('#btnEkHome').click();
    await page.waitForSelector('#viewHome:not([hidden])');
    console.log('PASS [11/12]: Z-kai 5-item checklist (Opinion + E-mail) & paraphrase suggestions verified cleanly at 390px');

        return { consoleErrors, pageErrors };
      } finally {
        await context.close();
      }
    };

    const workerC = async () => {
      const { context, page, consoleErrors, pageErrors } = await createE2EPage(browser, url, { viewport: { width: 1280, height: 800 } });
      try {
        await page.goto(url, { waitUntil: "networkidle" });
        await page.waitForSelector("#viewHome:not([hidden])");
        await page.waitForSelector("#p50SprintCard");
    // 12. Desktop (1280x800) layout & zero overflow check across Home, K19, K15, K10
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(100);
    const deskHomeOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    assert(!deskHomeOverflow, 'Desktop 1280x800 Home horizontal overflow');
    await page.evaluate(() => window.p117OpenPatternDrill('3'));
    await page.waitForSelector('#p117PatternModal');
    const deskPatOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    assert(!deskPatOverflow, 'Desktop 1280x800 K15 modal overflow');
    await page.locator('#p117PatternModal button[aria-label="閉じる"]').click();
    const p138DetailsDesk = page.locator('#p50SprintCard details.p138-home-details');
    if (await p138DetailsDesk.count()) {
      const isOpenDesk = await p138DetailsDesk.first().evaluate((el) => el.open);
      if (!isOpenDesk) await p138DetailsDesk.first().locator('> summary').click();
    }
    await page.locator('#p50SprintCard button', { hasText: 'ストーリー多読' }).click();
    await page.waitForSelector('#p100StoryModal');
    const modalPosBarText = await page.locator('#p100StoryModal .p445-modal-posbar').innerText();
    assert(modalPosBarText.includes('多読ストーリー'), `Expected modal position bar in #p100StoryModal, got "${modalPosBarText}"`);
    const deskStoryOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    assert(!deskStoryOverflow, 'Desktop 1280x800 K10 modal overflow');
    await page.locator('#p100StoryModal button', { hasText: /[✕×]/ }).first().click();
    await assertNoNullLiterals(page, 'Desktop 1280x800');
    console.log('PASS [12/12]: Desktop (1280x800) layout & zero overflow / zero null-undefined verified');

        return { consoleErrors, pageErrors };
      } finally {
        await context.close();
      }
    };

    const results = SMOKE_MODE
      ? await Promise.all([workerA(), workerC()])
      : await Promise.all([workerA(), workerB(), workerC()]);
    const consoleErrors = results.flatMap(r => r.consoleErrors);
    const pageErrors = results.flatMap(r => r.pageErrors);

    // Final check: 0 console errors & 0 uncaught page errors
    assert(consoleErrors.length === 0, `Console errors detected (${consoleErrors.length}):\n${consoleErrors.join("\n")}`);
    assert(pageErrors.length === 0, `Uncaught page errors detected (${pageErrors.length}):\n${pageErrors.join("\n")}`);

    const sec = ((Date.now() - t0) / 1000).toFixed(1);
    console.log(`ALL ${SMOKE_MODE ? 'SMOKE ' : ''}E2E CHECKS PASSED in ${sec}s! (${SMOKE_MODE ? 2 : 3} parallel contexts, 0 console errors, 0 uncaught exceptions, iPhone 390x844 + Desktop 1280x800 verified)`);
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error("E2E FAIL:", err && err.stack ? err.stack : err);
  process.exit(1);
});
