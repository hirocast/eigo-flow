// 役割: Phase 421 (#147) アプリ内「不具合・要望を送る」フォーム（スクショ添付・非個人情報メタ自動収集・送信前確認・連投制限・失敗時コピーフォールバック）
// 公開する関数: window.EigoFlowFeedbackReport (open, collectAutoMeta, validateReport, formatCopyText, getEndpoint)
(function (global) {
  'use strict';

  var MAX_BODY_LEN = 1000;
  var MIN_BODY_LEN = 5;
  var MAX_RAW_IMAGE_BYTES = 5 * 1024 * 1024;
  var MAX_ENCODED_IMAGE_BYTES = 400 * 1024;
  var COOLDOWN_MS = 60 * 1000;
  var COOLDOWN_KEY = 'eigo_flow_feedback_last_sent_v1';
  var memLastSentAt = 0;

  var CATEGORIES = [
    { key: 'bug', label: '🐞 不具合', titlePrefix: '[不具合]' },
    { key: 'request', label: '💡 要望', titlePrefix: '[要望]' },
    { key: 'material', label: '📖 教材の誤り', titlePrefix: '[教材]' }
  ];

  function detectBrowserFamily(ua) {
    var s = String(ua || '');
    if (/Edg\//i.test(s)) return 'Edge';
    if (/Firefox\//i.test(s)) return 'Firefox';
    if (/Chrome\//i.test(s) && !/Edg\//i.test(s)) return 'Chrome';
    if (/Safari\//i.test(s) && !/Chrome\//i.test(s)) return 'Safari';
    return 'Other';
  }

  function detectActiveScreen(doc) {
    if (!doc || !doc.querySelector) return 'home';
    var openDlgs = doc.querySelectorAll ? doc.querySelectorAll('dialog[open]') : [];
    for (var i = 0; i < openDlgs.length; i++) {
      var id = openDlgs[i] && openDlgs[i].id;
      if (id && id !== 'p147FeedbackDlg' && id !== 'dlgSettings') return id;
    }
    var activeSec = doc.querySelector('section.view.active, section[id^="view"]:not([hidden])');
    if (activeSec && activeSec.id) return activeSec.id;
    return 'viewHome';
  }

  function collectAutoMeta(doc, win) {
    var d = doc || (typeof document !== 'undefined' ? document : null);
    var w = win || global;
    var screenName = detectActiveScreen(d);
    var grade = '不明';
    try {
      var activeGradeBtn = d && d.querySelector ? d.querySelector('[data-grade].active, .p85-grade-btn.active') : null;
      if (activeGradeBtn) {
        var gAttr = activeGradeBtn.getAttribute('data-grade') || activeGradeBtn.textContent || '';
        var gm = String(gAttr).match(/[543]/);
        if (gm) grade = gm[0] + '級';
      }
      if (grade === '不明' && w.EigoFlowApp && w.EigoFlowApp.DATA && w.EigoFlowApp.DATA.targetGrade) {
        var tg = String(w.EigoFlowApp.DATA.targetGrade).match(/[543]/);
        if (tg) grade = tg[0] + '級';
      }
    } catch (_) {}

    var printNum = '不明';
    try {
      if (typeof w.p116GetDailyPrintStats === 'function') {
        var st = w.p116GetDailyPrintStats();
        if (st && typeof st.done === 'number') {
          printNum = '今日 ' + st.done + '/' + (st.goal || 5) + '枚';
        }
      }
    } catch (_) {}

    var version = String((w && w.EIGO_FLOW_VERSION) || 'unknown');
    var vw = (w && typeof w.innerWidth === 'number') ? w.innerWidth : 0;
    var vh = (w && typeof w.innerHeight === 'number') ? w.innerHeight : 0;
    var viewport = (vw && vh) ? (vw + 'x' + vh) : 'unknown';
    var ua = (w && w.navigator && w.navigator.userAgent) ? w.navigator.userAgent : '';
    var browser = detectBrowserFamily(ua);

    return {
      screen: screenName,
      grade: grade,
      printNum: printNum,
      version: version,
      viewport: viewport,
      browser: browser
    };
  }

  function getLastSentAt() {
    var t = memLastSentAt;
    try {
      if (typeof sessionStorage !== 'undefined') {
        var raw = Number(sessionStorage.getItem(COOLDOWN_KEY) || 0);
        if (raw > t) t = raw;
      }
    } catch (_) {}
    return t;
  }

  function markSentAt(now) {
    var ts = typeof now === 'number' ? now : Date.now();
    memLastSentAt = ts;
    try {
      if (!global.__EIGO_FLOW_READONLY__ && typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(COOLDOWN_KEY, String(ts));
      }
    } catch (_) {}
  }

  function validateReport(input) {
    var opts = input || {};
    var body = String(opts.body || '').trim();
    var now = typeof opts.now === 'number' ? opts.now : Date.now();
    var lastSentAt = typeof opts.lastSentAt === 'number' ? opts.lastSentAt : getLastSentAt();
    var screenshotBytes = Number(opts.screenshotBytes || 0);

    if (body.length < MIN_BODY_LEN) {
      return { ok: false, reason: '内容は' + MIN_BODY_LEN + '文字以上で入力してください。' };
    }
    if (body.length > MAX_BODY_LEN) {
      return { ok: false, reason: '内容は' + MAX_BODY_LEN + '文字以内にしてください（現在 ' + body.length + '文字）。' };
    }
    if (screenshotBytes > MAX_ENCODED_IMAGE_BYTES) {
      return { ok: false, reason: '画像サイズが大きすぎます（400KB以下にしてください）。' };
    }
    if (lastSentAt > 0 && (now - lastSentAt) < COOLDOWN_MS) {
      var waitSec = Math.ceil((COOLDOWN_MS - (now - lastSentAt)) / 1000);
      return { ok: false, reason: '連続送信を防ぐため、あと ' + waitSec + '秒ほど待ってから送信してください。' };
    }
    return { ok: true, reason: '' };
  }

  function getCategoryInfo(key) {
    for (var i = 0; i < CATEGORIES.length; i++) {
      if (CATEGORIES[i].key === key) return CATEGORIES[i];
    }
    return CATEGORIES[0];
  }

  function formatCopyText(payload) {
    var p = payload || {};
    var cat = getCategoryInfo(p.category);
    var m = p.meta || {};
    var lines = [
      cat.titlePrefix + ' Eigo Flow 報告',
      '',
      String(p.body || '').trim(),
      '',
      '--- 自動付帯情報（個人情報・学習記録なし） ---',
      '- 画面: ' + (m.screen || '不明'),
      '- 級: ' + (m.grade || '不明'),
      '- 今日のプリント: ' + (m.printNum || '不明'),
      '- アプリ版数: ' + (m.version || 'unknown'),
      '- 画面幅: ' + (m.viewport || 'unknown'),
      '- ブラウザ: ' + (m.browser || 'Other')
    ];
    if (p.hasScreenshot) lines.push('- スクリーンショット: 添付あり（手動投稿時は画像を貼り付けてください）');
    return lines.join('\n');
  }

  function getIssueRepo(win) {
    try {
      var explicit = win && typeof win.EIGO_FLOW_FEEDBACK_REPO === 'string' ? win.EIGO_FLOW_FEEDBACK_REPO.trim() : '';
      if (explicit && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(explicit)) return explicit;
    } catch (_) {}
    try {
      var saved = (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.getItem === 'function')
        ? String(localStorage.getItem('eigo_flow_sync_repo') || '').trim()
        : '';
      if (saved && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(saved)) return saved;
    } catch (_) {}
    return 'hirocast/eigo-flow-logs';
  }

  function buildIssueNewUrl(win, titleText, bodyText) {
    var base = 'https://github.com/' + getIssueRepo(win) + '/issues/new';
    if (!titleText && !bodyText) return base;
    return base + '?title=' + encodeURIComponent(String(titleText || '')) + '&body=' + encodeURIComponent(String(bodyText || ''));
  }

  function getEndpoint(doc, win) {
    var w = win || global;
    if (w && typeof w.EIGO_FLOW_FEEDBACK_ENDPOINT === 'string' && w.EIGO_FLOW_FEEDBACK_ENDPOINT.trim()) {
      return w.EIGO_FLOW_FEEDBACK_ENDPOINT.trim();
    }
    var d = doc || (typeof document !== 'undefined' ? document : null);
    var meta = d && d.querySelector ? d.querySelector('meta[name="eigo-flow-feedback-endpoint"]') : null;
    if (meta && meta.content && meta.content.trim()) return meta.content.trim();
    return '';
  }

  function compressScreenshotFile(file) {
    return new Promise(function (resolve, reject) {
      if (!file) { resolve({ dataUrl: '', bytes: 0 }); return; }
      if (!/^image\/(png|jpeg|webp)$/i.test(file.type || '')) {
        reject(new Error('PNG / JPEG / WebP 画像のみ添付できます。'));
        return;
      }
      if (file.size > MAX_RAW_IMAGE_BYTES) {
        reject(new Error('元画像が大きすぎます（5MB以下の画像を選んでください）。'));
        return;
      }
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('画像の読み込みに失敗しました。')); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error('画像ファイルとして読み込めませんでした。')); };
        img.onload = function () {
          try {
            var maxSide = 1280;
            var w = img.naturalWidth || img.width || 1;
            var h = img.naturalHeight || img.height || 1;
            var scale = Math.min(1, maxSide / Math.max(w, h));
            var cw = Math.max(1, Math.round(w * scale));
            var ch = Math.max(1, Math.round(h * scale));
            var cv = document.createElement('canvas');
            cv.width = cw;
            cv.height = ch;
            var ctx = cv.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, cw, ch);
            ctx.drawImage(img, 0, 0, cw, ch);
            var dataUrl = cv.toDataURL('image/jpeg', 0.78);
            if (dataUrl.length > MAX_ENCODED_IMAGE_BYTES) {
              dataUrl = cv.toDataURL('image/jpeg', 0.55);
            }
            if (dataUrl.length > MAX_ENCODED_IMAGE_BYTES) {
              reject(new Error('圧縮後も400KBを超えています。範囲を絞ったスクショをお試しください。'));
              return;
            }
            resolve({ dataUrl: dataUrl, bytes: dataUrl.length });
          } catch (_) {
            reject(new Error('画像の変換に失敗しました。'));
          }
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  }

  function buildDialog(doc) {
    var existing = doc.getElementById('p147FeedbackDlg');
    if (existing) return existing;

    var dlg = doc.createElement('dialog');
    dlg.id = 'p147FeedbackDlg';
    dlg.setAttribute('aria-labelledby', 'p147FeedbackTitle');
    dlg.style.cssText = 'max-width:560px;width:94vw;border-radius:16px;padding:0;border:1px solid var(--border,#cbd5e1);background:var(--surface,#fff);';
    dlg.innerHTML =
      '<div class="dlg-head" style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid var(--border,#e2e8f0);">' +
        '<h2 id="p147FeedbackTitle" style="margin:0;font-size:1rem;">💬 不具合・要望を送る</h2>' +
        '<button type="button" class="btn sm" id="p147CloseTop" aria-label="閉じる">×</button>' +
      '</div>' +
      '<div class="dlg-body" style="padding:14px 16px 18px;">' +
        '<div id="p147StepInput">' +
          '<p class="sub" style="margin:0 0 10px;font-size:0.78rem;line-height:1.5;">気づいた不具合や改善要望を送れます。学習記録や個人情報は送信されません。</p>' +
          '<div class="row" id="p147CatRow" style="gap:6px;flex-wrap:wrap;margin-bottom:10px;"></div>' +
          '<label for="p147Body" style="display:block;font-size:0.8rem;font-weight:800;margin-bottom:4px;">内容（5〜1000文字）</label>' +
          '<textarea id="p147Body" rows="4" maxlength="1000" placeholder="例：〇〇の画面でボタンが重なっていました" style="width:100%;box-sizing:border-box;padding:8px 10px;border-radius:10px;border:1.5px solid var(--border,#cbd5e1);font-size:0.88rem;line-height:1.5;"></textarea>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;font-size:0.74rem;color:#64748b;margin:4px 0 10px;">' +
            '<span>※ 氏名やメールアドレスは書かないでください</span>' +
            '<span id="p147CharCnt">0 / 1000</span>' +
          '</div>' +
          '<div style="margin-bottom:10px;padding:8px 10px;border-radius:10px;background:#f8fafc;border:1px solid var(--border,#e2e8f0);">' +
            '<label for="p147File" style="display:block;font-size:0.78rem;font-weight:800;margin-bottom:4px;">📷 スクリーンショット添付（任意・PNG/JPEG/WebP）</label>' +
            '<input type="file" id="p147File" accept="image/png,image/jpeg,image/webp" style="font-size:0.78rem;max-width:100%;">' +
            '<div id="p147ImgPreviewWrap" hidden style="margin-top:8px;display:flex;align-items:center;gap:8px;">' +
              '<img id="p147ImgPreview" alt="添付プレビュー" style="max-height:72px;max-width:120px;border-radius:6px;border:1px solid #cbd5e1;">' +
              '<span id="p147ImgInfo" style="font-size:0.72rem;color:#475569;"></span>' +
              '<button type="button" class="btn xs" id="p147ImgClear">外す</button>' +
            '</div>' +
          '</div>' +
          '<div id="p147MetaBox" style="margin-bottom:10px;padding:8px 10px;border-radius:10px;background:#f0f9ff;border:1px solid #bae6fd;font-size:0.74rem;color:#0369a1;line-height:1.5;"></div>' +
          '<div id="p147ErrBox" role="alert" hidden style="margin-bottom:8px;padding:8px 10px;border-radius:8px;background:#fef2f2;border:1px solid #fca5a5;color:#b91c1c;font-size:0.78rem;font-weight:700;"></div>' +
          '<div class="row" style="justify-content:flex-end;gap:8px;">' +
            '<button type="button" class="btn sm soft" id="p147Cancel">閉じる</button>' +
            '<button type="button" class="btn sm primary" id="p147GoConfirm">送信内容を確認する →</button>' +
          '</div>' +
        '</div>' +
        '<div id="p147StepConfirm" hidden>' +
          '<div style="font-weight:800;font-size:0.86rem;margin-bottom:6px;">送信前の確認</div>' +
          '<pre id="p147ConfirmPreview" style="white-space:pre-wrap;word-break:break-word;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:10px;font-size:0.78rem;line-height:1.5;max-height:220px;overflow:auto;margin:0 0 10px;"></pre>' +
          '<div id="p147ConfirmImgNote" style="font-size:0.76rem;color:#475569;margin-bottom:10px;"></div>' +
          '<div class="row" style="justify-content:flex-end;gap:8px;">' +
            '<button type="button" class="btn sm soft" id="p147BackEdit">← 修正する</button>' +
            '<button type="button" class="btn sm primary" id="p147SendNow">📤 送信する</button>' +
          '</div>' +
        '</div>' +
        '<div id="p147StepResult" hidden>' +
          '<div id="p147ResultMsg" role="status" aria-live="polite" style="padding:10px 12px;border-radius:10px;font-size:0.84rem;line-height:1.55;margin-bottom:10px;"></div>' +
          '<div id="p147FallbackWrap" hidden style="margin-bottom:10px;">' +
            '<div class="row" style="gap:8px;flex-wrap:wrap;">' +
              '<button type="button" class="btn sm primary" id="p147CopyBtn">📋 報告文をコピー</button>' +
              '<a id="p147GhLink" class="btn sm soft" target="_blank" rel="noopener noreferrer" href="https://github.com/hirocast/eigo-flow-logs/issues/new">GitHubで開く ↗</a>' +
            '</div>' +
            '<div id="p147CopyStatus" style="font-size:0.74rem;color:#15803d;font-weight:700;margin-top:6px;"></div>' +
          '</div>' +
          '<div class="row" style="justify-content:flex-end;">' +
            '<button type="button" class="btn sm soft" id="p147DoneClose">閉じる</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    doc.body.appendChild(dlg);
    return dlg;
  }

  function openFeedbackDialog() {
    if (typeof document === 'undefined') return;
    var doc = document;
    var meta = collectAutoMeta(doc, global);
    var dlg = buildDialog(doc);

    var state = {
      category: 'bug',
      screenshotDataUrl: '',
      screenshotBytes: 0,
      lastCopyText: ''
    };

    var stepInput = doc.getElementById('p147StepInput');
    var stepConfirm = doc.getElementById('p147StepConfirm');
    var stepResult = doc.getElementById('p147StepResult');
    var catRow = doc.getElementById('p147CatRow');
    var bodyEl = doc.getElementById('p147Body');
    var charCnt = doc.getElementById('p147CharCnt');
    var fileEl = doc.getElementById('p147File');
    var previewWrap = doc.getElementById('p147ImgPreviewWrap');
    var previewImg = doc.getElementById('p147ImgPreview');
    var imgInfo = doc.getElementById('p147ImgInfo');
    var metaBox = doc.getElementById('p147MetaBox');
    var errBox = doc.getElementById('p147ErrBox');

    function showErr(msg) {
      if (!msg) { errBox.hidden = true; errBox.textContent = ''; return; }
      errBox.textContent = msg;
      errBox.hidden = false;
    }

    function renderCats() {
      catRow.innerHTML = '';
      CATEGORIES.forEach(function (c) {
        var b = doc.createElement('button');
        b.type = 'button';
        b.className = 'btn xs' + (state.category === c.key ? ' primary' : ' soft');
        b.textContent = c.label;
        b.onclick = function () { state.category = c.key; renderCats(); };
        catRow.appendChild(b);
      });
    }

    function resetForm() {
      state.category = 'bug';
      state.screenshotDataUrl = '';
      state.screenshotBytes = 0;
      bodyEl.value = '';
      charCnt.textContent = '0 / ' + MAX_BODY_LEN;
      fileEl.value = '';
      previewWrap.hidden = true;
      showErr('');
      stepInput.hidden = false;
      stepConfirm.hidden = true;
      stepResult.hidden = true;
      metaBox.textContent = '自動付帯（非個人情報）: 画面=' + meta.screen + ' / 級=' + meta.grade + ' / ' + meta.printNum + ' / 版数=' + meta.version + ' / 画面幅=' + meta.viewport + ' / ブラウザ=' + meta.browser;
      renderCats();
    }

    resetForm();

    bodyEl.oninput = function () {
      charCnt.textContent = String(bodyEl.value || '').length + ' / ' + MAX_BODY_LEN;
      showErr('');
    };

    fileEl.onchange = function () {
      var f = fileEl.files && fileEl.files[0];
      showErr('');
      if (!f) {
        state.screenshotDataUrl = '';
        state.screenshotBytes = 0;
        previewWrap.hidden = true;
        return;
      }
      compressScreenshotFile(f).then(function (res) {
        state.screenshotDataUrl = res.dataUrl;
        state.screenshotBytes = res.bytes;
        previewImg.src = res.dataUrl;
        imgInfo.textContent = Math.round(res.bytes / 1024) + ' KB';
        previewWrap.hidden = false;
      }).catch(function (err) {
        state.screenshotDataUrl = '';
        state.screenshotBytes = 0;
        fileEl.value = '';
        previewWrap.hidden = true;
        showErr(err && err.message ? err.message : '画像の処理に失敗しました。');
      });
    };

    doc.getElementById('p147ImgClear').onclick = function () {
      state.screenshotDataUrl = '';
      state.screenshotBytes = 0;
      fileEl.value = '';
      previewWrap.hidden = true;
    };

    function closeDlg() {
      if (typeof dlg.close === 'function' && dlg.open) dlg.close();
    }
    doc.getElementById('p147CloseTop').onclick = closeDlg;
    doc.getElementById('p147Cancel').onclick = closeDlg;
    doc.getElementById('p147DoneClose').onclick = closeDlg;

    doc.getElementById('p147GoConfirm').onclick = function () {
      var v = validateReport({
        category: state.category,
        body: bodyEl.value,
        screenshotBytes: state.screenshotBytes
      });
      if (!v.ok) { showErr(v.reason); return; }
      showErr('');
      state.lastCopyText = formatCopyText({
        category: state.category,
        body: bodyEl.value,
        meta: meta,
        hasScreenshot: !!state.screenshotDataUrl
      });
      doc.getElementById('p147ConfirmPreview').textContent = state.lastCopyText;
      doc.getElementById('p147ConfirmImgNote').textContent = state.screenshotDataUrl
        ? '📷 スクリーンショット添付あり（' + Math.round(state.screenshotBytes / 1024) + ' KB）'
        : '📷 スクリーンショット添付なし';
      stepInput.hidden = true;
      stepConfirm.hidden = false;
    };

    doc.getElementById('p147BackEdit').onclick = function () {
      stepConfirm.hidden = true;
      stepInput.hidden = false;
    };

    function showResult(ok, msg, showFallback) {
      stepConfirm.hidden = true;
      stepResult.hidden = false;
      var box = doc.getElementById('p147ResultMsg');
      box.style.background = ok ? '#ecfdf5' : '#fffbeb';
      box.style.border = ok ? '1px solid #6ee7b7' : '1px solid #fcd34d';
      box.style.color = ok ? '#065f46' : '#92400e';
      box.textContent = msg;
      var fb = doc.getElementById('p147FallbackWrap');
      fb.hidden = !showFallback;
      if (showFallback) {
        var cat = getCategoryInfo(state.category);
        var ghUrl = buildIssueNewUrl(
          global,
          cat.titlePrefix + ' ' + String(bodyEl.value || '').trim().slice(0, 40),
          state.lastCopyText
        );
        doc.getElementById('p147GhLink').href = ghUrl;
        doc.getElementById('p147CopyStatus').textContent = '';
      }
    }

    doc.getElementById('p147CopyBtn').onclick = function () {
      var st = doc.getElementById('p147CopyStatus');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(state.lastCopyText).then(function () {
          st.textContent = '✅ コピーしました！';
        }).catch(function () {
          st.textContent = 'コピーに失敗しました。上の確認画面から手動で選択してください。';
        });
      } else {
        st.textContent = 'このブラウザでは自動コピー非対応です。';
      }
    };

    doc.getElementById('p147SendNow').onclick = function () {
      var endpoint = getEndpoint(doc, global);
      if (!endpoint) {
        showResult(
          false,
          '「GitHubで開く ↗」から報告画面（タイトル・本文自動入力済み）を開けます。うまく開けない場合は「報告文をコピー」して貼り付けて送ってください。',
          true
        );
        return;
      }
      var sendBtn = doc.getElementById('p147SendNow');
      sendBtn.disabled = true;
      sendBtn.textContent = '送信中...';
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: state.category,
          body: String(bodyEl.value || '').trim(),
          screenshotDataUrl: state.screenshotDataUrl || '',
          meta: meta
        })
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          return { ok: r.ok, status: r.status, data: j };
        });
      }).then(function (res) {
        sendBtn.disabled = false;
        sendBtn.textContent = '📤 送信する';
        if (res.ok && res.data && res.data.ok !== false) {
          markSentAt(Date.now());
          var numText = res.data.issueNumber ? '（#' + res.data.issueNumber + '）' : '';
          showResult(true, '✅ 送信しました' + numText + '！ご報告ありがとうございます。', false);
        } else {
          var errMsg = (res.data && res.data.error) ? String(res.data.error) : ('送信に失敗しました（HTTP ' + res.status + '）');
          showResult(false, '⚠️ ' + errMsg + '。下のボタンから報告文をコピーできます。', true);
        }
      }).catch(function () {
        sendBtn.disabled = false;
        sendBtn.textContent = '📤 送信する';
        showResult(false, '⚠️ 通信エラーで送信できませんでした。下のボタンから報告文をコピーできます。', true);
      });
    };

    if (typeof dlg.showModal === 'function') {
      if (!dlg.open) dlg.showModal();
    } else {
      dlg.setAttribute('open', 'open');
    }
  }

  function wireSettingsEntry() {
    if (typeof document === 'undefined') return;
    ['btnOpenFeedbackReport', 'navFeedback'].forEach(function (btnId) {
      var btn = document.getElementById(btnId);
      if (btn && !btn.dataset.p147Bound) {
        btn.dataset.p147Bound = '1';
        btn.addEventListener('click', function () {
          openFeedbackDialog();
        });
      }
    });
  }

  global.EigoFlowFeedbackReport = {
    open: openFeedbackDialog,
    collectAutoMeta: collectAutoMeta,
    validateReport: validateReport,
    formatCopyText: formatCopyText,
    getEndpoint: getEndpoint,
    CATEGORIES: CATEGORIES,
    MAX_BODY_LEN: MAX_BODY_LEN,
    MIN_BODY_LEN: MIN_BODY_LEN,
    MAX_ENCODED_IMAGE_BYTES: MAX_ENCODED_IMAGE_BYTES,
    COOLDOWN_MS: COOLDOWN_MS
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', wireSettingsEntry);
    } else {
      wireSettingsEntry();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
