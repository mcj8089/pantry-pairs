// =============================================================
// 关卡运行时 (Level Runtime)
// 负责场景渲染、木质托盘、卡牌绘制、BOSS 层、特效与输入。
// =============================================================
import { LEVELS } from '../../config/levels.js';
import { GAME_CONFIG } from '../../config/game.config.js';
import { buildScene, drawAtmosphere } from '../art/scene.js';
import { drawCard, warmupCardSprites } from '../art/card.js';
import { drawBoss } from '../art/boss.js';
import { drawBreathRing, drawArrow } from '../art/guides.js';
import { Effects } from '../art/effects.js';
import { Board } from './board.js';
import { BossController } from './boss.js';
import { Audio } from '../core/audio.js';
import { clamp, TAU, rgba } from '../art/palette.js';
import { lin, rad, roundRect, stroke, speckle } from '../art/shapes.js';
import { foodAccent } from '../art/food.js';

export class LevelRuntime {
  constructor(canvas, hooks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.hooks = hooks;
    this.effects = new Effects(GAME_CONFIG.effects.maxParticles);
    this.W = 1; this.H = 1; this.dpr = 1;
    this.scene = null;
    this.insets = { top: 92, bottom: 74 };
    this.board = null;
    this.boss = null;
    this.level = null;
    this.time = 0;
    this.idleHintCard = -1;
    this.paused = false;
    this.hoverIndex = -1;
    this.lastHoverSound = 0;
    this.shake = 0;
    this.tutorialT = 0;
    this.guideCard = -1;   // 教学指定的目标卡
    this.running = false;
    warmupCardSprites();
  }

  setInsets(top, bottom) {
    this.insets = { top, bottom };
    if (this.level) this.relayout();
  }

  load(levelId) {
    const lv = LEVELS.find((l) => l.id === levelId) || LEVELS[0];
    this.level = lv;
    this.effects.reset();
    this.idleHintCard = -1;
    this.hoverIndex = -1;
    this.shake = 0;
    this.paused = false;
    this.board = new Board(lv, {
      onFlip: () => Audio.play('flip'),
      onMatch: (a, b, gain, combo) => this.fxMatch(a, b, gain, combo),
      onMismatch: (a, b) => this.fxMismatch(a, b),
      onWin: (res) => this.fxWin(res),
      onLose: () => this.fxLose(),
      onHint: () => Audio.play('hint'),
      onShuffle: () => Audio.play('shuffle'),
    });
    this.boss = lv.boss
      ? new BossController(this.board, lv.boss, {
        onSteal: () => {
          Audio.play('boss');
          this.effects.bossPuff(this.boss.anchor.x, this.boss.anchor.y - 40);
          this.hooks.onToast && this.hooks.onToast('boost');
        },
        onShuffle: () => {
          Audio.play('shuffle');
          this.effects.bossPuff(this.boss.anchor.x, this.boss.anchor.y - 40);
          this.hooks.onToast && this.hooks.onToast('bossShuffle');
        },
        onReturn: () => Audio.play('swoosh'),
        onDefeat: () => {
          Audio.play('win');
          this.effects.confetti(this.W, this.H, 40);
        },
      })
      : null;

    this.relayout();
    this.running = true;
    return this.board;
  }

  relayout() {
    if (!this.board) return;
    const top = this.insets.top;
    const bottom = this.insets.bottom;
    const bossStrip = this.level && this.level.boss ? clamp(this.H * 0.21, 112, 214) : 0;
    const padX = GAME_CONFIG.board.padX;
    const area = {
      x: padX,
      y: top + bossStrip,
      w: Math.max(60, this.W - padX * 2),
      h: Math.max(60, this.H - top - bottom - bossStrip - GAME_CONFIG.board.padTop),
    };
    this.board.layout(area.x, area.y, area.w, area.h);

    // BOSS 站位：脚底压在托盘上沿，横向对齐托盘右侧，保证整个身体可见且在舞台内
    if (this.boss) {
      const tray = this.board.trayRect;
      const trayTop = tray.y;
      // 可用竖向空间：从 HUD 下沿到托盘上沿，整只 BOSS 完整可见、脚踩台面
      const space = Math.max(84, Math.min(bossStrip, trayTop - top - 4));
      const s = Math.max(1.0, space / 100);
      this.boss.anchor.x = Math.min(this.W - 54, tray.x + tray.w * 0.86);
      this.boss.anchor.y = trayTop - 2;
      this.boss.anchor.scale = s;
      this.boss.anchor.strip = bossStrip;
    }
  }

  resize(W, H, dpr) {
    this.W = W; this.H = H; this.dpr = dpr;
    this.canvas.width = Math.round(W * dpr);
    this.canvas.height = Math.round(H * dpr);
    this.canvas.style.width = W + 'px';
    this.canvas.style.height = H + 'px';
    this.scene = buildScene(W, H, Math.min(dpr, 2));
    this.relayout();
  }

  // ---------------- 特效回调 ----------------
  fxMatch(a, b, gain, combo) {
    const ax = a.x + a.w / 2, ay = a.y + a.h / 2;
    const bx = b.x + b.w / 2, by = b.y + b.h / 2;
    const accent = foodAccent(a.foodId);
    this.effects.matchBurst(ax, ay, accent, 1);
    this.effects.matchBurst(bx, by, accent, 1);
    this.effects.floatText((ax + bx) / 2, (ay + by) / 2 - 10, `+${gain}`, '#FFF3C4', 24);
    Audio.play('match');
    if (combo >= 2) {
      Audio.play('combo');
      this.effects.floatText((ax + bx) / 2, (ay + by) / 2 - 48, `COMBO x${combo}`, '#FFB84D', 26);
    }
    if (this.boss) this.boss.onMatch(combo);
    this.hooks.onCombo && this.hooks.onCombo(combo);
  }

  fxMismatch(a, b) {
    const ax = a.x + a.w / 2, ay = a.y + a.h / 2;
    const bx = b.x + b.w / 2, by = b.y + b.h / 2;
    this.effects.mismatchPuff(ax, ay);
    this.effects.mismatchPuff(bx, by);
    this.shake = GAME_CONFIG.camera.maxShake * 0.5;
    Audio.play('mismatch');
  }

  fxWin(res) {
    this.effects.confetti(this.W, this.H, GAME_CONFIG.effects.confettiCount);
    Audio.play('win');
    setTimeout(() => {
      this.hooks.onWin && this.hooks.onWin(res);
    }, 750);
  }

  fxLose() {
    Audio.play('lose');
    setTimeout(() => {
      this.hooks.onLose && this.hooks.onLose();
    }, 400);
  }

  // ---------------- 更新 ----------------
  update(dt) {
    if (!this.running || this.paused || !this.board) return;
    this.time += dt;
    this.tutorialT += dt;
    this.board.update(dt, this.time);
    if (this.boss) this.boss.update(dt, this.time);
    this.effects.update(dt);

    // 空闲提示
    if (this.board.state === 'playing' && !this.board.busy && this.board.flipped.length === 0) {
      if (this.board.idleT > GAME_CONFIG.hint.idleSeconds && this.idleHintCard < 0) {
        this.pickIdleHint();
      }
    } else {
      this.idleHintCard = -1;
    }

    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * GAME_CONFIG.camera.shakeDecay * 6);
  }

  pickIdleHint() {
    const avail = [];
    this.board.cards.forEach((c, i) => {
      if (!c.matched && !c.stolen && c.flip < 0.1) avail.push(i);
    });
    if (!avail.length) { this.idleHintCard = -1; return; }
    // 优先提示能配对的一张
    const groups = {};
    this.board.cards.forEach((c, i) => {
      if (c.matched || c.stolen) return;
      (groups[c.foodId] = groups[c.foodId] || []).push(i);
    });
    let best = -1;
    for (const k in groups) {
      if (groups[k].length >= 2) { best = groups[k][0]; break; }
    }
    this.idleHintCard = best >= 0 ? best : avail[0];
  }

  // ---------------- 渲染 ----------------
  render() {
    if (!this.board) return;
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.W, this.H);

    // 场景
    if (this.scene) ctx.drawImage(this.scene, 0, 0, this.W, this.H);
    drawAtmosphere(ctx, this.W, this.H, this.time);

    // 震屏
    ctx.save();
    if (this.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    // BOSS（在托盘之后被遮住脚）
    if (this.boss && this.boss.appear > 0) {
      const a = this.boss.anchor;
      const appear = clamp(this.boss.appear, 0, 1);
      const sc = a.scale * (0.4 + 0.6 * appear);
      ctx.save();
      ctx.globalAlpha = appear;
      // 背光暗晕：把 BOSS 从明亮的厨房背景里"托"出来
      const bx = a.x, by = a.y - 62 * sc;
      const halo = ctx.createRadialGradient(bx, by, 4, bx, by, 132 * sc);
      halo.addColorStop(0, 'rgba(46,14,48,.38)');
      halo.addColorStop(0.58, 'rgba(34,12,38,.17)');
      halo.addColorStop(1, 'rgba(26,10,30,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(bx - 140 * sc, by - 140 * sc, 280 * sc, 280 * sc);
      drawBoss(ctx, a.x, a.y + (1 - appear) * 40, sc, this.time, {
        hp: this.boss.hpRatio,
        mouth: this.boss.mouth,
        hit: this.boss.hit,
        defeat: this.boss.defeat,
        blink: this.boss.blink,
        rage: this.boss.hpRatio < 0.4,
        steal: this.boss.stealing ? 1 : 0,
      });
      ctx.restore();
    }

    // 托盘
    this.drawTray(ctx);

    // 卡牌
    const order = this.board.cards
      .map((c, i) => ({ c, i }))
      .sort((a, b) => {
        const sa = a.c.steal > 0.01 ? 1 : 0;
        const sb = b.c.steal > 0.01 ? 1 : 0;
        if (sa !== sb) return sa - sb;
        return a.i - b.i;
      });
    for (const { c } of order) {
      drawCard(ctx, c, this.time);
    }

    // 提示：主动提示 / 空闲提示
    if (this.board.hintT > 0 && this.board.hintPair) {
      for (const i of this.board.hintPair) {
        const c = this.board.cards[i];
        if (c && !c.matched) {
          drawBreathRing(ctx, c.x + c.w / 2, c.y + c.h / 2, c.w, c.h, this.time, '#FFD46B');
        }
      }
    } else if (this.idleHintCard >= 0) {
      const c = this.board.cards[this.idleHintCard];
      if (c) {
        drawBreathRing(ctx, c.x + c.w / 2, c.y + c.h / 2, c.w, c.h, this.time, '#FFD46B');
        drawArrow(ctx, c.x + c.w / 2, c.y - 18, this.time, '#FFD46B');
      }
    }

    // 教学目标卡高亮
    if (this.guideCard >= 0) {
      const c = this.board.cards[this.guideCard];
      if (c) {
        drawBreathRing(ctx, c.x + c.w / 2, c.y + c.h / 2, c.w, c.h, this.time, '#8FE3FF');
      }
    }

    // 特效
    this.effects.draw(ctx, this.W, this.H);

    // 连击条（低干扰）
    if (this.board.combo >= 2 && this.board.state === 'playing') {
      this.drawCombo(ctx);
    }

    ctx.restore();
  }

  drawCombo(ctx) {
    const n = this.board.combo;
    const x = this.W / 2;
    const y = this.insets.top + 8;
    const p = 1 + Math.sin(this.time * 5) * 0.02;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(p, p);
    ctx.globalAlpha = 0.96;
    const w = 132, h = 34;
    roundRect(ctx, -w / 2, -h / 2, w, h, h / 2);
    const g = lin(ctx, 0, -h / 2, 0, h / 2, [[0, 'rgba(255,180,77,.95)'], [1, 'rgba(226,110,40,.95)']]);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,60,10,.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#FFF8E2';
    ctx.font = '800 17px "Trebuchet MS", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`COMBO x${n}`, 0, 1);
    ctx.restore();
  }

  drawTray(ctx) {
    const r = this.board.trayRect;
    ctx.save();
    // 投影
    ctx.shadowColor = 'rgba(40,20,6,.45)';
    ctx.shadowBlur = 34;
    ctx.shadowOffsetY = 16;
    roundRect(ctx, r.x, r.y, r.w, r.h, 26);
    ctx.fillStyle = '#4A2C12';
    ctx.fill();
    ctx.restore();

    // 木框
    const wood = lin(ctx, r.x, r.y, r.x + r.w * 0.7, r.y + r.h,
      [[0, '#E3B57B'], [0.28, '#C98A4B'], [0.62, '#B07238'], [1, '#8A5423']]);
    roundRect(ctx, r.x, r.y, r.w, r.h, 26);
    ctx.fillStyle = wood;
    ctx.fill();
    // 木纹
    ctx.save();
    roundRect(ctx, r.x, r.y, r.w, r.h, 26);
    ctx.clip();
    const rr = Math.random;
    ctx.strokeStyle = 'rgba(110,64,26,.18)';
    for (let i = 0; i < 26; i++) {
      const yy = r.y + (i / 26) * r.h;
      ctx.beginPath();
      ctx.moveTo(r.x + 8, yy);
      ctx.bezierCurveTo(r.x + r.w * 0.3, yy + Math.sin(i) * 3, r.x + r.w * 0.7, yy + Math.cos(i) * 3, r.x + r.w - 8, yy);
      ctx.lineWidth = 0.8 + Math.abs(Math.sin(i)) * 1.2;
      ctx.stroke();
    }
    // 顶部高光
    const hl = lin(ctx, r.x, r.y, r.x, r.y + r.h * 0.2,
      [[0, 'rgba(255,240,210,.5)'], [1, 'rgba(255,240,210,0)']]);
    ctx.fillStyle = hl;
    ctx.fillRect(r.x, r.y, r.w, r.h * 0.2);
    ctx.restore();

    // 木框描边
    roundRect(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 26);
    stroke(ctx, 'rgba(110,64,26,.65)', 2.4);
    roundRect(ctx, r.x + 5, r.y + 5, r.w - 10, r.h - 10, 22);
    stroke(ctx, 'rgba(255,232,190,.35)', 1.4);

    // 毡面
    const p = 13;
    const fx = r.x + p, fy = r.y + p, fw = r.w - p * 2, fh = r.h - p * 2;
    roundRect(ctx, fx, fy, fw, fh, 16);
    const felt = rad(ctx, fx + fw / 2, fy + fh / 2, 10, fx + fw / 2, fy + fh / 2, Math.max(fw, fh) * 0.7,
      [[0, '#2C6159'], [0.6, '#20483F'], [1, '#163329']]);
    ctx.fillStyle = felt;
    ctx.fill();

    // 毡面绒感
    ctx.save();
    roundRect(ctx, fx, fy, fw, fh, 16);
    ctx.clip();
    speckle(ctx, fx + fw / 2, fy + fh / 2, fw / 2, fh / 2, 240, '#7FBF9E', 55, 0.5, 0.10);
    speckle(ctx, fx + fw / 2, fy + fh / 2, fw / 2, fh / 2, 160, '#0B2018', 66, 0.6, 0.12);
    // 内阴影
    const inner = rad(ctx, fx + fw / 2, fy + fh / 2, Math.min(fw, fh) * 0.25, fx + fw / 2, fy + fh / 2, Math.max(fw, fh) * 0.62,
      [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.35)']]);
    ctx.fillStyle = inner;
    ctx.fillRect(fx, fy, fw, fh);
    ctx.restore();

    // 缝线
    ctx.save();
    ctx.setLineDash([7, 7]);
    roundRect(ctx, fx + 7, fy + 7, fw - 14, fh - 14, 11);
    stroke(ctx, 'rgba(220,240,220,.18)', 1.4);
    ctx.setLineDash([]);
    ctx.restore();

    // 铜角
    const brass = (x, y, sx, sy) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sx, sy);
      ctx.beginPath();
      ctx.moveTo(0, 16);
      ctx.bezierCurveTo(0, 6, 6, 0, 18, 0);
      ctx.lineTo(18, 7);
      ctx.bezierCurveTo(11, 7, 7, 11, 7, 18);
      ctx.closePath();
      ctx.fillStyle = lin(ctx, 0, 0, 18, 18, [[0, '#F8DFA2'], [0.5, '#D2A557'], [1, '#9A6E2C']]);
      ctx.fill();
      ctx.strokeStyle = 'rgba(90,60,20,.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // 铆钉
      ctx.beginPath();
      ctx.arc(11, 11, 2, 0, TAU);
      ctx.fillStyle = '#FFF0C8';
      ctx.fill();
      ctx.restore();
    };
    brass(r.x + 4, r.y + 4, 1, 1);
    brass(r.x + r.w - 4, r.y + 4, -1, 1);
    brass(r.x + 4, r.y + r.h - 4, 1, -1);
    brass(r.x + r.w - 4, r.y + r.h - 4, -1, -1);
  }

  // ---------------- 输入 ----------------
  toLocal(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * this.W,
      y: ((clientY - rect.top) / rect.height) * this.H,
    };
  }

  pointerDown(clientX, clientY) {
    if (!this.board || this.paused || this.board.state !== 'playing') return false;
    const p = this.toLocal(clientX, clientY);
    const idx = this.board.cardAt(p.x, p.y);
    if (idx < 0) return false;
    return this.board.tryFlip(idx);
  }

  pointerMove(clientX, clientY) {
    if (!this.board || this.board.state !== 'playing') return;
    const p = this.toLocal(clientX, clientY);
    const idx = this.board.cardAt(p.x, p.y);
    if (idx !== this.hoverIndex) {
      this.hoverIndex = idx;
      this.canvas.style.cursor = idx >= 0 ? 'pointer' : 'default';
      if (idx >= 0) {
        const now = performance.now();
        if (now - this.lastHoverSound > 90) {
          this.lastHoverSound = now;
          Audio.play('hover');
        }
      }
    }
  }

  useHint() {
    if (!this.board) return false;
    this.idleHintCard = -1;
    return this.board.useHint();
  }

  useShuffle() {
    if (!this.board) return false;
    this.idleHintCard = -1;
    return this.board.useShuffle();
  }

  pause() { this.paused = true; }
  resume() { this.paused = false; }

  snapshot() {
    if (!this.board) return null;
    return {
      level: this.level,
      score: this.board.score,
      moves: this.board.moves,
      pairs: this.board.pairsFound,
      totalPairs: this.level.pairs,
      combo: this.board.combo,
      hintsLeft: this.board.hintsLeft,
      shufflesLeft: this.board.shufflesLeft,
      timeLeft: this.board.timeLeft,
      elapsed: this.board.elapsed,
      state: this.board.state,
      bossHp: this.boss ? this.boss.hpRatio : null,
      bossMax: this.boss ? this.boss.maxHp : 0,
    };
  }

  setGuideCard(idx) { this.guideCard = idx; }

  getCardCenter(idx) {
    if (!this.board) return null;
    const c = this.board.cards[idx];
    if (!c) return null;
    return { x: c.x + c.w / 2, y: c.y + c.h / 2, w: c.w, h: c.h };
  }

  firstCardIndex() {
    if (!this.board) return -1;
    for (let i = 0; i < this.board.cards.length; i++) {
      const c = this.board.cards[i];
      if (!c.matched && !c.stolen && c.flip < 0.2) return i;
    }
    return -1;
  }

  findPairIndices() {
    if (!this.board) return null;
    const groups = {};
    this.board.cards.forEach((c, i) => {
      if (c.matched || c.stolen) return;
      (groups[c.foodId] = groups[c.foodId] || []).push(i);
    });
    for (const k in groups) if (groups[k].length >= 2) return [groups[k][0], groups[k][1]];
    return null;
  }
}
