import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const promoPath = path.join(root, 'js', 'kumon/kumon-promotion.js');

const promoSrc = fs.readFileSync(promoPath, 'utf8');

assert.ok(!/\b(confirm|alert)\s*\(/.test(promoSrc), 'kumon-promotion.js must not call confirm/alert');

// Minimal mock DOM for testing refineHomeScreen()
class MockEl {
  constructor(tag, cls = '', id = '', text = '') {
    this.tagName = tag.toUpperCase();
    this.id = id;
    this.className = cls;
    this._text = text;
    this.children = [];
    this.parentNode = null;
    this.hidden = false;
    this.dataset = {};
    this.style = { cssText: '' };
    this.attributes = {};
    this.listeners = {};
    this.classList = {
      contains: (c) => this.className.split(/\s+/).includes(c),
      add: (c) => { if (!this.classList.contains(c)) this.className = (this.className + ' ' + c).trim(); }
    };
  }
  get textContent() {
    if (this.children.length === 0) return this._text;
    return this._text + this.children.map((c) => c.textContent).join(' ');
  }
  set textContent(v) {
    this._text = String(v == null ? '' : v);
    this.children = [];
  }
  appendChild(child) {
    if (child.parentNode) {
      const idx = child.parentNode.children.indexOf(child);
      if (idx >= 0) child.parentNode.children.splice(idx, 1);
    }
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  replaceChild(fresh, old) {
    const idx = this.children.indexOf(old);
    if (idx >= 0) {
      old.parentNode = null;
      fresh.parentNode = this;
      this.children[idx] = fresh;
    }
    return old;
  }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  addEventListener(ev, fn) { this.listeners[ev] = fn; }
  click() { if (this.listeners.click) this.listeners.click(); }
  _walk(out = []) {
    for (const c of this.children) {
      out.push(c);
      c._walk(out);
    }
    return out;
  }
  _matches(sel) {
    const parts = sel.trim().split(/\s+/);
    const last = parts[parts.length - 1];
    if (last.startsWith('#')) return this.id === last.slice(1);
    if (last.startsWith('.')) {
      const classes = last.slice(1).split('.');
      return classes.every((c) => this.classList.contains(c));
    }
    if (last.startsWith('[data-k19-open-grade="1"]')) return this.attributes['data-k19-open-grade'] === '1';
    return this.tagName.toLowerCase() === last.toLowerCase();
  }
  querySelectorAll(selector) {
    const sels = selector.split(',').map((s) => s.trim());
    return this._walk().filter((el) => sels.some((s) => el._matches(s)));
  }
  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null;
  }
}

const storage = new Map();
const byId = new Map();

const hdrSilentBtn = new MockEl('button', '', 'hdrSilentBtn', 'いま：声あり');
const welcomeBar = new MockEl('div', 'p9-welcome-bar', 'p9WelcomeBar', '精密レベル診断（12問）');
const startDiagBtn = new MockEl('button', '', 'btnP9StartDiag', '🎯 精密レベル診断（12問）');
welcomeBar.appendChild(startDiagBtn);

const sprintCard = new MockEl('div', 'p50-sprint-card', 'p50SprintCard');
const topStrip = new MockEl('div', 'p85-top-strip');
const dupModeSeg = new MockEl('div', 'p70-mode-seg', '', '声あり 声なし');
topStrip.appendChild(dupModeSeg);
sprintCard.appendChild(topStrip);

const heroCard = new MockEl('div', 'p85-hero-card', '', '📚 今日のプリント束（2/5枚 完了 — 次は 3枚目・押すだけ！）');
sprintCard.appendChild(heroCard);

const growthCard = new MockEl('div', 'p67-growth-card');
const pillsRow = new MockEl('div', 'p67-growth-pills');
const todayPill = new MockEl('span', 'p67-g-pill', '', '🎉 今日の目標クリア！（15/15問）');
const weakPill = new MockEl('span', 'p67-g-pill', '', '✨ 苦手克服 0問');
pillsRow.appendChild(todayPill);
pillsRow.appendChild(weakPill);
growthCard.appendChild(pillsRow);

const masteryBars = new MockEl('div', 'p67-mastery-bars', '', '3級 完全理解 4% (12/267)');
growthCard.appendChild(masteryBars);

const roadmapBox = new MockEl('div', 'p100-roadmap', '', '📅 2027/1/15本番まであと 32日 | 残り 401問');
const fsrsBox = new MockEl('div', 'p106-fsrs', '', '🧠 FSRS記憶定着ダッシュボード（全12件追跡中）');
const extraBtns = new MockEl('div', 'between', '', '📚 ストーリー多読（対訳＆音声） 🧠 コアイメージ図鑑');
growthCard.appendChild(roadmapBox);
growthCard.appendChild(fsrsBox);
growthCard.appendChild(extraBtns);
sprintCard.appendChild(growthCard);

[hdrSilentBtn, welcomeBar, startDiagBtn, sprintCard].forEach((el) => byId.set(el.id, el));

const mockDoc = {
  readyState: 'complete',
  body: new MockEl('body'),
  getElementById: (id) => byId.get(id) || null,
  createElement: (tag) => new MockEl(tag),
  addEventListener() {}
};

const mockWindow = {
  document: mockDoc,
  localStorage: {
    getItem: (k) => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: (k) => storage.delete(k)
  }
};
mockWindow.window = mockWindow;
mockWindow.globalThis = mockWindow;

const sandbox = {
  window: mockWindow,
  globalThis: mockWindow,
  document: mockDoc,
  localStorage: mockWindow.localStorage,
  Date, Math, JSON, Object, Array, String, Number, Boolean, RegExp, Error, console, setTimeout, clearTimeout
};

vm.runInNewContext(promoSrc, sandbox, { filename: 'js/kumon/kumon-promotion.js' });

const KP = mockWindow.EigoFlowKumonPromotion;
assert.ok(KP, 'EigoFlowKumonPromotion must be loaded');

// 1. Backward compatibility with existing Phase 123 check.mjs assertion
const stCompat = KP.computeGradeAheadStatus(6, { '5': 8, '4': 8 }, { '5': { passed: true } });
assert.equal(stCompat.yearsAhead, 1);
assert.equal(stCompat.nextExam.grade, '4');
assert.equal(stCompat.nextExam.readyForExam, true);

// 2. Unregistered grade must NEVER show "0学年先相当"
const stEmpty = KP.computeGradeAheadStatus(6, {}, {});
const htmlUnreg = KP.buildGradeAheadBadgeHtml(stEmpty, '3');
assert.ok(!htmlUnreg.includes('0学年先相当'), 'Unregistered grade must not display 0学年先相当');
assert.ok(htmlUnreg.includes('学年を設定すると先取り度を表示'), 'Should offer opt-in grade registration');

// 3. Registered 小4 ('4') challenging Grade 3 (schoolYear 9) => "+5学年先取りにチャレンジ中！"
KP.setSavedLearnerGrade('4');
const stG4 = KP.computeGradeAheadStatus(6, {}, {});
const htmlG4Challenge = KP.buildGradeAheadBadgeHtml(stG4, '3');
assert.ok(htmlG4Challenge.includes('小4で ＋5学年先取りにチャレンジ中'), `Expected +5 challenge, got: ${htmlG4Challenge}`);

// 4. Registered 小4 ('4') who passed Grade 5 (schoolYear 7) => "+3学年先取り達成！"
const stG4Passed = KP.computeGradeAheadStatus(6, { '5': 8 }, { '5': { passed: true } });
const htmlG4Passed = KP.buildGradeAheadBadgeHtml(stG4Passed, '4');
assert.ok(htmlG4Passed.includes('小4で ＋3学年先取り達成'), `Expected +3 achieved, got: ${htmlG4Passed}`);

// 5. Registered 'adult' => no 学年先 wording
KP.setSavedLearnerGrade('adult');
const htmlAdult = KP.buildGradeAheadBadgeHtml(stEmpty, '3');
assert.ok(!htmlAdult.includes('学年先'), 'Adult learner should not see school-year ahead label');

// 6. Home UX Refiner: unified print-stack quota, duplicate mode hidden, welcome bar hidden, details folded
assert.ok(mockWindow.EigoFlowHomeUx && typeof mockWindow.EigoFlowHomeUx.refineHomeScreen === 'function');
mockWindow.EigoFlowHomeUx.refineHomeScreen();

assert.equal(todayPill.textContent, '📚 今日のプリント 2/5枚', 'Daily quota pill must unify to print-stack count');
assert.equal(dupModeSeg.hidden, true, 'Duplicate voice/silent toggle should be hidden when header toggle exists');
assert.equal(welcomeBar.hidden, true, 'Welcome diagnostic banner should auto-collapse after learner starts');

const folded = growthCard.querySelector('.p138-home-details');
assert.ok(folded, 'Heavy secondary widgets should be folded into .p138-home-details');
assert.ok(folded.textContent.includes('FSRS記憶定着ダッシュボード'), 'FSRS dashboard should be inside closed details');
assert.ok(folded.textContent.includes('ストーリー多読'), 'Extra buttons should be inside closed details');
assert.ok(folded.textContent.includes('精密レベル診断（12問）を受ける'), 'Re-open diagnostic button should be preserved inside details');

console.log('PASS: phase-138-home-ux-grade-age (opt-in grade/age ahead badge, unified 5-print quota, home declutter)');
