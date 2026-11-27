// =============================================================
// DOM 界面控制 (UI)
// 加载 / 开屏 / 菜单 / 选关 / HUD / 各类面板 / 分享 / 新手教学
// =============================================================
import { LEVELS } from '../../config/levels.js';
import { GAME_CONFIG } from '../../config/game.config.js';
import { t, tList, getLang, applyDom } from '../core/i18n.js';
import { loadSave, saveSave, totalStars, resetProgress, recordResult } from '../core/save.js';
import { SHARE_TARGETS, doShare, generateCard, copyLink, downloadCard, SHARE_URL } from '../core/share.js';
import { Audio } from '../core/audio.js';
import { getFoodSprite } from '../art/food.js';
import { drawCard } from '../art/card.js';
import { clamp, TAU, rgba } from '../art/palette.js';
import { lin, rad, roundRect, stroke, speckle } from '../art/shapes.js';

const SVG = (body, cls = '') =>
  `<svg viewBox="0 0 24 24" class="${cls}" aria-hidden="true">${body}</svg>`;

const ICONS = {
  crown: SVG('<path d="M3 18l1.6-9 4.1 3.2L12 5.5l3.3 6.7L19.4 9 21 18z" fill="currentColor"/><path d="M3 19.5h18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
  star: SVG('<path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.4-5.8-3-5.8 3 1.1-6.4L2.6 9.4l6.5-.9z" fill="currentColor"/>'),
  starOutline: SVG('<path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.4-5.8-3-5.8 3 1.1-6.4L2.6 9.4l6.5-.9z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>'),
  hand: SVG('<path d="M9 11V5.5a1.5 1.5 0 013 0V11m0-1.5V4a1.5 1.5 0 013 0v7m0-1.5V6a1.5 1.5 0 013 0v7.5c0 5-2.5 8-7 8-3 0-4.6-1.6-6.2-4.2L6 13.5c-.8-1.3.9-2.7 2-1.6L9 13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>'),
  clock: SVG('<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'),
  pause: SVG('<rect x="6" y="5" width="4" height="14" rx="1.5" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1.5" fill="currentColor"/>'),
  sound: SVG('<path d="M4 9.5h3.5L12 6v12L7.5 14.5H4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 010 7M18 6a8.5 8.5 0 010 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'),
  mute: SVG('<path d="M4 9.5h3.5L12 6v12L7.5 14.5H4z" fill="currentColor"/><path d="M16 9.5l5 5m0-5l-5 5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>'),
  bulb: SVG('<path d="M12 3a6 6 0 00-3.5 10.9c.5.4.8 1 .8 1.6V17h5.4v-1.5c0-.6.3-1.2.8-1.6A6 6 0 0012 3z" fill="currentColor"/><path d="M9.6 19.5h4.8M10.4 21.5h3.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'),
  shuffle: SVG('<path d="M3 7h3.2c1.4 0 2.6.7 3.4 1.9l4.8 6.2c.8 1.2 2 1.9 3.4 1.9H21M3 17h3.2c1.4 0 2.6-.7 3.4-1.9l1-1.3M14 9.2l1-1.3C15.8 6.7 17 6 18.4 6H21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M18.5 3.5L21 6l-2.5 2.5M18.5 13.5L21 16l-2.5 2.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>'),
  lock: SVG('<rect x="5" y="10" width="14" height="10" rx="3" fill="currentColor"/><path d="M8.5 10V7.5a3.5 3.5 0 017 0V10" fill="none" stroke="currentColor" stroke-width="2"/>'),
  back: SVG('<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'),
  close: SVG('<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'),
  heart: SVG('<path d="M12 20s-7-4.3-7-9.2A4.3 4.3 0 0112 7a4.3 4.3 0 017 3.8C19 15.7 12 20 12 20z" fill="currentColor"/>'),
  trophy: SVG('<path d="M7 4h10v3a5 5 0 01-10 0z" fill="currentColor"/><path d="M7 5H4v1.5A3.5 3.5 0 007.5 10M17 5h3v1.5A3.5 3.5 0 0116.5 10" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M10.5 11.5h3V15h2.5v3h-8v-3h2.5z" fill="currentColor"/>'),
};

// -------------------------------------------------------------
// 教学演示台：实木托盘 + 内嵌毛毡 + 缝线 + 黄铜铆钉 + 顶部聚光 + 浮尘
// 目的：让教学区是"一张真实的餐桌托盘"，而不是一块纯色背景板
// -------------------------------------------------------------
function drawTutStage(ctx, W, H, T) {
  const fh = H - 18;
  const fw = Math.min(W - 18, fh * 1.36);
  const fx = (W - fw) / 2, fy = (H - fh) / 2;
  const rim = 11;                       // 木框厚度
  const ix = fx + rim, iy = fy + rim;
  const iw = fw - rim * 2, ih = fh - rim * 2;
  const cx = ix + iw / 2, cy = iy + ih / 2;

  // ---- 托盘底部环境光（让托盘从面板上"浮"起来）----
  ctx.save();
  ctx.fillStyle = rad(ctx, W / 2, H / 2, 10, W / 2, H / 2, Math.max(W, H) * 0.62, [
    [0, 'rgba(255,214,150,.20)'], [0.55, 'rgba(206,148,88,.08)'], [1, 'rgba(120,70,30,0)'],
  ]);
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // ---- 木框（投影 + 渐变 + 高光边）----
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 7;
  roundRect(ctx, fx, fy, fw, fh, 19);
  ctx.fillStyle = lin(ctx, 0, fy, 0, fy + fh, [
    [0, '#C68F52'], [0.26, '#A06A38'], [0.68, '#82522A'], [1, '#5E3A1B'],
  ]);
  ctx.fill();
  ctx.restore();

  // ---- 木纹（波浪细线，仅裁在木框内）----
  ctx.save();
  roundRect(ctx, fx, fy, fw, fh, 19);
  ctx.clip();
  const rows = 12;
  for (let i = 0; i < rows; i++) {
    const yy = fy + (fh / rows) * i + 3;
    ctx.beginPath();
    ctx.moveTo(fx - 4, yy);
    for (let sx = 0; sx <= fw + 8; sx += 14) {
      ctx.lineTo(fx + sx, yy + Math.sin(sx * 0.055 + i * 1.7) * 1.5);
    }
    stroke(ctx, rgba('#3E240F', 0.09 + (i % 3) * 0.035), 1 + (i % 2) * 0.7);
  }
  // 顶部受光 / 底部压暗
  roundRect(ctx, fx, fy, fw, fh, 19);
  ctx.fillStyle = lin(ctx, 0, fy, 0, fy + fh, [
    [0, 'rgba(255,232,192,.34)'], [0.34, 'rgba(255,232,192,0)'],
    [0.72, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.34)'],
  ]);
  ctx.fill();
  ctx.restore();

  // ---- 毛毡内胆 ----
  ctx.save();
  roundRect(ctx, ix, iy, iw, ih, 13);
  ctx.fillStyle = rad(ctx, cx, cy - ih * 0.28, 6, cx, cy, Math.max(iw, ih) * 0.8, [
    [0, '#3A8375'], [0.42, '#235C52'], [0.82, '#143A33'], [1, '#0C2620'],
  ]);
  ctx.fill();
  // 毛毡纤维颗粒
  speckle(ctx, cx, cy, iw / 2 - 4, ih / 2 - 4, 90, '#9FE3CE', 27, 1, 0.09);
  speckle(ctx, cx, cy, iw / 2 - 4, ih / 2 - 4, 46, '#05150F', 91, 1.3, 0.12);
  // 顶部聚光（从灯罩落下的暖光）
  roundRect(ctx, ix, iy, iw, ih, 13);
  ctx.fillStyle = rad(ctx, cx, iy + ih * 0.06, 4, cx, iy + ih * 0.06, ih * 0.95, [
    [0, 'rgba(255,226,170,.30)'], [0.42, 'rgba(255,206,140,.10)'], [1, 'rgba(255,190,120,0)'],
  ]);
  ctx.fill();
  // 内圈阴影，制造凹陷
  roundRect(ctx, ix, iy, iw, ih, 13);
  stroke(ctx, 'rgba(0,0,0,.42)', 3.2);
  // 虚线缝线
  ctx.setLineDash([5, 4.5]);
  roundRect(ctx, ix + 7, iy + 7, iw - 14, ih - 14, 9);
  stroke(ctx, 'rgba(255,236,204,.30)', 1.4);
  ctx.setLineDash([]);
  ctx.restore();

  // ---- 四角黄铜铆钉 ----
  const stud = (sx, sy) => {
    ctx.save();
    roundRect(ctx, sx - 4.5, sy - 4.5, 9, 9, 3.5);
    rad(ctx, sx - 1.6, sy - 1.8, 0.5, sx, sy, 6, [
      [0, '#FFE9B4'], [0.45, '#D8A85C'], [1, '#8A5A24'],
    ]);
    ctx.fill();
    stroke(ctx, 'rgba(70,40,12,.5)', 1);
    ctx.restore();
  };
  stud(fx + rim * 0.52, fy + rim * 0.52);
  stud(fx + fw - rim * 0.52, fy + rim * 0.52);
  stud(fx + rim * 0.52, fy + fh - rim * 0.52);
  stud(fx + fw - rim * 0.52, fy + fh - rim * 0.52);

  // ---- 缓慢上升的浮尘（呼吸感，不只靠卡片动）----
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const ph = (T * 0.12 + i * 0.143) % 1;
    const px = ix + iw * (0.10 + ((i * 37) % 80) / 100) + Math.sin(T * 0.7 + i) * 6;
    const py = iy + ih - ph * ih;
    const a = Math.sin(ph * Math.PI) * 0.5;
    ctx.beginPath();
    ctx.arc(px, py, 1.3 + (i % 3) * 0.5, 0, TAU);
    ctx.fillStyle = `rgba(255,236,196,${a.toFixed(3)})`;
    ctx.fill();
  }
  ctx.restore();

  return { ix, iy, iw, ih, cx, cy };
}

function starRow(n, total = 3, cls = '') {
  let s = '';
  for (let i = 0; i < total; i++) {
    s += `<span class="${i < n ? 'on' : 'off'} ${cls}">${i < n ? ICONS.star : ICONS.starOutline}</span>`;
  }
  return s;
}
function starSvgList(n, total = 3, animate = false) {
  let s = '';
  for (let i = 0; i < total; i++) {
    const on = i < n;
    s += `<span class="${on ? 'star-on' : 'star-off'} ${animate && on ? 'pop' : ''}" style="animation-delay:${i * 0.16}s;display:inline-flex">${on ? ICONS.star : ICONS.starOutline}</span>`;
  }
  return s;
}

function fmtTime(sec) {
  if (sec == null) return '0:00';
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// 生成锯齿圆形路径（徽章外圈）
function scallopPath(cx, cy, R, spikes = 26) {
  let d = '';
  for (let i = 0; i < spikes * 2; i++) {
    const a = (Math.PI * i) / spikes - Math.PI / 2;
    const r = i % 2 === 0 ? R : R * 0.89;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    d += (i === 0 ? 'M' : 'L') + x.toFixed(2) + ' ' + y.toFixed(2) + ' ';
  }
  return d + 'Z';
}

export class UI {
  constructor(handlers = {}) {
    this.h = handlers;
    this.modal = null;
    this.tut = null;
    this.lastHud = {};
    this.toastTimer = null;
    this.loadTipTimer = null;
    this.screens = {};
    this.els = {};
  }

  init() {
    const $ = (id) => document.getElementById(id);
    this.els = {
      loading: $('loadingScreen'), splash: $('splashScreen'), menu: $('menuScreen'),
      levels: $('levelScreen'), game: $('gameScreen'),
      loadBar: $('loadBar'), loadPct: $('loadPct'), loadTip: $('loadTip'), loadSub: $('loadSub'),
      loadFoods: $('loadFoods'), splashFill: $('splashFill'), splashPct: $('splashPct'),
      splashEnter: $('splashEnter'), splashUrl: $('splashUrl'), splashHealth: $('splashHealth'),
      levelGrid: $('levelGrid'), hudTop: $('hudTop'), hudBottom: $('hudBottom'), hudBoss: $('hudBoss'),
      modalRoot: $('modalRoot'), toastRoot: $('toastRoot'), tutorialRoot: $('tutorialRoot'),
      statStars: $('statStars'), statBest: $('statBest'),
      menuSub: $('menuSub'), menuTag: $('menuTag'),
    };
    this.screens = {
      loading: this.els.loading, splash: this.els.splash,
      menu: this.els.menu, levels: this.els.levels, game: this.els.game,
    };

    // 徽章锯齿路径
    const p1 = document.getElementById('emblemScallop');
    const p2 = document.getElementById('brandScallop');
    if (p1) p1.setAttribute('d', scallopPath(60, 60, 56));
    if (p2) p2.setAttribute('d', scallopPath(60, 60, 56));

    // 加载页食物
    const foods = ['pizza', 'donut', 'strawberry', 'cookie', 'cupcake'];
    this.els.loadFoods.innerHTML = '';
    foods.forEach((id) => {
      const cv = document.createElement('canvas');
      cv.width = 128; cv.height = 128;
      const ctx = cv.getContext('2d');
      ctx.drawImage(getFoodSprite(id, 128), 0, 0);
      this.els.loadFoods.appendChild(cv);
    });

    // 文案填充（静态节点走 data-i18n，其余在此覆盖）
    applyDom();
    this.els.menuSub.textContent = t('brand.tag');
    this.els.menuTag.textContent = t('menu.tagline');
    this.els.splashUrl.textContent = t('brand.site');
    this.els.splashHealth.textContent = t('splash.health');
    this.els.splashEnter.textContent = t('splash.enter');
    const h2 = document.querySelector('#splashHealthTitle');
    if (h2) h2.textContent = getLang() === 'zh' ? '健康游戏忠告' : 'Healthy Gaming';

    // 按钮绑定
    const on = (id, fn) => { const el = $(id); if (el) el.addEventListener('click', fn); };
    on('btnPlay', () => { Audio.play('click'); this.h.onPlay && this.h.onPlay(); });
    on('btnLevels', () => { Audio.play('click'); this.h.onLevels && this.h.onLevels(); });
    on('btnHowTo', () => { Audio.play('click'); this.showTutorial(true); });
    on('btnShare', () => { Audio.play('click'); this.showShare(); });
    on('btnSettings', () => { Audio.play('click'); this.showSettings(); });
    on('levelBack', () => { Audio.play('click'); this.h.onMenu && this.h.onMenu(); });
    on('splashEnter', () => { this.h.onSplashEnter && this.h.onSplashEnter(); });

    this.mountHUD();
    this.bindHUD();
    this.rotateTips();
  }

  rotateTips() {
    const tips = tList('loading.tips');
    if (!tips.length) return;
    let i = 0;
    this.els.loadTip.textContent = tips[0];
    this.loadTipTimer = setInterval(() => {
      i = (i + 1) % tips.length;
      this.els.loadTip.style.opacity = '0';
      setTimeout(() => {
        this.els.loadTip.textContent = tips[i];
        this.els.loadTip.style.opacity = '1';
      }, 220);
    }, 3200);
  }

  // ---------------- 屏幕 ----------------
  show(name) {
    Object.keys(this.screens).forEach((k) => {
      this.screens[k].classList.toggle('active', k === name);
    });
    this.currentScreen = name;
  }

  setLoadingProgress(p, sub) {
    const pct = Math.round(clamp(p, 0, 1) * 100);
    const bar = this.els.loadBar.querySelector('i');
    if (!bar) {
      const el = document.createElement('i');
      this.els.loadBar.insertBefore(el, this.els.loadBar.firstChild);
    }
    const fill = this.els.loadBar.querySelector('i');
    if (fill) fill.style.width = pct + '%';
    this.els.loadPct.textContent = pct + '%';
    if (sub) this.els.loadSub.textContent = sub;
  }

  // 开屏：网址 -> 忠告 -> 进度 -> 进入
  playSplash() {
    return new Promise((resolve) => {
      this.show('splash');
      this.els.splashFill.style.width = '0%';
      this.els.splashPct.textContent = '0%';
      this.els.splashEnter.classList.remove('show');
      this.els.splashUrl.style.animation = 'none';
      this.els.splashUrl.offsetHeight; // 强制重排，重播动画
      this.els.splashUrl.style.animation = '';

      let p = 0;
      let resolved = false;
      let autoTimer = null;
      const go = () => {
        if (resolved) return;
        resolved = true;
        clearInterval(timer);
        if (autoTimer) clearTimeout(autoTimer);
        resolve();
      };
      const finish = () => {
        clearInterval(timer);
        this.els.splashEnter.classList.add('show');
        this.els.splashEnter.textContent = t('splash.enter');
        autoTimer = setTimeout(go, 1100);
      };
      const timer = setInterval(() => {
        p = Math.min(1, p + 0.018 + Math.random() * 0.016);
        this.els.splashFill.style.width = (p * 100).toFixed(0) + '%';
        this.els.splashPct.textContent = (p * 100).toFixed(0) + '%';
        if (p >= 1) finish();
      }, 46);
      this.els.splashEnter.onclick = () => { go(); };
    });
  }

  updateMenuStats() {
    const s = loadSave();
    const total = LEVELS.length * 3;
    this.els.statStars.textContent = `${totalStars()} / ${total}`;
    let best = 0;
    Object.values(s.bestScore || {}).forEach((v) => { best = Math.max(best, v || 0); });
    this.els.statBest.textContent = String(best);
  }

  // ---------------- 选关 ----------------
  buildLevels() {
    const s = loadSave();
    const lang = getLang();
    const grid = this.els.levelGrid;
    grid.innerHTML = '';
    LEVELS.forEach((lv) => {
      const locked = lv.id > s.unlockedLevel;
      const stars = s.stars[lv.id] || 0;
      const best = s.bestScore[lv.id] || 0;
      const card = document.createElement('button');
      card.className = `lvl-card ${lv.boss ? 'boss' : ''} ${locked ? 'locked' : ''}`;
      card.dataset.id = String(lv.id);
      card.innerHTML = `
        ${lv.boss ? `<span class="boss-ribbon">${t('levels.boss')}</span>` : ''}
        ${best ? `<span class="lvl-best">${best}</span>` : ''}
        <span class="lvl-num">${lv.id}</span>
        <span class="lvl-name">${lv.name[lang] || lv.name.en}</span>
        <span class="lvl-stars">${starRow(stars)}</span>
        ${locked ? `<span class="lock-badge">${ICONS.lock}</span>` : ''}
      `;
      if (!locked) {
        card.addEventListener('click', () => {
          Audio.play('click');
          this.h.onSelectLevel && this.h.onSelectLevel(lv.id);
        });
      } else {
        card.addEventListener('click', () => {
          Audio.play('mismatch');
          this.toast(t('levels.locked'));
        });
      }
      grid.appendChild(card);
    });
  }

  // ---------------- HUD ----------------
  mountHUD() {
    this.els.hudTop.innerHTML = `
      <div class="hud-group">
        <div class="hud-chip lvl" title="${t('hud.level')}">
          <span class="ico">${ICONS.crown}</span><span class="val" id="hudLevel">1</span>
        </div>
        <div class="hud-chip" title="${t('hud.score')}">
          <span class="ico">${ICONS.star}</span><span class="val" id="hudScore">0</span>
        </div>
        <div class="hud-chip" title="${t('hud.moves')}">
          <span class="ico">${ICONS.hand}</span><span class="val" id="hudMoves">0</span>
        </div>
        <div class="hud-chip time" id="hudTimeChip" title="${t('hud.time')}">
          <span class="ico">${ICONS.clock}</span><span class="val" id="hudTime">0:00</span>
        </div>
      </div>
      <div class="hud-group right">
        <div class="hud-tools">
          <button class="tool-btn" id="hudSound" aria-label="${t('hud.sound')}"></button>
          <button class="tool-btn" id="hudPause" aria-label="${t('hud.pause')}">${ICONS.pause}</button>
        </div>
      </div>
    `;
    this.els.hudBottom.innerHTML = `
      <button class="tool-btn" id="hudHint" aria-label="${t('hud.hint')}">
        ${ICONS.bulb}<span class="count" id="hintCount">3</span>
      </button>
      <div class="pairs-progress">
        <span>${t('hud.pairs')}</span>
        <div class="pairs-track"><div class="pairs-fill" id="pairsFill"></div></div>
        <span class="pairs-label" id="pairsLabel">0/8</span>
      </div>
      <button class="tool-btn" id="hudShuffle" aria-label="${t('hud.shuffle')}">
        ${ICONS.shuffle}<span class="count" id="shuffleCount">2</span>
      </button>
    `;
    this.els.hudBoss.innerHTML = `
      <div class="boss-bar-row">
        <svg class="boss-face" viewBox="0 0 40 40" aria-hidden="true">
          <path d="M20 5c8 0 14 5 14 12 0 9-6 16-14 18-8-2-14-9-14-18C6 10 12 5 20 5z" fill="#8A63B8" stroke="#3E2652" stroke-width="1.6"/>
          <path d="M9 7l3 6 3-5M31 7l-3 6-3-5" fill="#F3E3C8" stroke="#8A6A3E" stroke-width="1.2" stroke-linejoin="round"/>
          <circle cx="14.5" cy="18" r="3.2" fill="#FFFDF4"/><circle cx="25.5" cy="18" r="3.2" fill="#FFFDF4"/>
          <circle cx="15" cy="18" r="1.6" fill="#2A1220"/><circle cx="26" cy="18" r="1.6" fill="#2A1220"/>
          <path d="M13 27c4 3 10 3 14 0-2 4-4 5-7 5s-5-1-7-5z" fill="#43162D" stroke="#2E0E1F" stroke-width="1"/>
        </svg>
        <div class="boss-bar-track">
          <div class="boss-bar-fill" id="bossFill"></div>
          <span class="boss-label" id="bossLabel">${t('boss.name')}</span>
        </div>
      </div>
    `;
    this.updateSoundIcon();
  }

  bindHUD() {
    const sound = document.getElementById('hudSound');
    if (sound) sound.addEventListener('click', () => {
      const s = loadSave();
      const on = !s.sfxOn;
      saveSave({ sfxOn: on, musicOn: on });
      Audio.setSfx(on);
      Audio.setMusic(on);
      if (on) { Audio.unlock(); Audio.play('click'); Audio.startBgm(); }
      this.updateSoundIcon();
      this.toast(t('settings.sound') + ': ' + t(on ? 'common.on' : 'common.off'));
    });
    const pause = document.getElementById('hudPause');
    if (pause) pause.addEventListener('click', () => { Audio.play('click'); this.h.onPause && this.h.onPause(); });
    const hint = document.getElementById('hudHint');
    if (hint) hint.addEventListener('click', () => { this.h.onHint && this.h.onHint(); });
    const shuffle = document.getElementById('hudShuffle');
    if (shuffle) shuffle.addEventListener('click', () => { this.h.onShuffle && this.h.onShuffle(); });
  }

  updateSoundIcon() {
    const s = loadSave();
    const el = document.getElementById('hudSound');
    if (el) el.innerHTML = s.sfxOn ? ICONS.sound : ICONS.mute;
  }

  setBossVisible(v) {
    this.els.hudBoss.classList.toggle('show', !!v);
  }

  updateHUD(snap) {
    if (!snap) return;
    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el && this.lastHud[id] !== val) { el.textContent = val; this.lastHud[id] = val; }
    };
    set('hudLevel', String(snap.level.id));
    set('hudScore', String(snap.score));
    set('hudMoves', String(snap.moves));
    const timeVal = snap.timeLeft != null ? fmtTime(snap.timeLeft) : fmtTime(snap.elapsed);
    set('hudTime', timeVal);
    const chip = document.getElementById('hudTimeChip');
    if (chip) chip.classList.toggle('warn', snap.timeLeft != null && snap.timeLeft <= 20);

    const fill = document.getElementById('pairsFill');
    if (fill) fill.style.width = `${(snap.pairs / snap.totalPairs) * 100}%`;
    set('pairsLabel', `${snap.pairs}/${snap.totalPairs}`);

    const hc = document.getElementById('hintCount');
    if (hc) hc.textContent = String(snap.hintsLeft);
    const sc = document.getElementById('shuffleCount');
    if (sc) sc.textContent = String(snap.shufflesLeft);
    const hb = document.getElementById('hudHint');
    if (hb) hb.disabled = snap.hintsLeft <= 0;
    const sb = document.getElementById('hudShuffle');
    if (sb) sb.disabled = snap.shufflesLeft <= 0;

    this.setBossVisible(snap.bossHp != null);
    if (snap.bossHp != null) {
      const bf = document.getElementById('bossFill');
      if (bf) bf.style.width = `${Math.max(0, snap.bossHp) * 100}%`;
    }
  }

  // ---------------- 弹窗基础 ----------------
  openModal(html, className = '', onMount) {
    if (this.modal) this.modal.close();
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `<div class="panel ${className}">${html}</div>`;
    this.els.modalRoot.appendChild(backdrop);
    requestAnimationFrame(() => backdrop.classList.add('show'));
    const panel = backdrop.querySelector('.panel');
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      backdrop.classList.remove('show');
      setTimeout(() => backdrop.remove(), 320);
      if (this.modal && this.modal.backdrop === backdrop) this.modal = null;
    };
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
    this.modal = { backdrop, panel, close };
    if (onMount) onMount(panel, close);
    return this.modal;
  }

  closeModal() { if (this.modal) this.modal.close(); }

  // ---------------- 胜利 / 失败 ----------------
  showWin(result, level, extra = {}) {
    const { newBest = false, best = 0 } = extra;
    const isLast = level.id >= GAME_CONFIG.maxLevel;
    const lang = getLang();
    const html = `
      <h2 class="panel-title">${result.perfect ? t('win.perfect') : t('win.title')}</h2>
      <p class="panel-sub">${level.name[lang] || level.name.en}</p>
      <div class="win-stars">${starSvgList(result.stars, 3, true)}</div>
      <div class="win-score">
        <span class="num">${result.score}</span>
        <span class="lbl">${t('win.score')}</span>
      </div>
      ${newBest ? `<div class="center"><span class="new-best">${t('win.newBest')}</span></div>` : ''}
      <div class="win-grid">
        <div class="win-stat"><b>${result.moves}</b><span>${t('win.moves')}</span></div>
        <div class="win-stat"><b>${fmtTime(result.time)}</b><span>${t('win.time')}</span></div>
        <div class="win-stat"><b>${best}</b><span>${t('win.best')}</span></div>
      </div>
      <div class="panel-actions">
        ${isLast ? '' : `<button class="btn btn-primary" id="winNext">${t('win.next')}</button>`}
        <div class="row">
          <button class="btn btn-secondary" id="winRetry">${t('win.retry')}</button>
          <button class="btn btn-secondary" id="winLevels">${t('win.menu')}</button>
        </div>
        <button class="btn btn-ghost" id="winShare">${t('win.share')}</button>
      </div>
    `;
    const m = this.openModal(html, 'win-panel', (panel, close) => {
      const nx = panel.querySelector('#winNext');
      if (nx) nx.addEventListener('click', () => { Audio.play('click'); close(); this.h.onNextLevel && this.h.onNextLevel(); });
      panel.querySelector('#winRetry').addEventListener('click', () => { Audio.play('click'); close(); this.h.onRetry && this.h.onRetry(); });
      panel.querySelector('#winLevels').addEventListener('click', () => { Audio.play('click'); close(); this.h.onLevels && this.h.onLevels(); });
      panel.querySelector('#winShare').addEventListener('click', () => { Audio.play('click'); close(); this.showShare({ info: { score: result.score, level: level.id, stars: result.stars } }); });
    });
    // 星级音效
    for (let i = 0; i < result.stars; i++) setTimeout(() => Audio.play('star'), 260 + i * 170);
    return m;
  }

  showLose(level) {
    const lang = getLang();
    const html = `
      <h2 class="panel-title">${t('lose.title')}</h2>
      <p class="panel-sub">${level.name[lang] || level.name.en}</p>
      <p class="center" style="color:#7A5638;font-size:14px;line-height:1.6;margin:6px 0 4px">${t('lose.desc')}</p>
      <div class="panel-actions">
        <button class="btn btn-primary" id="loseRetry">${t('lose.retry')}</button>
        <button class="btn btn-secondary" id="loseLevels">${t('lose.menu')}</button>
      </div>
    `;
    return this.openModal(html, 'lose-panel', (panel, close) => {
      panel.querySelector('#loseRetry').addEventListener('click', () => { Audio.play('click'); close(); this.h.onRetry && this.h.onRetry(); });
      panel.querySelector('#loseLevels').addEventListener('click', () => { Audio.play('click'); close(); this.h.onLevels && this.h.onLevels(); });
    });
  }

  // ---------------- 暂停 ----------------
  showPause() {
    const s = loadSave();
    const html = `
      <h2 class="panel-title">${t('pause.title')}</h2>
      <div class="panel-actions" style="margin-top:8px">
        <button class="btn btn-primary" id="pResume">${t('pause.resume')}</button>
        <div class="row">
          <button class="btn btn-secondary" id="pRestart">${t('pause.restart')}</button>
          <button class="btn btn-secondary" id="pMenu">${t('pause.menu')}</button>
        </div>
      </div>
      <div class="setting-row" style="margin-top:10px">
        <span>${t('pause.sound')}</span>
        <button class="switch ${s.sfxOn ? 'on' : ''}" id="pSound" aria-label="${t('pause.sound')}"></button>
      </div>
      <div class="setting-row">
        <span>${t('pause.music')}</span>
        <button class="switch ${s.musicOn ? 'on' : ''}" id="pMusic" aria-label="${t('pause.music')}"></button>
      </div>
    `;
    return this.openModal(html, 'pause-panel', (panel, close) => {
      panel.querySelector('#pResume').addEventListener('click', () => { Audio.play('click'); close(); this.h.onResume && this.h.onResume(); });
      panel.querySelector('#pRestart').addEventListener('click', () => { Audio.play('click'); close(); this.h.onRetry && this.h.onRetry(); });
      panel.querySelector('#pMenu').addEventListener('click', () => { Audio.play('click'); close(); this.h.onLevels && this.h.onLevels(); });
      const snd = panel.querySelector('#pSound');
      snd.addEventListener('click', () => {
        const on = !loadSave().sfxOn;
        saveSave({ sfxOn: on });
        Audio.setSfx(on);
        snd.classList.toggle('on', on);
        if (on) { Audio.unlock(); Audio.play('click'); }
        this.updateSoundIcon();
      });
      const mus = panel.querySelector('#pMusic');
      mus.addEventListener('click', () => {
        const on = !loadSave().musicOn;
        saveSave({ musicOn: on });
        Audio.setMusic(on);
        if (on) Audio.startBgm(); else Audio.stopBgm();
        mus.classList.toggle('on', on);
      });
    });
  }

  // ---------------- 设置 ----------------
  showSettings() {
    const s = loadSave();
    const html = `
      <h2 class="panel-title">${t('settings.title')}</h2>
      <div class="setting-row">
        <span>${t('settings.sound')}</span>
        <button class="switch ${s.sfxOn ? 'on' : ''}" id="sSound" aria-label="${t('settings.sound')}"></button>
      </div>
      <div class="setting-row">
        <span>${t('settings.music')}</span>
        <button class="switch ${s.musicOn ? 'on' : ''}" id="sMusic" aria-label="${t('settings.music')}"></button>
      </div>
      <div class="setting-row">
        <span>${t('settings.tutorial')}</span>
        <button class="btn btn-secondary" id="sTut" style="font-size:13px;padding:8px 14px;box-shadow:0 3px 0 #B98A54">${t('tutorial.replay')}</button>
      </div>
      <div class="setting-row">
        <span>${t('settings.reset')}</span>
        <button class="btn btn-secondary" id="sReset" style="font-size:13px;padding:8px 14px;box-shadow:0 3px 0 #B98A54">${t('settings.reset')}</button>
      </div>
      <p class="setting-note">${t('settings.note')}</p>
      <div class="panel-actions">
        <button class="btn btn-secondary" id="sClose">${t('settings.close')}</button>
      </div>
    `;
    return this.openModal(html, 'settings-panel', (panel, close) => {
      const snd = panel.querySelector('#sSound');
      snd.addEventListener('click', () => {
        const on = !loadSave().sfxOn;
        saveSave({ sfxOn: on }); Audio.setSfx(on);
        snd.classList.toggle('on', on);
        if (on) { Audio.unlock(); Audio.play('click'); }
        this.updateSoundIcon();
      });
      const mus = panel.querySelector('#sMusic');
      mus.addEventListener('click', () => {
        const on = !loadSave().musicOn;
        saveSave({ musicOn: on }); Audio.setMusic(on);
        if (on) Audio.startBgm(); else Audio.stopBgm();
        mus.classList.toggle('on', on);
      });
      panel.querySelector('#sTut').addEventListener('click', () => { close(); this.showTutorial(true); });
      panel.querySelector('#sReset').addEventListener('click', () => {
        if (window.confirm(t('settings.resetConfirm'))) {
          resetProgress();
          this.updateMenuStats();
          this.buildLevels();
          this.toast(t('game.saved'));
        }
      });
      panel.querySelector('#sClose').addEventListener('click', () => { Audio.play('click'); close(); });
    });
  }

  // ---------------- 分享 ----------------
  showShare(opts = {}) {
    const info = opts.info || null;
    const plats = SHARE_TARGETS.map((p) => `
      <button class="share-plat" data-plat="${p.id}" aria-label="${p.name}">
        <span class="plat-ico" style="background:linear-gradient(180deg, ${p.brand}, ${p.brand}dd)">${p.icon}</span>
        <span>${p.name}</span>
      </button>
    `).join('');
    const html = `
      <button class="panel-close" id="shClose" aria-label="Close">${ICONS.close}</button>
      <h2 class="panel-title">${t('share.title')}</h2>
      <p class="panel-sub">${t('share.sub')}</p>
      <div class="share-nick">
        <input id="shNick" type="text" maxlength="18" placeholder="${t('share.nickPh')}" aria-label="${t('share.nick')}" />
      </div>
      <div class="share-platforms">${plats}</div>
      <div class="share-preview" id="shPreview">
        <div class="ph">${t('share.preview')}<br><span style="opacity:.7;font-size:11px">${t('share.cardTip')}</span></div>
      </div>
      <div class="share-actions">
        <button class="btn btn-primary" id="shMake">${t('share.generate')}</button>
        <button class="btn btn-secondary" id="shCopy">${t('share.copy')}</button>
      </div>
      <p class="share-tip">${t('share.cardTip')}<br>${SHARE_URL}</p>
    `;
    const canvas = opts.canvas || document.getElementById('gameCanvas') || document.getElementById('bgCanvas');
    return this.openModal(html, 'share-panel', (panel, close) => {
      panel.querySelector('#shClose').addEventListener('click', close);
      let currentCard = null;
      const nickEl = panel.querySelector('#shNick');
      const preview = panel.querySelector('#shPreview');

      const makeCard = () => {
        const nick = (nickEl.value || '').trim();
        currentCard = generateCard(canvas, nick, info);
        preview.innerHTML = `<img alt="share card" src="${currentCard}" />`;
        return currentCard;
      };

      panel.querySelector('#shMake').addEventListener('click', () => {
        Audio.play('click');
        makeCard();
      });
      panel.querySelector('#shCopy').addEventListener('click', () => {
        Audio.play('click');
        copyLink(SHARE_URL);
        this.toast(t('share.copied'));
      });
      panel.querySelectorAll('.share-plat').forEach((btn) => {
        btn.addEventListener('click', () => {
          Audio.play('click');
          const id = btn.dataset.plat;
          const target = SHARE_TARGETS.find((p) => p.id === id);
          if (!target) return;
          const nick = (nickEl.value || '').trim();
          const text = nick ? t('share.inviteNamed', { name: nick }) : t('share.shareText');
          const res = doShare(target, { url: SHARE_URL, text, nickname: nick, gameCanvas: canvas, info });
          if (res.type === 'card') {
            if (!currentCard) makeCard();
            downloadCard(currentCard, 'pantry-pairs-card.png');
            this.toast(t('share.cardTip'));
          } else if (res.type === 'native') {
            this.toast(t('share.native'));
          }
        });
      });
    });
  }

  // ---------------- Toast ----------------
  toast(msg, ms = 2200) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    this.els.toastRoot.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 300);
    }, ms);
  }

  // ---------------- 新手教学 ----------------
  showTutorial(force = false) {
    if (this.tut) return;
    const steps = tList('tutorial.steps');
    if (!steps.length) return;
    const root = this.els.tutorialRoot;
    root.innerHTML = `
      <div class="tut-backdrop" id="tutBackdrop"></div>
      <div class="tut-panel" id="tutPanel">
        <h3 class="tut-title">${t('tutorial.title')}</h3>
        <p class="tut-stepname" id="tutStepName"></p>
        <div class="tut-demo" id="tutDemo">
          <canvas id="tutCanvas"></canvas>
          <div class="tut-ripple" id="tutRipple"></div>
          <div class="tut-hand" id="tutHand">${this.handSvg()}</div>
        </div>
        <p class="tut-text" id="tutText"></p>
        <div class="tut-dots" id="tutDots">${steps.map((_, i) => `<i class="${i === 0 ? 'on' : ''}"></i>`).join('')}</div>
        <div class="tut-actions">
          <button class="btn btn-secondary" id="tutSkip">${t('tutorial.skip')}</button>
          <button class="btn btn-primary" id="tutNext">${t('tutorial.next')}</button>
        </div>
      </div>
    `;
    const panel = document.getElementById('tutPanel');
    const backdrop = document.getElementById('tutBackdrop');
    requestAnimationFrame(() => { panel.classList.add('show'); backdrop.classList.add('show'); });

    const canvas = document.getElementById('tutCanvas');
    this.tut = {
      step: 0, t: 0, steps, canvas,
      ctx: canvas.getContext('2d'),
      cards: [],
      hand: document.getElementById('tutHand'),
      ripple: document.getElementById('tutRipple'),
      demoEl: document.getElementById('tutDemo'),
      force,
    };
    this.setupTutorialStep(0);

    if (this.h.onTutorialStart) this.h.onTutorialStart();

    const finish = () => {
      const cb = this.h.onTutorialDone;
      panel.classList.remove('show');
      backdrop.classList.remove('show');
      setTimeout(() => {
        root.innerHTML = '';
        this.tut = null;
        if (cb) cb();
      }, 340);
    };
    document.getElementById('tutSkip').addEventListener('click', () => { Audio.play('click'); finish(); });
    document.getElementById('tutNext').addEventListener('click', () => {
      Audio.play('click');
      if (this.tut.step >= steps.length - 1) { finish(); return; }
      this.setupTutorialStep(this.tut.step + 1);
    });
  }

  setupTutorialStep(step) {
    if (!this.tut) return;
    this.tut.step = step;
    this.tut.t = 0;
    const steps = this.tut.steps;
    document.getElementById('tutStepName').textContent = `${step + 1} / ${steps.length}`;
    document.getElementById('tutText').textContent = `${steps[step].t} — ${steps[step].d}`;
    document.querySelectorAll('#tutDots i').forEach((el, i) => el.classList.toggle('on', i === step));
    const nextBtn = document.getElementById('tutNext');
    if (nextBtn) nextBtn.textContent = step >= steps.length - 1 ? t('tutorial.gotit') : t('tutorial.next');

    // 初始化演示卡
    const foods = ['pizza', 'donut', 'donut', 'pizza'];
    this.tut.cards = foods.map((foodId, i) => ({
      id: i, foodId, x: 0, y: 0, w: 50, h: 50,
      flip: step >= 1 && i === 0 ? 1 : 0,
      flipTarget: step >= 1 && i === 0 ? 1 : 0,
      matched: step >= 2 && (i === 0 || i === 3),
      matchedT: step >= 2 ? 1 : 0,
      glow: false, seed: i * 0.2, lift: 0, scale: 1, alpha: 1,
      steal: 0, stealTarget: 0, wobble: null, rot: 0,
    }));
    if (step === 2) {
      this.tut.cards.forEach((c) => { c.flip = 1; c.flipTarget = 1; c.matched = true; c.matchedT = 1; });
    }
    this.tut.ripple.classList.remove('go');
  }

  handSvg() {
    return `
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <linearGradient id="skinG" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#FFE0C2"/><stop offset="0.55" stop-color="#FFC79C"/><stop offset="1" stop-color="#E9A272"/>
          </linearGradient>
        </defs>
        <path d="M25 58c-7 0-12-5.5-12-12.5 0-4 1.6-7 4.4-9.6l2.2-9.6c.6-2.6 4.2-2.6 4.8 0l1.8 7.6.3-16.2c0-3.2 4.4-3.2 4.4 0v14.4l2.6-11c.8-3 4.6-2.4 4.4.8l-.8 12.6 3.4-6.4c1.6-2.8 5-.8 3.8 2.2l-3.6 10.4c1.2 8-2.6 18-10.8 20.4-1.8.6-4.6.7-5.9-.1z"
          fill="url(#skinG)" stroke="#B9713F" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M28 30v-8" stroke="rgba(255,255,255,.55)" stroke-width="2.2" stroke-linecap="round"/>
        <ellipse cx="27" cy="46" rx="6" ry="3.4" fill="rgba(255,255,255,.35)" transform="rotate(-20 27 46)"/>
      </svg>`;
  }

  // 教学演示逐帧
  tickTutorial(dt) {
    const tut = this.tut;
    if (!tut) return;
    const canvas = tut.canvas;
    const rect = tut.demoEl.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = Math.max(1, rect.width), H = Math.max(1, rect.height);
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    const ctx = tut.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    tut.t += dt;
    const T = tut.t;

    // 演示台（实木托盘 + 毛毡 + 缝线 + 铆钉 + 浮尘）
    const stage = drawTutStage(ctx, W, H, T);

    // 2x2 布局：按托盘内胆反算，保证卡片始终在毛毡范围内
    const inner = 10;
    const availW = stage.iw - inner * 2;
    const availH = stage.ih - inner * 2;
    const size = Math.max(34, Math.min(availW, availH) / 2.16);
    const gap = size * 0.16;
    const bw = size * 2 + gap, bh = size * 2 + gap;
    const ox = stage.cx - bw / 2, oy = stage.cy - bh / 2;
    tut.cards.forEach((c, i) => {
      c.w = size; c.h = size;
      c.x = ox + (i % 2) * (size + gap);
      c.y = oy + Math.floor(i / 2) * (size + gap);
    });

    // 卡片落在毛毡上的接触阴影（先画阴影再画卡片）
    ctx.save();
    tut.cards.forEach((c) => {
      const lift = Math.sin(c.flip * Math.PI) * size * 0.16;
      ctx.beginPath();
      ctx.ellipse(c.x + c.w / 2, c.y + c.h + 3 + lift * 0.2,
        c.w * 0.42 * (1 - lift / (size * 0.6)), size * 0.07, 0, 0, TAU);
      ctx.fillStyle = `rgba(3,14,11,${(0.34 - lift / size).toFixed(3)})`;
      ctx.fill();
    });
    ctx.restore();

    // 步骤动画
    const step = tut.step;
    let target = 0;
    if (step === 0) {
      target = 0;
      if (T > 1.05) { tut.cards[0].flipTarget = 1; }
    } else if (step === 1) {
      tut.cards[0].flip = 1; tut.cards[0].flipTarget = 1;
      if (T > 1.0) tut.cards[3].flipTarget = 1;
      if (T > 1.5) { tut.cards[0].glow = true; tut.cards[3].glow = true; }
    } else {
      tut.cards.forEach((c, i) => {
        c.flipTarget = 1;
        if (T > 0.9 + i * 0.12) { c.matched = true; }
        if (c.matched) c.matchedT += dt;
      });
    }

    // 翻转插值
    tut.cards.forEach((c) => {
      const spd = 1 / 0.32;
      if (c.flip < c.flipTarget) c.flip = Math.min(c.flipTarget, c.flip + spd * dt);
      else if (c.flip > c.flipTarget) c.flip = Math.max(c.flipTarget, c.flip - spd * dt);
    });

    // 绘制
    tut.cards.forEach((c) => drawCard(ctx, c, T));

    // 手势
    const tapIndex = step === 0 ? 0 : step === 1 ? 3 : -1;
    let hx, hy;
    if (tapIndex >= 0) {
      const c = tut.cards[tapIndex];
      const tx = c.x + c.w * 0.52, ty = c.y + c.h * 0.58;
      const startX = W * 0.86, startY = H * 1.02;
      const moveT = clamp(T / 0.85, 0, 1);
      const e = 1 - Math.pow(1 - moveT, 3);
      hx = startX + (tx - startX) * e;
      hy = startY + (ty - startY) * e;
      // 点击脉冲
      if (T > 0.95 && T < 1.45) {
        tut.ripple.style.left = tx + 'px';
        tut.ripple.style.top = ty + 'px';
        tut.ripple.classList.add('go');
      } else {
        tut.ripple.classList.remove('go');
      }
    } else {
      hx = W * 0.5; hy = H * 1.1;
    }
    tut.hand.style.left = (hx - 24) + 'px';
    tut.hand.style.top = (hy - 46) + 'px';
    tut.hand.style.opacity = tapIndex >= 0 ? '1' : '0';

    // 循环：每步 2.6s 重播
    if (T > 2.8) {
      if (step === 0) { tut.cards[0].flip = 0; tut.cards[0].flipTarget = 0; }
      if (step === 1) { tut.cards[3].flip = 0; tut.cards[3].flipTarget = 0; tut.cards[0].glow = false; tut.cards[3].glow = false; }
      tut.t = 0;
    }
  }
}
