// 役割: トースト通知・ダイアログ開閉・画面遷移（showView）・英語スラッシュ整形・共通タイピングコントローラーを担当する
// 公開する関数: window.EigoFlowTypingUi (create, toast, openDlg, closeDlg, armConfirm, showView, appendFormattedEn, computeMasks, createTypingController)
// 依存先: window.EigoFlowApp
(function (global) {
  'use strict';

  function create(app) {
    const {
      KB_LAYOUTS, LEFT_F, F_JP, $, cleanEn, el, isSchoolModeActive, sfx, stopSpeech, stopMicRec, renderHome, stopShunkanTimer, stopScoreTimers, stopSprintTimer, stopEikenTimer
    } = app;

    /* =========================================================================
     * 6. UI UTILITIES & SHARED TYPING ENGINE (Dojo, Produce, Mini-Typing)
     * ========================================================================= */
    let toastTimer = null;
    function hideToast() {
      clearTimeout(toastTimer);
      toastTimer = null;
      const t = $('toast');
      if (t) {
        t.hidden = true;
        t.textContent = '';
      }
    }
    function toast(msg) {
      const t = $('toast');
      if (!t) return;
      let displayMsg = String(msg == null ? '' : msg);
      if (typeof window !== 'undefined' && window.__EIGO_FLOW_READONLY__) {
        if (window.EigoFlowDebugTools && typeof window.EigoFlowDebugTools.sanitizeReadonlyToastMessage === 'function') {
          displayMsg = window.EigoFlowDebugTools.sanitizeReadonlyToastMessage(displayMsg);
        } else if (!/コピーしました|確認モード/.test(displayMsg) && /(?:保存しました|途中経過|途中まで保存|一時保存|苦手ノート|間違いの記録|に保存|記録しました|再開できます)/.test(displayMsg)) {
          displayMsg = '🔒 確認モードのため保存していません';
        }
        // #787: Avoid repeating readonly notice at screen bottom when the top readonly banner is already visible
        if (displayMsg === '🔒 確認モードのため保存していません' && typeof document !== 'undefined' && typeof document.getElementById === 'function' && document.getElementById('p478ReadonlyBanner')) {
          return;
        }
      }
      t.textContent = displayMsg;
      t.hidden = false;
      if (typeof t.setAttribute === 'function') { t.setAttribute('role', 'status'); t.setAttribute('title', 'タップで閉じる'); }
      t.onclick = () => hideToast();
      if ($('srLive')) $('srLive').textContent = displayMsg;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { t.hidden = true; }, 2800);
    }
    window.eigoFlowToast = toast;
    window.eigoFlowHideToast = hideToast;
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function' && !window._p442ToastClearBound) {
      window._p442ToastClearBound = true;
      window.addEventListener('popstate', hideToast);
      window.addEventListener('hashchange', hideToast);
    }

    function openDlg(id) {
      hideToast();
      const d = $(id);
      if (d.open) return;
      if (typeof d.showModal === 'function') { try { d.showModal(); } catch (_) { d.setAttribute('open', ''); d.classList.add('fallback'); } }
      else { d.setAttribute('open', ''); d.classList.add('fallback'); }
      if (typeof history !== 'undefined' && typeof history.pushState === 'function') {
        try { history.pushState({ eigoDlg: id }, ''); } catch (_) {}
      }
    }
    function closeDlg(id) {
      hideToast();
      const d = $(id);
      if (typeof d.close === 'function' && d.open) d.close();
      else d.removeAttribute('open');
      d.classList.remove('fallback');
    }

    function armConfirm(btn, label, fn) {
      if (btn.classList.contains('confirm-armed')) {
        btn.classList.remove('confirm-armed');
        fn();
        return;
      }
      const orig = btn.textContent;
      btn.classList.add('confirm-armed');
      btn.textContent = label;
      setTimeout(() => {
        if (btn.classList.contains('confirm-armed')) {
          btn.classList.remove('confirm-armed');
          btn.textContent = orig;
        }
      }, 3200);
    }

    let _popGuardBound = false;
    let _p271RenderingHome = false;
    function showView(id) {
      hideToast();
      ['viewHome', 'viewScore', 'viewKumon', 'viewEiken', 'viewShunkan', 'viewG5Talk', 'viewKotobaFlow', 'viewAiCoach', 'viewPlay', 'viewSummary', 'viewDojo', 'viewTenseMaster', 'viewFluencyDojo', 'viewGrowthHub', 'viewPlacementDiag'].forEach(v => { if ($(v)) $(v).hidden = v !== id; });
      document.body.classList.toggle('in-active-drill', id !== 'viewHome');
      if (id !== 'viewDojo') stopSprintTimer();
      if (id !== 'viewScore') stopScoreTimers();
      if (id !== 'viewEiken' && id !== 'viewShunkan' && id !== 'viewG5Talk' && id !== 'viewAiCoach') stopMicRec();
      if (id !== 'viewEiken') { stopEikenTimer(); if (typeof window !== 'undefined' && typeof window.eigoFlowClearEkStickyBar === 'function') window.eigoFlowClearEkStickyBar(); }
      if (id !== 'viewShunkan') stopShunkanTimer();
      if (id !== 'viewPlay') stopSpeech();
      if (id === 'viewHome' && typeof app.renderHome === 'function' && !_p271RenderingHome) {
        _p271RenderingHome = true;
        try { app.renderHome(); } catch (_) {} finally { _p271RenderingHome = false; }
      }
      if (typeof window !== 'undefined' && window.EigoFlowStageReadingGuide && typeof window.EigoFlowStageReadingGuide.renderForView === 'function') {
        try { window.EigoFlowStageReadingGuide.renderForView(id); } catch (_) {}
      }
      window.scrollTo(0, 0);
      try {
        if (!_popGuardBound) {
          _popGuardBound = true;
          window.addEventListener('popstate', () => {
            if (typeof document !== 'undefined' && typeof document.querySelector === 'function') {
              const openDialog = document.querySelector('dialog[open]');
              if (openDialog) {
                try {
                  if (typeof openDialog.close === 'function') openDialog.close();
                  else openDialog.removeAttribute('open');
                  openDialog.classList.remove('fallback');
                } catch (_) {}
                return;
              }
            }
            const curActive = ['viewScore', 'viewKumon', 'viewEiken', 'viewShunkan', 'viewG5Talk', 'viewKotobaFlow', 'viewAiCoach', 'viewPlay', 'viewSummary', 'viewDojo', 'viewTenseMaster', 'viewFluencyDojo', 'viewGrowthHub', 'viewPlacementDiag']
              .find(v => $(v) && !$(v).hidden);
            if (!curActive) return;
            const inActiveDrill = (curActive === 'viewKumon' && typeof app.KM !== 'undefined' && app.KM && !app.KM.finished)
              || (curActive === 'viewEiken' && typeof app.EK !== 'undefined' && app.EK && !app.EK.finished)
              || (curActive === 'viewKotobaFlow' && !!(app.isKfActive()))
              || curActive === 'viewShunkan'
              || curActive === 'viewScore'
              || curActive === 'viewDojo'
              || curActive === 'viewFluencyDojo';
            if (inActiveDrill) {
              try { history.pushState({ eigoView: curActive }, ''); } catch (_) {}
              if (document.getElementById('dlgConfirmLeaveStudy')) return;
              const backdrop = el('div', {
                id: 'dlgConfirmLeaveStudy',
                class: 'p35-modal-backdrop',
                role: 'dialog',
                'aria-modal': 'true',
                'aria-label': 'ホームに戻る確認'
              });
              const closeModal = () => {
                document.removeEventListener('keydown', onModalKey);
                backdrop.remove();
              };
              const onModalKey = (ev) => {
                if (ev.key === 'Escape') { ev.preventDefault(); closeModal(); }
              };
              const btnGoHome = el('button', {
                type: 'button', class: 'btn primary',
                onclick: () => {
                  closeModal();
                  stopSprintTimer();
                  stopScoreTimers();
                  stopMicRec();
                  stopEikenTimer();
                  stopShunkanTimer();
                  stopSpeech();
                  renderHome();
                  ['viewHome', 'viewScore', 'viewKumon', 'viewEiken', 'viewShunkan', 'viewG5Talk', 'viewKotobaFlow', 'viewAiCoach', 'viewPlay', 'viewSummary', 'viewDojo', 'viewTenseMaster', 'viewFluencyDojo', 'viewGrowthHub', 'viewPlacementDiag'].forEach(v => { if ($(v)) $(v).hidden = v !== 'viewHome'; });
                  document.body.classList.remove('in-active-drill');
                }
              }, 'ホームへ戻る');
              const btnStay = el('button', {
                type: 'button', class: 'btn soft',
                onclick: closeModal
              }, 'つづける');
              const card = el('div', { class: 'p35-modal-card', style: 'width:min(400px,92vw);text-align:center;' },
                el('h3', { style: 'margin:0 0 8px;font-size:1.05rem;' }, '🏠 ホームに戻る？'),
                el('p', { class: 'sub', style: 'font-size:0.86rem;line-height:1.5;margin:0 0 14px;' }, '解いた分は保存されているよ。このままホームへ戻っても大丈夫です。'),
                el('div', { class: 'row', style: 'gap:8px;justify-content:center;' }, btnGoHome, btnStay)
              );
              backdrop.appendChild(card);
              document.body.appendChild(backdrop);
              document.addEventListener('keydown', onModalKey);
              setTimeout(() => { try { btnStay.focus(); } catch (_) {} }, 0);
              return;
            }
            renderHome();
            ['viewHome', 'viewScore', 'viewKumon', 'viewEiken', 'viewShunkan', 'viewG5Talk', 'viewKotobaFlow', 'viewAiCoach', 'viewPlay', 'viewSummary', 'viewDojo', 'viewTenseMaster', 'viewFluencyDojo', 'viewGrowthHub', 'viewPlacementDiag'].forEach(v => { if ($(v)) $(v).hidden = v !== 'viewHome'; });
          });
        }
        if (id !== 'viewHome' && (!history.state || history.state.eigoView !== id)) {
          history.pushState({ eigoView: id }, '');
        }
      } catch (_) {}
    }

    function appendFormattedEn(parent, rawEn, keys, showSlash) {
      const parts = rawEn.split('/').map(s => s.trim());
      const full = parts.join(' ');
      const ranges = [];
      (keys || []).forEach(k => {
        const idx = full.indexOf(k);
        if (idx >= 0) ranges.push([idx, idx + k.length]);
      });
      ranges.sort((a, b) => a[0] - b[0]);

      let offset = 0;
      parts.forEach((seg, pi) => {
        if (pi > 0) {
          if (showSlash) parent.appendChild(el('span', { class: 'slash', 'aria-hidden': 'true' }, '/'));
          else parent.appendChild(document.createTextNode(' '));
          offset += 1;
        }
        const segStart = offset;
        const segEnd = offset + seg.length;
        let cur = segStart;
        ranges.forEach(([s, e]) => {
          const rs = Math.max(s, segStart);
          const re = Math.min(e, segEnd);
          if (rs >= re || rs < cur) return;
          if (rs > cur) parent.appendChild(document.createTextNode(full.slice(cur, rs)));
          parent.appendChild(el('mark', null, full.slice(rs, re)));
          cur = re;
        });
        if (cur < segEnd) parent.appendChild(document.createTextNode(full.slice(cur, segEnd)));
        offset = segEnd;
      });
    }

    function computeMasks(en, focus, step) {
      const masks = new Array(en.length).fill(false);
      if (step === 1) return masks;
      if (step === 5) {
        let inWord = false;
        for (let i = 0; i < en.length; i++) {
          const isAlnum = /[a-zA-Z0-9]/.test(en[i]);
          if (isAlnum) {
            if (inWord) masks[i] = true;
            inWord = true;
          } else if (en[i] !== "'" && en[i] !== '-') {
            inWord = false;
          }
        }
        return masks;
      }
      if (step >= 3) {
        for (let i = 0; i < en.length; i++) if (/[a-zA-Z0-9]/.test(en[i])) masks[i] = true;
        return masks;
      }
      const fset = new Set((focus || []).map(w => w.toLowerCase()));
      const rx = /[a-zA-Z0-9'-]+/g;
      let mt;
      while ((mt = rx.exec(en)) !== null) {
        if (fset.has(mt[0].toLowerCase())) {
          for (let k = 0; k < mt[0].length; k++) if (/[a-zA-Z0-9]/.test(mt[0][k])) masks[mt.index + k] = true;
        }
      }
      return masks;
    }

    function buildVirtualKeyboard(containerEl, onCharCb) {
      if (!containerEl) return;
      containerEl.replaceChildren();
      const layout = KB_LAYOUTS[app.DATA.settings.kbLayout] || KB_LAYOUTS.JIS;
      layout.forEach(row => {
        const rDiv = el('div', { class: 'kb-row' });
        row.forEach(k => {
          const btn = el('button', {
            type: 'button',
            class: 'kb-key' + (k.c ? ' ' + k.c : ''),
            'data-f': k.f, 'data-l': k.l, 'data-s': k.s || '', 'data-id': k.id || '',
            onclick: () => onCharCb(k)
          });
          if (k.s) btn.appendChild(el('span', { class: 'sh' }, k.s));
          btn.appendChild(el('span', null, k.l));
          rDiv.appendChild(btn);
        });
        containerEl.appendChild(rDiv);
      });
    }

    function highlightKeyboardTarget(kbEl, hintEl, expectedChar, isHidden, streakMiss, done) {
      if (kbEl) kbEl.querySelectorAll('.kb-key.target').forEach(x => x.classList.remove('target'));
      if (!expectedChar || done) {
        if (hintEl) hintEl.textContent = '';
        return;
      }
      if (isHidden && streakMiss < 2) {
        if (hintEl) hintEl.textContent = '自力想起中（Tabでヒント）';
        return;
      }
      if (expectedChar === ' ') {
        if (kbEl) {
          const sp = kbEl.querySelector('[data-id="SP"]');
          if (sp) sp.classList.add('target');
        }
        if (hintEl) hintEl.textContent = '運指: SPACE（親指）';
        return;
      }
      const isUp = /^[A-Z]$/.test(expectedChar);
      const up = expectedChar.toUpperCase();
      let foundHint = '';
      const layout = KB_LAYOUTS[app.DATA.settings.kbLayout] || KB_LAYOUTS.JIS;
      layout.forEach(row => row.forEach(k => {
        const matchMain = !k.id && k.l === up;
        const matchShift = k.s && k.s === expectedChar;
        if (matchMain || matchShift) {
          const needShift = isUp || matchShift;
          if (needShift) {
            const shId = LEFT_F.has(k.f) ? 'SR' : 'SL';
            foundHint = `運指: ${shId === 'SR' ? '右' : '左'}Shift + [${k.l}] (${F_JP[k.f]})`;
            if (kbEl) {
              const shBtn = kbEl.querySelector(`[data-id="${shId}"]`);
              if (shBtn) shBtn.classList.add('target');
            }
          } else {
            foundHint = `運指: [${k.l}] (${F_JP[k.f]})`;
          }
          if (kbEl) {
            kbEl.querySelectorAll('.kb-key').forEach(btn => {
              if ((!btn.dataset.id && btn.dataset.l === k.l) || (btn.dataset.s && btn.dataset.s === expectedChar)) {
                btn.classList.add('target');
              }
            });
          }
        }
      }));
      if (hintEl) hintEl.textContent = foundHint;
    }

    function createTypingController(opts) {
      const st = {
        en: '', focus: [], step: 1, ci: 0, masks: [], hadErr: [], rev: new Set(),
        miss: 0, hints: 0, streakMiss: 0, t0: null, done: false
      };

      const renderChars = () => {
        const box = opts.boxEl();
        if (!box) return;
        box.replaceChildren();
        const en = st.en;
        let tok = el('span', { class: 'wtoken' });
        for (let i = 0; i < en.length; i++) {
          const ch = en[i];
          const isSp = ch === ' ';
          const hide = st.masks[i] && !st.rev.has(i);
          let cls = 'ch' + (isSp ? ' sp' : '');
          let txt = ch;
          if (i < st.ci) {
            cls += ' ok' + (st.hadErr[i] ? ' warn' : '');
            txt = isSp ? '\u00A0' : ch;
          } else if (i === st.ci && !st.done) {
            cls += ' cur';
            txt = isSp ? '\u00A0' : (hide ? '_' : ch);
          } else {
            cls += hide ? ' mask' : ' guide';
            txt = isSp ? '\u00A0' : (hide ? '_' : ch);
          }
          tok.appendChild(el('span', { class: cls }, txt));
          if (ch === ' ' && i < en.length - 1) { box.appendChild(tok); tok = el('span', { class: 'wtoken' }); }
        }
        box.appendChild(tok);
      };

      const updateHighlight = () => {
        const ch = st.en[st.ci];
        const isHidden = st.masks[st.ci] && !st.rev.has(st.ci);
        highlightKeyboardTarget(opts.kbEl ? opts.kbEl() : null, opts.fingerEl ? opts.fingerEl() : null, ch, isHidden, st.streakMiss, st.done);
      };

      const rebuildKb = () => {
        if (!opts.kbEl || !opts.kbEl()) return;
        buildVirtualKeyboard(opts.kbEl(), (k) => {
          if (st.done || k.id === 'SL' || k.id === 'SR') return;
          const expected = st.en[st.ci];
          if (k.id === 'SP') { handleChar(' '); return; }
          if (expected && (expected.toUpperCase() === k.l || expected === k.s)) handleChar(expected);
          else handleChar(k.l.toLowerCase());
        });
        updateHighlight();
      };

      const load = (en, focus, step) => {
        st.en = cleanEn(en);
        st.focus = focus || [];
        st.step = step || 1;
        st.ci = 0;
        st.masks = computeMasks(st.en, st.focus, st.step);
        st.hadErr = new Array(st.en.length).fill(false);
        st.rev = new Set();
        st.miss = 0; st.hints = 0; st.streakMiss = 0; st.t0 = null; st.done = false;
        if (opts.imeEl && opts.imeEl()) opts.imeEl().hidden = true;
        if (opts.inputEl && opts.inputEl()) opts.inputEl().value = '';
        if (opts.wpmEl && opts.wpmEl()) opts.wpmEl().textContent = '0';
        if (opts.accEl && opts.accEl()) opts.accEl().textContent = '100';
        if (opts.boxEl && opts.boxEl()) {
          opts.boxEl().className = 'typing-box focus' + (opts.compact ? ' compact' : '');
        }
        renderChars();
        updateHighlight();
      };

      const hintOneChar = () => {
        if (!st.en || st.done) return;
        st.rev.add(st.ci);
        st.hints++;
        st.hadErr[st.ci] = true;
        sfx.tap();
        renderChars();
        updateHighlight();
        if (opts.onHint) opts.onHint(st);
      };

      const handleChar = (ch) => {
        if (!st.en || st.done) return;
        if (!st.t0) st.t0 = Date.now();
        const exp = st.en[st.ci];
        const ku = exp.toUpperCase();
        const recKey = /[A-Z0-9'?,.\-!]/.test(ku);
        if (recKey && !isSchoolModeActive()) {
          if (!app.DATA.keyStats[ku]) app.DATA.keyStats[ku] = { hit: 0, miss: 0 };
        }
        if (ch === exp) {
          sfx.tap();
          if (recKey && !isSchoolModeActive()) app.DATA.keyStats[ku].hit++;
          st.ci++;
          st.streakMiss = 0;
          st.combo = (st.combo || 0) + 1;
          if (opts.onHit) opts.onHit(st.combo);
          const mins = Math.max((Date.now() - st.t0) / 60000, 1 / 120);
          const wpm = Math.round((st.ci / 5) / mins);
          const acc = Math.round((st.ci / (st.ci + st.miss)) * 100);
          if (opts.wpmEl && opts.wpmEl()) opts.wpmEl().textContent = String(wpm);
          if (opts.accEl && opts.accEl()) opts.accEl().textContent = String(acc);

          if (st.ci >= st.en.length) {
            st.done = true;
            if (opts.boxEl && opts.boxEl()) {
              opts.boxEl().className = 'typing-box done' + (opts.compact ? ' compact' : '');
            }
            renderChars();
            updateHighlight();
            if (opts.onComplete) opts.onComplete({ wpm, acc, chars: st.en.length, miss: st.miss, hints: st.hints, st });
            return;
          }
          renderChars();
          updateHighlight();
        } else {
          sfx.nudge();
          if (recKey && !isSchoolModeActive()) app.DATA.keyStats[ku].miss++;
          st.miss++;
          st.hadErr[st.ci] = true;
          st.streakMiss++;
          st.combo = 0;
          if (opts.onMiss) opts.onMiss(st);
          const box = opts.boxEl();
          if (box) { box.classList.remove('err'); void box.offsetWidth; box.classList.add('err'); }
          const acc = Math.round((st.ci / Math.max(1, st.ci + st.miss)) * 100);
          if (opts.accEl && opts.accEl()) opts.accEl().textContent = String(acc);
          updateHighlight();
        }
      };

      const bindBridge = () => {
        const box = opts.boxEl();
        const inp = opts.inputEl();
        if (box && inp) {
          box.addEventListener('click', () => { try { inp.focus({ preventScroll: true }); } catch (_) { inp.focus(); } });
          if (window.matchMedia && window.matchMedia('(max-width: 767px)').matches && box.parentElement && !box.parentElement.classList.contains('typing-box-wrap')) {
            const wrap = document.createElement('div');
            wrap.className = 'typing-box-wrap';
            box.parentElement.insertBefore(wrap, box);
            wrap.appendChild(box);
            inp.classList.add('touch-overlay-input');
            inp.setAttribute('enterkeyhint', 'go');
            wrap.appendChild(inp);
          }
        }
        if (inp) {
          inp.addEventListener('input', (e) => {
            const val = e.target.value;
            if (!val) return;
            if (/[^\x20-\x7E]/.test(val)) {
              if (opts.imeEl && opts.imeEl()) opts.imeEl().hidden = false;
              e.target.value = '';
              return;
            }
            if (opts.imeEl && opts.imeEl()) opts.imeEl().hidden = true;
            for (const ch of val) handleChar(ch);
            e.target.value = '';
          });
        }
      };

      return { st, load, renderChars, updateHighlight, rebuildKb, hintOneChar, handleChar, bindBridge };
    }


    return {
      toast,
      openDlg,
      closeDlg,
      armConfirm,
      showView,
      appendFormattedEn,
      computeMasks,
      createTypingController
    };
  }

  global.EigoFlowTypingUi = { create };
})(window);
