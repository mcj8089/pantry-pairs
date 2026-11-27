// =============================================================
// BOSS 行为控制 (Boss Controller)
// 贪吃怪 Munchy：定期偷走一张牌（暂时无法翻），高级形态还会打乱牌面。
// 每次配对成功扣 1 点「胃口」，清空牌面即击败。
// =============================================================
import { GAME_CONFIG } from '../../config/game.config.js';
import { clamp } from '../art/palette.js';

export class BossController {
  constructor(board, config, hooks = {}) {
    this.board = board;
    this.cfg = config;
    this.hooks = hooks;
    this.maxHp = board.level.pairs;
    this.hp = this.maxHp;
    this.t = 0;
    this.stealTimer = config.stealEvery || 0;
    this.shuffleTimer = config.shuffleEvery || 0;
    this.stealIndex = -1;
    this.returnTimer = 0;
    this.mouth = 0;
    this.mouthTarget = 0;
    this.hit = 0;
    this.defeat = 0;
    this.blink = 0;
    this.blinkTimer = 2 + Math.random() * 3;
    this.introT = GAME_CONFIG.boss.introHold;
    this.appear = 0;
    this.anchor = { x: 0, y: 0, scale: 1 };
    this.stealing = false;
  }

  update(dt, time) {
    this.t += dt;
    // 登场
    if (this.introT > 0) {
      this.introT -= dt;
      this.appear = clamp(1 - this.introT / GAME_CONFIG.boss.introHold, 0, 1);
      this.mouthTarget = this.introT > 0.8 ? 0.9 : 0.2;
    } else {
      this.appear = Math.min(1, this.appear + dt * 3);
    }

    // 眨眼
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.blink = 1;
      this.blinkTimer = 2.4 + Math.random() * 3.4;
    }
    if (this.blink > 0) this.blink = Math.max(0, this.blink - dt * 5);

    // 受击衰减
    if (this.hit > 0) this.hit = Math.max(0, this.hit - dt * 2.2);

    // 嘴部动画
    if (!this.stealing) {
      const chew = 0.18 + 0.12 * Math.sin(this.t * 3.2);
      this.mouthTarget = this.defeat > 0 ? 0.05 : chew;
    }
    this.mouth += (this.mouthTarget - this.mouth) * Math.min(1, dt * 10);

    if (this.defeat > 0) {
      this.defeat = Math.min(1, this.defeat + dt * 1.6);
      this.mouthTarget = 0.05;
      return;
    }

    if (this.board.state !== 'playing') return;

    // 偷牌
    if (this.stealTimer > 0) {
      this.stealTimer -= dt;
      if (this.stealTimer <= 0 && !this.stealing) {
        this.doSteal();
        this.stealTimer = this.cfg.stealEvery || 999;
      }
    }

    // 归还
    if (this.returnTimer > 0) {
      this.returnTimer -= dt;
      if (this.returnTimer <= 0 && this.stealIndex >= 0) {
        const idx = this.stealIndex;
        this.stealIndex = -1;
        this.stealing = false;
        this.mouthTarget = 0.85;
        this.board.returnStolen(idx);
        this.hooks.onReturn && this.hooks.onReturn(idx);
        setTimeout(() => { this.mouthTarget = 0.18; }, 500);
      }
    }

    // 打乱
    if (this.cfg.shuffleEvery > 0) {
      this.shuffleTimer -= dt;
      if (this.shuffleTimer <= 0 && !this.stealing && this.stealIndex < 0) {
        this.shuffleTimer = this.cfg.shuffleEvery;
        this.mouthTarget = 1;
        this.board.shuffleRemaining();
        this.hooks.onShuffle && this.hooks.onShuffle();
        setTimeout(() => { this.mouthTarget = 0.2; }, 700);
      }
    }

    // 同步嘴部坐标给棋盘（偷牌飞入目标）
    const s = this.anchor;
    this.board.bossMouth.x = s.x;
    this.board.bossMouth.y = s.y - 42 * s.scale;
  }

  doSteal() {
    const idx = this.board.stealCard();
    if (idx < 0) return;
    this.stealIndex = idx;
    this.stealing = true;
    this.mouthTarget = 1;
    this.hooks.onSteal && this.hooks.onSteal(idx);
    // 吞下后若干秒归还
    this.returnTimer = GAME_CONFIG.boss.stealReturn;
    setTimeout(() => {
      this.stealing = false;
      this.mouthTarget = 0.2;
    }, 700);
  }

  onMatch() {
    this.hp = Math.max(0, this.hp - 1);
    this.hit = 1;
    if (this.hp <= 0) {
      this.defeat = 0.01;
      this.hooks.onDefeat && this.hooks.onDefeat();
    }
  }

  get hpRatio() {
    return this.maxHp ? this.hp / this.maxHp : 0;
  }
}
