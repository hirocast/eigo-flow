import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadSrc(rel) {
  return fs.readFileSync(new URL('../../' + rel, import.meta.url), 'utf8');
}

// 1. #597: Mainline 5-sheet slot guarantee (Vocab on slot 1, Story/Reading on slot 3) & upcoming 5-sheet preview
{
  const hooks = [];
  const sandbox = {
    window: {},
    EigoFlowAutoNavHooks: { register: (fn) => hooks.push(fn) }
  };
  sandbox.window = sandbox;
  sandbox.window.EIGO_FLOW_STORY_READERS = {
    getStoriesByGrade: () => [{ id: 'st1', title: 'Sunny Park', titleJa: '晴れた公園' }]
  };
  vm.runInNewContext(loadSrc('js/vocab/reading-grammar-cycle.js'), sandbox);
  const api = sandbox.EigoFlowReadingGrammarCycle;
  assert.ok(api && typeof api.buildMainlineSlotCard === 'function', '#597: buildMainlineSlotCard exported');
  assert.ok(hooks.length === 1, '#597: mainline slot hook registered to EigoFlowAutoNavHooks');

  const actions = {
    g3VocabAuto: () => {},
    openStoryLibrary: () => {},
    readingBatch: () => {}
  };
  const cards = [0, 1, 2, 3, 4].map((d) => api.buildMainlineSlotCard({
    tg: '3',
    todayPrintDone: d,
    actions,
    getKmState: () => ({ storyProgress: {} })
  }));
  assert.ok(cards[1] && cards[1].id === 'p597_mainline_vocab' && cards[1].priority >= 90, '#597: slot 1 guarantees Vocab card');
  assert.ok(cards[3] && cards[3].id === 'p597_mainline_story' && cards[3].priority >= 90, '#597: slot 3 guarantees Story card when unread stories exist');

  // Fallback to reading when all stories are done
  const cardReadingFallback = api.buildMainlineSlotCard({
    tg: '3',
    todayPrintDone: 3,
    actions,
    getKmState: () => ({ storyProgress: { st1: { done: true } } })
  });
  assert.ok(cardReadingFallback && cardReadingFallback.id === 'p597_mainline_reading', '#597: slot 3 falls back to long reading when all stories done');

  const upcoming = api.buildUpcomingFiveSlots({ todayPrintDone: 2, hasWeak: true, hasFsrs: false, silent: false });
  assert.equal(upcoming.length, 5, '#597: buildUpcomingFiveSlots returns 5 items');
  assert.ok(upcoming.some((x) => x.label === '単語'), '#597: upcoming 5 includes 単語');
  assert.ok(upcoming.some((x) => x.label === '多読・長文'), '#597: upcoming 5 includes 多読・長文');

  const cardsSrc = loadSrc('js/home/app-focus-home-cards.js');
  assert.ok(cardsSrc.includes('#viewHome .p85-focus-shell') && cardsSrc.includes('p597UpcomingQueue') && cardsSrc.includes('buildUpcomingFiveSlots'), '#597: Home mounts upcoming 5-sheet breakdown inside #viewHome .p85-focus-shell');
  console.log('PASS #597: Mainline 5-sheet vocab & reading/story slots + Home preview verified');
}

// 2. #598: Home numeric deduplication, explicit review subject name, single primary metric on Result
{
  function makeNode(tag, text, opts = {}) {
    const node = {
      tagName: tag.toUpperCase(),
      id: opts.id || '',
      className: opts.className || '',
      textContent: text || '',
      style: { display: '' },
      hidden: false,
      open: opts.open !== undefined ? opts.open : false,
      children: [],
      parentNode: null,
      appendChild(ch) {
        if (ch.parentNode && ch.parentNode.children) {
          ch.parentNode.children = ch.parentNode.children.filter((x) => x !== ch);
        }
        ch.parentNode = this;
        this.children.push(ch);
        return ch;
      },
      insertBefore(ch, ref) {
        if (ch.parentNode && ch.parentNode.children) {
          ch.parentNode.children = ch.parentNode.children.filter((x) => x !== ch);
        }
        ch.parentNode = this;
        const idx = ref ? this.children.indexOf(ref) : -1;
        if (idx >= 0) this.children.splice(idx, 0, ch);
        else this.children.push(ch);
        return ch;
      },
      querySelector(sel) {
        const all = this.querySelectorAll(sel);
        return all[0] || null;
      },
      querySelectorAll(sel) {
        const out = [];
        const parts = sel.split(',').map((s) => s.trim());
        const walk = (n) => {
          for (const ch of n.children) {
            const match = parts.some((p) => {
              if (p.startsWith('.')) return ch.className.split(/\s+/).includes(p.slice(1));
              if (p.startsWith('#')) return ch.id === p.slice(1);
              return ch.tagName.toLowerCase() === p.toLowerCase();
            });
            if (match) out.push(ch);
            walk(ch);
          }
        };
        walk(this);
        return out;
      }
    };
    return node;
  }

  const sandbox = { window: {} };
  sandbox.window = sandbox;
  vm.runInNewContext(loadSrc('js/home/numeric-display-unify.js'), sandbox);
  const unify = sandbox.EigoFlowNumericDisplayUnify;

  const root = makeNode('div', '', { id: 'viewHome' });
  const hdrStreak = makeNode('span', '🔥 連続 3日', { id: 'hdrStreak' });
  const examChip = makeNode('span', '📅 1/15 まで あと 29日', { id: 'p280ExamDateChip' });
  const pct1 = makeNode('span', '🎯 進捗 約23%');
  const pct2 = makeNode('span', '進捗 約23%');
  const streakDup = makeNode('span', '🔥 連続 3日');
  const daysDup = makeNode('span', 'あと 29日');
  const today1 = makeNode('span', '📅 今日 55/5枚');
  const today2 = makeNode('span', '今日 55枚');
  [examChip, pct1, pct2, streakDup, daysDup, today1, today2].forEach((n) => root.appendChild(n));

  const ekWrap = makeNode('div', '', { id: 'ekResultWrap' });
  const pill = makeNode('div', '🎯 英検3級 合格ロード：Step 2/5（前進 23%）', { className: 'p171-result-roadmap-pill' });
  const detBody = makeNode('div', '', { className: 'p141-result-details-body' });
  ekWrap.appendChild(pill);
  ekWrap.appendChild(detBody);

  const fakeDoc = {
    getElementById: (id) => ({ viewHome: root, hdrStreak, p280ExamDateChip: examChip, ekResultWrap: ekWrap }[id] || null),
    querySelector: () => null,
    querySelectorAll: () => []
  };
  unify.dedupeHomeProgressAndGoal(fakeDoc, null);
  assert.equal(pct1.style.display, '', '#598: first progress % remains visible');
  assert.equal(pct2.style.display, 'none', '#598: duplicate progress % hidden');
  assert.equal(streakDup.style.display, 'none', '#598: duplicate streak hidden');
  assert.equal(daysDup.style.display, 'none', '#598: duplicate days-left hidden');
  assert.equal(today1.style.display, '', '#598: first today sheets remains visible');
  assert.equal(today2.style.display, 'none', '#598: duplicate today sheets hidden');

  unify.collapseResultSecondaryMetrics(fakeDoc);
  assert.equal(pill.parentNode, detBody, '#598: secondary roadmap pill moved into collapsible result details');

  const modalsSrc = loadSrc('js/home/app-core-modals.js');
  assert.ok(modalsSrc.includes('🩹 記憶カードの要復習(${sum.leechCount}件)'), '#598: leech review button includes explicit subject name');
  const finishSrc = loadSrc('js/eiken/app-eiken-finish.js');
  assert.ok(finishSrc.includes("? '100点！' : `${app.EK.ok} / ${total} 問正解`"), '#598: non-perfect result hero shows single primary metric (correct count)');
  assert.ok(finishSrc.includes('今回の結果：${app.EK.ok} / ${total}問（正答率 ${score}%）'), '#598/#772: detail card states explicit denominator for accuracy without internal jargon');
  console.log('PASS #598: Home numeric dedupe, review target name & single result metric verified');
}

// 3. #633: Pronunciation diagnosis auto-records voice and shows playback button
{
  const auxSrc = loadSrc('js/eiken/app-eiken-aux.js');
  assert.ok(auxSrc.includes('const startAutoRec = async () =>') && auxSrc.includes('startAutoRec();'), '#633: mic diagnosis starts auto-recording by default');
  assert.ok(auxSrc.includes('stopAutoRec();'), '#633: stops auto-recording when recognition ends or errors');
  assert.ok(auxSrc.includes("id: 'p633PlayMyVoiceBtn'") && auxSrc.includes('🔊 自分の録音を再生'), '#633: playback button rendered for recorded voice');
  console.log('PASS #633: Pronunciation diagnosis auto-recording & playback verified');
}
