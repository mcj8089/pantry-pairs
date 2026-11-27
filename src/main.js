// =============================================================
// 启动流程 (Main)
// 加载 -> 开屏 -> 菜单 -> 选关 -> 游戏
// =============================================================
import { initSDK } from './sdk/sdk.js';
import { UI } from './ui/ui.js';
import { LevelRuntime } from './game/level.js';
import { LEVELS } from '../config/levels.js';
import { GAME_CONFIG } from '../config/game.config.js';
import { loadSave, markTutorialSeen, unlockLevel, recordResult } from './core/save.js';
import { maybeShowInterstitial } from './core/ads.js';
import { Audio } from './core/audio.js';
import { buildScene, drawAtmosphere } from './art/scene.js';
import { getFoodSprite } from './art/food.js';
import { warmupCardSprites } from './art/card.js';
import { t } from './core/i18n.js';

const bg = document.getElementById('bgCanvas');
const bgCtx = bg.getContext('2d');
const gameCanvas = document.getElementById('gameCanvas');
const hudTop = document.getElementById('hudTop');
const hudBottom = document.getElementById('hudBottom');

let ui = null;
let runtime = null;
let bgScene = null;
let bgW = 1, bgH = 1, bgDpr = 1;
let bgTime = 0;
let lastT = performance.now();
let hudClock = 0;
let currentLevelId = 1;
let tutorialShownThisSession = false;
let audioArmed = false;

const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const nextFrame = () => new Promise((r) => requestAnimationFrame(r));

// ---------------- 尺寸 ----------------
function resizeAll() {
  bgW = Math.max(1, window.innerWidth);
  bgH = Math.max(1, window.innerHeight);
  bgDpr = Math.min(window.devicePixelRatio || 1, 2);

  bg.width = Math.round(bgW * bgDpr);
  bg.height = Math.round(bgH * bgDpr);
  bg.style.width = bgW + 'px';
  bg.style.height = bgH + 'px';
  bgScene = buildScene(bgW, bgH, bgDpr);

  if (runtime) {
    runtime.resize(bgW, bgH, bgDpr);
    applyInsets();
  }
}

function applyInsets() {
  if (!runtime) return;
  const top = (hudTop ? hudTop.offsetHeight : 78) + 4;
  const bottom = (hudBottom ? hudBottom.offsetHeight : 70) + 4;
  runtime.setInsets(top, bottom);
}

// ---------------- 背景动画 ----------------
const MEDALLIONS = [
  { id: 'pizza', x: 0.085, y: 0.27, s: 1.0 },
  { id: 'donut', x: 0.915, y: 0.22, s: 0.86 },
  { id: 'strawberry', x: 0.12, y: 0.76, s: 0.74 },
  { id: 'cupcake', x: 0.885, y: 0.71, s: 0.9 },
  { id: 'cookie', x: 0.5, y: 0.055, s: 0.62 },
];

function drawMedallion(ctx, x, y, r, foodId, time, phase) {
  const bob = Math.sin(time * 1.1 + phase) * 5;
  const rot = Math.sin(time * 0.7 + phase) * 0.06;
  ctx.save();
  ctx.translate(x, y + bob);
  // 投影
  ctx.save();
  ctx.translate(0, r * 0.98);
  ctx.scale(1, 0.28);
  const sh = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.05);
  sh.addColorStop(0, 'rgba(30,15,5,.42)');
  sh.addColorStop(1, 'rgba(30,15,5,0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.rotate(rot);
  // 木盘
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r);
  g.addColorStop(0, '#F0CE9C');
  g.addColorStop(0.55, '#D3A067');
  g.addColorStop(1, '#9A6430');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,50,20,.55)';
  ctx.lineWidth = Math.max(1.5, r * 0.05);
  ctx.stroke();
  // 内凹
  const g2 = ctx.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.05, 0, 0, r * 0.8);
  g2.addColorStop(0, '#FFF1D6');
  g2.addColorStop(0.7, '#EBCB9E');
  g2.addColorStop(1, '#C79A62');
  ctx.fillStyle = g2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(130,80,40,.28)';
  ctx.lineWidth = Math.max(1, r * 0.03);
  ctx.stroke();
  // 食物
  ctx.drawImage(getFoodSprite(foodId, 200), -r * 0.78, -r * 0.78, r * 1.56, r * 1.56);
  ctx.restore();
}

function drawBg(dt) {
  bgTime += dt;
  bgCtx.setTransform(bgDpr, 0, 0, bgDpr, 0, 0);
  bgCtx.clearRect(0, 0, bgW, bgH);
  if (bgScene) bgCtx.drawImage(bgScene, 0, 0, bgW, bgH);
  drawAtmosphere(bgCtx, bgW, bgH, bgTime);

  const menuVisible = ui && ui.currentScreen === 'menu';
  if (menuVisible) {
    const base = Math.min(bgW, bgH);
    const scale = bgW < 640 ? 0.78 : 1;
    MEDALLIONS.forEach((m, i) => {
      const r = base * 0.062 * m.s * scale;
      const alpha = bgW < 640 ? 0.55 : 0.9;
      bgCtx.globalAlpha = alpha;
      drawMedallion(bgCtx, bgW * m.x, bgH * m.y, r, m.id, bgTime, i * 1.7);
      bgCtx.globalAlpha = 1;
    });
  }
}

// ---------------- 游戏 ----------------
function ensureRuntime() {
  if (runtime) return;
  runtime = new LevelRuntime(gameCanvas, {
    onWin: (res) => {
      const lv = runtime.level;
      const rec = recordResult(lv.id, { score: res.score, moves: res.moves, stars: res.stars });
      if (lv.id < GAME_CONFIG.maxLevel) unlockLevel(lv.id + 1);
      maybeShowInterstitial(lv.id);
      ui.updateMenuStats();
      ui.buildLevels();
      ui.showWin(res, lv, rec);
    },
    onLose: () => {
      ui.showLose(runtime.level);
    },
    onToast: (kind) => {
      if (kind === 'boost') ui.toast(t('game.bossSteal'));
      else if (kind === 'bossShuffle') ui.toast(t('game.bossShuffle'));
    },
    onCombo: () => { /* 连击显示由 canvas 绘制 */ },
  });
}

function startLevel(id) {
  const lv = LEVELS.find((l) => l.id === id) || LEVELS[0];
  currentLevelId = lv.id;
  if (ui.modal) ui.closeModal();
  ui.show('game');
  ensureRuntime();
  runtime.resize(bgW, bgH, bgDpr);
  applyInsets();
  runtime.load(lv.id);
  runtime.paused = false;
  ui.lastHud = {};
  ui.updateHUD(runtime.snapshot());
  ui.setBossVisible(!!lv.boss);
  ui.updateSoundIcon();

  const save = loadSave();
  if (!save.tutorialSeen && !tutorialShownThisSession) {
    tutorialShownThisSession = true;
    runtime.paused = true;
    ui.showTutorial();
  }
}

function retryLevel() {
  startLevel(currentLevelId);
}

function goLevels() {
  if (runtime) runtime.pause();
  ui.buildLevels();
  ui.show('levels');
  ui.updateMenuStats();
}

function goMenu() {
  if (runtime) runtime.pause();
  ui.updateMenuStats();
  ui.show('menu');
}

function nextLevel() {
  const next = Math.min(GAME_CONFIG.maxLevel, currentLevelId + 1);
  startLevel(next);
}

// ---------------- 音频解锁 ----------------
function armAudio() {
  if (audioArmed) return;
  audioArmed = true;
  Audio.unlock();
  const s = loadSave();
  Audio.setSfx(s.sfxOn);
  Audio.setMusic(s.musicOn);
  if (s.musicOn) Audio.startBgm();
  window.removeEventListener('pointerdown', armAudio);
  window.removeEventListener('keydown', armAudio);
}

// ---------------- 主循环 ----------------
function loop(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastT) / 1000));
  lastT = now;

  const screen = ui ? ui.currentScreen : 'loading';
  if (screen === 'menu' || screen === 'levels' || screen === 'loading') {
    drawBg(dt);
  } else if (screen === 'game' && runtime) {
    runtime.update(dt);
    runtime.render();
    hudClock += dt;
    if (hudClock > 0.1) {
      hudClock = 0;
      ui.updateHUD(runtime.snapshot());
    }
  }

  if (ui && ui.tut) ui.tickTutorial(dt);
  requestAnimationFrame(loop);
}

// ---------------- 启动 ----------------
async function boot() {
  const sdk = initSDK();

  ui = new UI({
    onPlay: () => {
      const s = loadSave();
      const lv = Math.min(s.unlockedLevel, GAME_CONFIG.maxLevel);
      startLevel(lv);
    },
    onLevels: goLevels,
    onSelectLevel: (id) => startLevel(id),
    onMenu: goMenu,
    onPause: () => {
      if (!runtime || runtime.board.state !== 'playing') return;
      runtime.pause();
      Audio.duck(true);
      ui.showPause();
    },
    onResume: () => {
      if (runtime) runtime.resume();
      Audio.duck(false);
    },
    onRetry: retryLevel,
    onNextLevel: nextLevel,
    onHint: () => {
      if (!runtime) return;
      const ok = runtime.useHint();
      if (!ok) ui.toast(t('game.noHint'));
    },
    onShuffle: () => {
      if (!runtime) return;
      const ok = runtime.useShuffle();
      if (!ok) ui.toast(t('game.noShuffle'));
      else ui.toast(t('game.shuffled'));
    },
    onTutorialStart: () => { if (runtime) runtime.pause(); },
    onTutorialDone: () => {
      markTutorialSeen();
      if (runtime && ui.currentScreen === 'game') runtime.resume();
    },
    onSplashEnter: () => { armAudio(); },
  });
  ui.init();

  // 棋盘输入
  gameCanvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    armAudio();
    if (runtime) runtime.pointerDown(e.clientX, e.clientY);
  }, { passive: false });
  gameCanvas.addEventListener('pointermove', (e) => {
    if (runtime) runtime.pointerMove(e.clientX, e.clientY);
  });
  gameCanvas.addEventListener('pointerleave', () => {
    if (runtime) { runtime.hoverIndex = -1; gameCanvas.style.cursor = 'default'; }
  });
  gameCanvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // 尺寸
  resizeAll();
  window.addEventListener('resize', () => {
    resizeAll();
    if (ui && ui.tut) ui.tut.t = 0;
  });
  window.addEventListener('orientationchange', () => setTimeout(resizeAll, 260));

  // 预加载
  ui.setLoadingProgress(0.04, t('loading.sub'));
  await nextFrame();

  let audioProgress = 0;
  try {
    await Audio.preloadWavs('assets/audio/', (p) => {
      audioProgress = p;
      ui.setLoadingProgress(0.05 + p * 0.5, t('loading.sub'));
    });
  } catch (e) { /* 音频缺失时走合成回退 */ }

  ui.setLoadingProgress(0.62, t('loading.sub'));
  await nextFrame();
  warmupCardSprites();
  ui.setLoadingProgress(0.8, t('loading.sub'));
  await delay(140);
  ui.setLoadingProgress(0.92, t('loading.sub'));
  await delay(220);
  ui.setLoadingProgress(1, t('loading.sub'));
  await delay(420);

  // 开屏
  await ui.playSplash();
  ui.show('menu');
  ui.updateMenuStats();

  // 首次交互解锁音频
  window.addEventListener('pointerdown', armAudio);
  window.addEventListener('keydown', armAudio);

  if (sdk.blocked) {
    // 域名被拦截：仍可看到提示层，3 秒后自动跳转
    console.warn('[Main] domain blocked, redirecting…');
  }
}

// 可见性变化时暂停
document.addEventListener('visibilitychange', () => {
  if (document.hidden && runtime && ui && ui.currentScreen === 'game' && runtime.board && runtime.board.state === 'playing') {
    runtime.pause();
    Audio.duck(true);
    ui.showPause();
  }
});

// 键盘快捷键
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (ui && ui.modal) { ui.closeModal(); if (runtime) runtime.resume(); }
    else if (runtime && ui && ui.currentScreen === 'game' && runtime.board.state === 'playing') {
      runtime.pause(); ui.showPause();
    }
  }
});

requestAnimationFrame(loop);

// 调试钩子（仅在 ?debug=1 时挂载，便于自动化测试与录屏）
if (typeof location !== 'undefined' && /[?&]debug=1/.test(location.search)) {
  window.__PP__ = {
    get runtime() { return runtime; },
    get ui() { return ui; },
    startLevel,
    goLevels,
    goMenu,
    loadSave,
  };
}

boot();
