/* Eigo Flow: Grade 3 Writing Spell Dojo module (split from js/app-writing-accent.js) */
(function (global) {
  'use strict';

  function create(app, deps) {
    const {
      $, el, saveData, sfx, soundAllowed, buildProsodyParts, speakNow, toast, showView, kmState, p16AllVocabFlat, p67LaunchConfetti, p67RecordConquered
    } = app;
    const P66_WRITING_SPELLING_50 = (deps && deps.P66_WRITING_SPELLING_50) || [];

    const P632_SPELL_SET_SIZE = 5;
    const P594_TARGET_POOL_SIZE = 250;

    function p594BuildExpandedSpellPool() {
      const seen = new Set();
      const out = [];
      let orderIdx = 0;
      const banks = (typeof window !== 'undefined' && window.EIGO_FLOW_VOCAB_BANKS) || {};
      const gradeSpecs = [
        { key: 'EIKEN5_FULL_VOCAB', grade: '5', tier: 1, limit: 100 },
        { key: 'EIKEN4_FULL_VOCAB', grade: '4', tier: 2, limit: 70 },
        { key: 'EIKEN3_FULL_VOCAB', grade: '3', tier: 3, limit: 80 }
      ];
      // #631: Assign canonical learning order index (5級 -> 4級 -> 3級) first, then ensure all P66 core 50 are included
      for (const spec of gradeSpecs) {
        let addedForGrade = 0;
        for (const cat of (banks[spec.key] || [])) {
          for (const raw of (cat.items || [])) {
            if (out.length >= (P594_TARGET_POOL_SIZE - P66_WRITING_SPELLING_50.length) || addedForGrade >= spec.limit) break;
            const en = String(Array.isArray(raw) ? raw[0] : (raw && raw.en) || '').trim().toLowerCase();
            const ja = String(Array.isArray(raw) ? raw[1] : (raw && raw.ja) || '').trim();
            if (!/^[a-z]{3,12}$/.test(en) || !ja || seen.has(en)) continue;
            seen.add(en);
            out.push({
              w: en,
              ja,
              hint: '',
              hintJa: '',
              hasExample: false,
              tier: en.length <= 5 && spec.tier === 1 ? 1 : spec.tier,
              grade: spec.grade,
              orderIdx: orderIdx++
            });
            addedForGrade++;
          }
          if (out.length >= (P594_TARGET_POOL_SIZE - P66_WRITING_SPELLING_50.length) || addedForGrade >= spec.limit) break;
        }
      }
      for (const it of P66_WRITING_SPELLING_50) {
        const lw = String(it.w || '').trim().toLowerCase();
        if (!lw || seen.has(lw)) continue;
        seen.add(lw);
        out.push({
          ...it,
          w: lw,
          tier: lw.length <= 6 ? 2 : 3,
          grade: '3',
          orderIdx: orderIdx++
        });
      }
      return out;
    }

    function p594CollectMasteredWordSet(ks) {
      const set = new Set();
      if (!ks || typeof ks !== 'object') return set;
      const addKeys = (obj) => {
        if (!obj || typeof obj !== 'object') return;
        for (const [k, v] of Object.entries(obj)) {
          if (!v) continue;
          const lw = String(k).trim().toLowerCase().replace(/^[a-z0-9_]+:/, '');
          if (/^[a-z]{2,20}$/.test(lw)) set.add(lw);
        }
      };
      addKeys(ks.g5VocabDone);
      addKeys(ks.g4VocabDone);
      addKeys(ks.g3VocabDone);
      addKeys(ks.scanned);
      addKeys(ks.spellMastered);
      if (ks.kotobaMastery && typeof ks.kotobaMastery === 'object') {
        for (const [k, v] of Object.entries(ks.kotobaMastery)) {
          if (v && (typeof v === 'number' ? v >= 1 : (v.level >= 1 || v.ok >= 1 || v === true))) {
            const lw = String(k).trim().toLowerCase().replace(/^[a-z0-9_]+:/, '');
            if (/^[a-z]{2,20}$/.test(lw)) set.add(lw);
          }
        }
      }
      return set;
    }

    function p594BuildSpellDojoQueue(ks, weakMap, setSize = P632_SPELL_SET_SIZE) {
      const pool = p594BuildExpandedSpellPool();
      const spMastered = (ks && ks.spellMastered) || {};
      const learnedSet = p594CollectMasteredWordSet(ks);
      const sortFn = (a, b) => {
        const wd = (weakMap && weakMap[b.w] ? weakMap[b.w] : 0) - (weakMap && weakMap[a.w] ? weakMap[a.w] : 0);
        if (wd !== 0) return wd;
        const md = (spMastered[a.w] ? 1 : 0) - (spMastered[b.w] ? 1 : 0);
        if (md !== 0) return md;
        const td = (a.tier || 2) - (b.tier || 2);
        if (td !== 0) return td;
        const od = (a.orderIdx !== undefined ? a.orderIdx : 9999) - (b.orderIdx !== undefined ? b.orderIdx : 9999);
        if (od !== 0) return od;
        return a.w.length - b.w.length;
      };
      const learnedPool = pool.filter(it => learnedSet.has(it.w));
      let candidates;
      let onlyMastered = false;
      let scopeNote = '';
      if (learnedPool.length >= setSize) {
        onlyMastered = true;
        candidates = learnedPool.slice().sort(sortFn);
        scopeNote = `習得済み単語から段階出題（対象${learnedPool.length}語／全${pool.length}語・1回${setSize}問）`;
      } else if (learnedPool.length > 0) {
        const learnedW = new Set(learnedPool.map(x => x.w));
        const basicPad = pool.filter(it => !learnedW.has(it.w)).sort(sortFn);
        candidates = [...learnedPool.slice().sort(sortFn), ...basicPad];
        scopeNote = `習得済み${learnedPool.length}語＋基礎レベルから${setSize}問出題（単語学習で対象が自動で増えます）`;
      } else {
        candidates = pool.slice().sort(sortFn);
        scopeNote = `まずは基礎レベルから${setSize}問スタート（全${pool.length}語・単語学習で習得した語を優先出題）`;
      }
      return {
        queue: candidates.slice(0, setSize),
        poolSize: pool.length,
        learnedCount: learnedPool.length,
        onlyMastered,
        scopeNote
      };
    }

    if (typeof window !== 'undefined') {
      window.EigoFlowWritingAccentSpellHelper = {
        SET_SIZE: P632_SPELL_SET_SIZE,
        TARGET_POOL_SIZE: P594_TARGET_POOL_SIZE,
        buildExpandedPool: p594BuildExpandedSpellPool,
        buildQueue: p594BuildSpellDojoQueue
      };
    }

    function p66StartWritingSpellDojo() {
      const existing = $('p66SpellModal');
      if (existing) existing.remove();
      const weakKey = 'eigo_flow_p66_spell_weak';
      let weakMap = {};
      try { weakMap = JSON.parse(localStorage.getItem(weakKey) || '{}') || {}; } catch (_) { weakMap = {}; }
      const saveWeak = () => { try { localStorage.setItem(weakKey, JSON.stringify(weakMap)); } catch (_) {} };

      const ksSpInit = kmState();
      const plan594 = p594BuildSpellDojoQueue(ksSpInit, weakMap, P632_SPELL_SET_SIZE);
      const queue = plan594.queue;

      let idx = 0, ok = 0, ng = 0;
      let spellDoneRecorded = false;
      const missed = [];
      const prevFocus = document.activeElement;
      const backdrop = el('div', {
        id: 'p66SpellModal',
        class: 'p35-modal-backdrop ef-fullscreen-overlay',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': '英作文スペル0ミス道場'
      });
      const card = el('div', { class: 'p35-modal-card ef-fullscreen-card' });
      const onSpellModalKey = (ev) => {
        if (ev.key === 'Escape') {
          ev.preventDefault();
          close();
          return;
        }
        if (ev.key === 'Tab') {
          const focusables = Array.from(card.querySelectorAll('button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'))
            .filter(elItem => !elItem.hidden && elItem.offsetParent !== null);
          if (!focusables.length) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (ev.shiftKey && document.activeElement === first) {
            ev.preventDefault();
            last.focus();
          } else if (!ev.shiftKey && document.activeElement === last) {
            ev.preventDefault();
            first.focus();
          }
        }
      };
      let onSpellTypeKey = null;
      const onSpellDocKey = (ev) => {
        if (typeof onSpellTypeKey === 'function') onSpellTypeKey(ev);
      };
      const close = () => {
        document.removeEventListener('keydown', onSpellModalKey);
        document.removeEventListener('keydown', onSpellDocKey);
        onSpellTypeKey = null;
        backdrop.remove();
        if (prevFocus && typeof prevFocus.focus === 'function') {
          try { prevFocus.focus(); } catch (_) {}
        }
      };
      document.addEventListener('keydown', onSpellModalKey);
      document.addEventListener('keydown', onSpellDocKey);
      backdrop.appendChild(card);
      document.body.appendChild(backdrop);

      const render = () => {
        onSpellTypeKey = null;
        card.replaceChildren();
        if (idx >= queue.length) {
          const score = Math.round((ok / queue.length) * 100);
          sfx.ok();
          // #570: Mark spell dojo finished so Home rotation never repeats spell back-to-back
          window._p482LastFinishedKind = 'spell';
          window._p570LastFinishedDomain = 'spell';
          if (!spellDoneRecorded) {
            spellDoneRecorded = true;
            if (!(typeof window !== 'undefined' && window.__EIGO_FLOW_READONLY__)) {
              try {
                const ksDone = kmState();
                const todayKey = getLocalDateStr(new Date());
                if (!ksDone.dailyPrintHistory || typeof ksDone.dailyPrintHistory !== 'object') ksDone.dailyPrintHistory = {};
                ksDone.dailyPrintHistory[todayKey] = (Number(ksDone.dailyPrintHistory[todayKey]) || 0) + 1;
                saveData();
              } catch (_) {}
            }
          }
          // #584 / #699: Unified review list — only show authentic example/collocation (never repeat bare word as "例: word")
          const exApi699 = (typeof window !== 'undefined' && window.EigoFlowVocabExample && typeof window.EigoFlowVocabExample.getExample === 'function')
            ? window.EigoFlowVocabExample
            : null;
          const spellReviewWords584 = queue.map((item) => {
            const hasHintSent = Boolean(item.hint && item.hasExample !== false && !/を表す英単語を入力しよう/.test(item.hint));
            let sent = hasHintSent ? String(item.hint).replace(/___+/, item.w).trim() : '';
            let jaNote = hasHintSent ? String(item.hintJa || '') : '';
            if (!sent && exApi699) {
              const exObj = exApi699.getExample(item.w, item.ja || '');
              if (exObj && exObj.hasExample !== false && exObj.en && exObj.en.toLowerCase() !== String(item.w || '').toLowerCase()) {
                sent = exObj.en;
                jaNote = exObj.ja || '';
              }
            }
            const isValidEx = Boolean(sent && sent.toLowerCase() !== String(item.w || '').toLowerCase());
            return {
              id: 'spell:' + item.w,
              en: item.w,
              ja: item.ja || item.hintJa || '',
              ex: isValidEx ? (jaNote ? `${sent}（${jaNote}）` : sent) : ''
            };
          });
          const missedIds584 = missed.map((x) => 'spell:' + x.w);
          const reviewList584 = typeof window.p546BuildVocabReviewList === 'function'
            ? window.p546BuildVocabReviewList(spellReviewWords584, missedIds584, {
                el,
                className: 'p546-vocab-review-list p584-spell-review-list',
                speakNow,
                soundAllowed
              })
            : null;
          card.append(
            el('div', { style: 'text-align:center;padding:8px 0;' },
              el('div', { style: 'font-size:2.2rem;' }, score === 100 ? '💯' : '✍️'),
              el('h3', { style: 'margin:4px 0;' }, `英作文スペル0ミス道場：${score}点（${ok}/${queue.length}語）`),
              el('div', { class: 'sub', style: 'font-size:0.84rem;margin:6px 0 12px;' },
                missed.length ? `ミスした単語（次回優先出題）：${missed.map(x => x.w).join(', ')}` : '全問一発スペル完璧！次の形式へ進みましょう！'
              ),
              el('div', { style: 'display:flex;flex-direction:column;gap:8px;width:100%;' },
                el('button', {
                  type: 'button', class: 'btn primary p585-next-rec-btn', style: 'width:100%;min-height:48px;font-weight:900;font-size:0.96rem;',
                  onclick: () => {
                    sfx.tap();
                    close();
                    if (typeof window.p116RunNextPrint === 'function') window.p116RunNextPrint();
                    else if (typeof showView === 'function') showView('viewHome');
                    else if (typeof app.renderHome === 'function') app.renderHome();
                  }
                }, '▶ 次のおすすめへ進む'),
                el('button', {
                  type: 'button', class: 'btn soft', style: 'width:100%;min-height:44px;font-weight:700;',
                  onclick: () => { sfx.tap(); close(); p66StartWritingSpellDojo(); }
                }, `🔁 もう${queue.length}語チャレンジ`),
                el('button', {
                  type: 'button', class: 'btn soft p585-home-btn', style: 'width:100%;min-height:44px;font-weight:700;',
                  onclick: () => {
                    sfx.tap();
                    close();
                    if (typeof showView === 'function') showView('viewHome');
                    else if (typeof app.renderHome === 'function') app.renderHome();
                  }
                }, '🏠 ホームへ戻る')
              ),
              reviewList584
            )
          );
          return;
        }
        const cur = queue[idx];
        let solved = false;
        let firstAttemptDone = false;
        // #582: Suppress OS soft keyboard (iOS/Android) with inputmode="none" + readOnly, accept in-app keyboard + PC physical keyboard
        const inp = el('input', {
          type: 'text', class: 'p66-spell-inp',
          inputmode: 'none',
          readOnly: true,
          placeholder: '下のキーボードまたはPCキーで入力',
          autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false'
        });
        const fb = el('div', { class: 'p608-spell-fb', style: 'font-size:0.84rem;font-weight:800;min-height:44px;margin-top:8px;' });
        const tipHost = el('div', { class: 'p705-spell-tip', hidden: true });
        const showTip705 = () => { const fn = typeof window !== 'undefined' && window.EigoFlowBuildSpellMemoryTip; const t = typeof fn === 'function' ? fn(cur.w) : ''; if (t) { tipHost.textContent = t; tipHost.hidden = false; } };
        const diffHost = el('div', { class: 'p243-spell-diff', hidden: true });
        const btnAction = el('button', { type: 'button', class: 'btn primary p602-spell-check-btn', style: 'width:100%;min-height:44px;margin-top:8px;' }, '✅ スペル判定する');
        const btnNextWord = el('button', {
          type: 'button',
          class: 'btn primary p602-spell-next-btn',
          style: 'width:100%;min-height:46px;margin-top:8px;font-weight:900;',
          hidden: true,
          onclick: () => { idx++; sfx.tap(); render(); }
        }, idx + 1 < queue.length ? '次の単語へ →' : '🏆 結果を見る');
        const btnSkipNext = el('button', {
          type: 'button', id: 'btnSpellSkipNext', class: 'btn soft',
          style: 'width:100%;min-height:44px;margin-top:6px;',
          hidden: true,
          onclick: () => { idx++; sfx.tap(); render(); }
        }, idx + 1 < queue.length ? '書き直さずに次の単語へ →' : '🏆 結果を見る');

        const kbdLetterBtns = [];
        const syncKbdDisabled = () => {
          kbdLetterBtns.forEach((b) => { b.disabled = solved; });
        };

        const renderSpellCharDiff = (typed, expected) => {
          diffHost.replaceChildren();
          const maxLen = Math.max(typed.length, expected.length);
          const rowUser = el('div', { class: 'p243-diff-row' }, el('span', { class: 'p243-diff-lbl' }, '入力：'));
          const rowExp = el('div', { class: 'p243-diff-row' }, el('span', { class: 'p243-diff-lbl' }, '正解：'));
          for (let ci = 0; ci < maxLen; ci++) {
            const uCh = typed[ci] || '·';
            const eCh = expected[ci] || '·';
            const match = typed[ci] === expected[ci];
            rowUser.appendChild(el('span', { class: match ? 'p243-ch-ok' : 'p243-ch-ng' }, uCh));
            rowExp.appendChild(el('span', { class: match ? 'p243-ch-ok' : 'p243-ch-exp' }, eCh));
          }
          diffHost.append(rowUser, rowExp);
          diffHost.hidden = false;
        };

        const exFallback699 = (!cur.hint || cur.hasExample === false || /を表す英単語を入力しよう/.test(cur.hint))
          && typeof window !== 'undefined' && window.EigoFlowVocabExample && typeof window.EigoFlowVocabExample.getExample === 'function'
          ? window.EigoFlowVocabExample.getExample(cur.w, cur.ja || '')
          : null;
        const canMaskFallback699 = Boolean(
          exFallback699 && exFallback699.hasExample !== false && !exFallback699.isCollocation && exFallback699.en
          && new RegExp('\\b' + String(cur.w || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(exFallback699.en)
        );
        if (canMaskFallback699) {
          cur.hint = exFallback699.en.replace(new RegExp('\\b' + String(cur.w || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i'), '_____');
          cur.hintJa = exFallback699.ja || cur.hintJa || '';
          cur.hasExample = true;
        }
        const hasRealExample693 = Boolean(cur.hint && cur.hasExample !== false && !/を表す英単語を入力しよう/.test(cur.hint));
        const fullSentence = String(cur.hint || '').replace(/___+/, cur.w).trim() || cur.w;
        let lastTap608 = 0;
        const doCheck = () => {
          if (solved) { idx++; sfx.tap(); render(); return; }
          const val = inp.value.trim().toLowerCase();
          if (!val) { if (Date.now() - lastTap608 < 350) return; fb.style.color = '#b45309'; fb.textContent = '⚠️ スペルを入力してから判定してね'; return; }
          if (val === cur.w) {
            // #568: Play chime & queue full-sentence TTS immediately before synchronous storage writes
            sfx.ok();
            if (soundAllowed()) speakNow(fullSentence);
            solved = true;
            syncKbdDisabled();
            btnSkipNext.hidden = true;
            if (!firstAttemptDone) {
              firstAttemptDone = true;
              ok++;
              const ksSp = kmState();
              if (!ksSp.spellMastered) ksSp.spellMastered = {};
              ksSp.spellMastered[cur.w] = true;
              // #638: Unify Spell Dojo progress with Vocab 5-stage framework (Stage 5 = no-hint spelling)
              if (typeof window !== 'undefined' && window.EigoFlowVocabRevenge && typeof window.EigoFlowVocabRevenge.recordVocabHit === 'function') {
                window.EigoFlowVocabRevenge.recordVocabHit(ksSp, { en: cur.w, ja: cur.ja, grade: cur.grade || '3' }, { level: 5, isFirstTry: true, inContext: true, isReview: true });
              }
              saveData();
              let spellConquered = 0;
              if (weakMap[cur.w] > 0) {
                weakMap[cur.w] = Math.max(0, weakMap[cur.w] - 1);
                if (weakMap[cur.w] === 0) {
                  delete weakMap[cur.w];
                  spellConquered = p67RecordConquered('spell_' + cur.w);
                  saveData();
                  p67LaunchConfetti();
                }
              }
              saveWeak();
              fb.style.color = '#15803d';
              fb.textContent = spellConquered > 0
                ? `✨ 苦手克服 計${spellConquered}問（${cur.w}）`
                : `⭕ 完璧！ ${cur.w}（${cur.ja}）`;
            } else {
              diffHost.hidden = true;
              fb.style.color = '#15803d';
              fb.textContent = `⭕ 書き直し成功！ ${cur.w}（${cur.ja}）`;
            }
            showTip705();
            kbdWrap582.hidden = true;
            btnAction.disabled = true;
            btnAction.hidden = true;
            btnNextWord.hidden = false;
          } else {
            sfx.nudge();
            if (soundAllowed()) speakNow(fullSentence);
            if (!firstAttemptDone) {
              firstAttemptDone = true;
              ng++;
              missed.push(cur);
              weakMap[cur.w] = (weakMap[cur.w] || 0) + 1;
              saveWeak();
              // #638: Sync Spell Dojo miss with Vocab 5-stage framework (Stage 5)
              if (typeof window !== 'undefined' && window.EigoFlowVocabRevenge && typeof window.EigoFlowVocabRevenge.recordVocabMiss === 'function') {
                window.EigoFlowVocabRevenge.recordVocabMiss(kmState(), { en: cur.w, ja: cur.ja, grade: cur.grade || '3' }, { level: 5 });
                saveData();
              }
            }
            fb.style.color = '#dc2626';
            fb.textContent = `❌ おしい！ 正解：${cur.w} — 下のキーボードで正しく書き直して覚えよう！`;
            showTip705();
            renderSpellCharDiff(val, cur.w);
            inp.value = '';
            inp.placeholder = `もう一度「${cur.w[0]}${'_'.repeat(Math.max(1, cur.w.length - 1))}」を入力してね`;
            btnAction.textContent = '🔁 書き直して再判定';
            btnSkipNext.hidden = false;
          }
        };
        btnAction.onclick = doCheck;

        // #582: Dedicated in-app QWERTY keyboard (a-z, backspace, check) + PC physical keyboard support
        const appendSpellChar = (ch) => {
          if (solved) return;
          if (inp.value.length >= 24) return;
          inp.value += ch;
        };
        const deleteSpellChar = () => {
          if (solved) return;
          inp.value = inp.value.slice(0, -1);
        };
        onSpellTypeKey = (e) => {
          if (e.metaKey || e.ctrlKey || e.altKey) return;
          if (e.key === 'Enter') {
            e.preventDefault();
            doCheck();
            return;
          }
          if (solved) return;
          if (e.key === 'Backspace') {
            e.preventDefault();
            deleteSpellChar();
          } else if (/^[a-zA-Z]$/.test(e.key)) {
            e.preventDefault();
            appendSpellChar(e.key.toLowerCase());
          }
        };
        const kbdRows582 = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
        const kbdWrap582 = el('div', {
          class: 'p582-spell-kbd',
          role: 'group',
          'aria-label': 'スペル入力キーボード',
        },
          ...kbdRows582.map((rowStr, rIdx) => {
            const rowKids = rowStr.split('').map((ch) => {
              const b = el('button', {
                type: 'button',
                class: 'btn soft p582-key',
                'data-spell-key': ch,
                onpointerdown: (ev) => { if (ev && ev.preventDefault) ev.preventDefault(); }, onclick: (ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); lastTap608 = Date.now(); sfx.tap(); appendSpellChar(ch); }
              }, ch);
              kbdLetterBtns.push(b);
              return b;
            });
            if (rIdx === 2) {
              const delBtn = el('button', {
                type: 'button',
                class: 'btn soft p582-key p582-key-del',
                'data-spell-key': 'backspace',
                'aria-label': '1文字削除',
                onpointerdown: (ev) => { if (ev && ev.preventDefault) ev.preventDefault(); }, onclick: (ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); lastTap608 = Date.now(); sfx.tap(); deleteSpellChar(); }
              }, '⌫');
              kbdLetterBtns.push(delBtn);
              rowKids.push(delBtn);
            }
            return el('div', {
              class: 'p582-kbd-row',
              style: 'display:flex;gap:4px;width:100%;' + (rIdx === 1 ? 'padding:0 10px;box-sizing:border-box;' : '')
            }, ...rowKids);
          })
        );

        const exactUnderscores = '_'.repeat(Math.max(1, cur.w.length - 1));
        card.append(
          el('div', { class: 'between', style: 'margin-bottom:4px;gap:6px;flex-wrap:wrap;' },
            el('strong', { style: 'color:#0e7490;', 'data-spell-role': 'スペル道場・Lv.5統合' }, `✍️ 聞いてスペル道場（${idx + 1} / ${queue.length}語・ミス ${ng}回）`),
            el('button', { type: 'button', class: 'btn xs soft', 'aria-label': '閉じる', style: 'min-height:44px;padding:6px 12px;font-weight:800;', onclick: close }, '✕ とじる')
          ),
          el('div', { class: 'sub p594-spell-scope', style: 'font-size:0.74rem;margin-bottom:4px;color:#475569;' }, plan594.scopeNote),
          el('div', { class: 'p700-spell-lv-label', style: 'font-size:0.78rem;font-weight:800;color:#0e7490;margin-bottom:6px;' }, 'Lv.5：聞いてスペルを打とう！'),
          el('div', { class: 'p66-spell-box' },
            el('div', { class: hasRealExample693 ? '' : 'p693-spell-meaning', style: 'font-size:1.08rem;font-weight:900;color:#0f172a;' }, hasRealExample693 ? `例文：${cur.hint}` : `意味：${cur.ja}`),
            (hasRealExample693 && cur.hintJa) ? el('div', { class: 'p549-spell-hint-ja', style: 'font-size:0.9rem;color:#0f766e;margin-top:5px;font-weight:800;' }, `和訳：${cur.hintJa}`) : null,
            el('div', { style: 'font-size:0.78rem;color:#64748b;margin-top:6px;' }, `頭文字ヒント：${cur.w[0]}${exactUnderscores}（全${cur.w.length}文字）`),
            !((app.DATA && app.DATA.settings && app.DATA.settings.silentMode)) ? el('button', {
              type: 'button', class: 'btn xs soft p553-spell-speak-btn', style: 'margin-top:8px;min-height:44px;padding:6px 14px;font-weight:800;',
              onclick: () => speakNow(fullSentence)
            }, hasRealExample693 ? '🔊 例文を発音' : '🔊 単語を発音') : null
          ),
          inp, fb, tipHost, diffHost, kbdWrap582, btnAction, btnNextWord, btnSkipNext
        );
      };
      render();
    }



    return {
      P632_SPELL_SET_SIZE,
      P594_TARGET_POOL_SIZE,
      p594BuildExpandedSpellPool,
      p594CollectMasteredWordSet,
      p594BuildSpellDojoQueue,
      p66StartWritingSpellDojo
    };
  }

  global.EigoFlowWritingSpellDojo = { create };
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
