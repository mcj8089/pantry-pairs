// =============================================================
// 棋盘逻辑 (Board)
// 负责：发牌、布局、翻牌状态机、配对判定、计分、洗牌、BOSS 偷牌位。
// 不含渲染，渲染由 game/level.js 统一处理。
// =============================================================
import { GAME_CONFIG } from '../../config/game.config.js';
import { starMoves } from '../../config/levels.js';
import { FOOD_IDS } from '../art/food.js';
import { clamp } from '../art/palette.js';

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export class Board {
  constructor(level, hooks = {}) {
    this.level = level;
    this.hooks = hooks; // { onFlip, onMatch, onMismatch, onWin, onLose, onCombo }
    this.cards = [];
    this.flipped = [];
    this.busy = false;
    this.busyT = 0;
    this.resolveT = 0;
    this.state = 'preview';
    this.previewT = 0;
    this.elapsed = 0;
    this.moves = 0;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.pairsFound = 0;
    this.hintsLeft = GAME_CONFIG.hint.charges;
    this.shufflesLeft = GAME_CONFIG.hint.shuffleCharges;
    this.hintCard = -1;
    this.hintT = 0;
    this.idleT = 0;
    this.bossMouth = { x: 0, y: 0 };
    this.layoutInfo = { x: 0, y: 0, w: 0, h: 0, card: 0 };
    this.onMatchFx = hooks.onMatch;
    this.onMismatchFx = hooks.onMismatch;
    this.buildDeck();
  }

  buildDeck() {
    const lv = this.level;
    let pool = lv.foods && lv.foods.length ? lv.foods.slice() : FOOD_IDS.slice();
    shuffle(pool);
    const chosen = pool.slice(0, lv.pairs);
    // 若食物种类不足，循环补足（保证不同花色尽量多）
    while (chosen.length < lv.pairs) {
      const extra = FOOD_IDS[Math.floor(Math.random() * FOOD_IDS.length)];
      if (!chosen.includes(extra)) chosen.push(extra);
      else {
        const alt = FOOD_IDS.find((f) => !chosen.includes(f));
        if (alt) chosen.push(alt); else chosen.push(extra);
      }
    }
    const deck = [];
    chosen.forEach((f) => { deck.push(f); deck.push(f); });
    shuffle(deck);

    this.cards = deck.map((foodId, i) => ({
      id: i,
      foodId,
      col: i % lv.cols,
      row: Math.floor(i / lv.cols),
      x: 0, y: 0, w: 40, h: 40,
      homeX: 0, homeY: 0,
      flip: 0,
      flipTarget: 0,
      lift: 0,
      matched: false,
      matchedT: 0,
      glow: false,
      wobble: null,
      seed: (i * 0.137) % 1,
      stolen: false,
      steal: 0,
      stealTarget: 0,
      scale: 1,
      alpha: 1,
      hover: false,
      shuffleT: 0,
      offsetX: 0, offsetY: 0,
    }));
    shuffle(this.cards);
    // 重算行列（洗牌后按序排列）
    this.cards.forEach((c, i) => {
      c.col = i % lv.cols;
      c.row = Math.floor(i / lv.cols);
    });
  }

  reset() {
    this.flipped = [];
    this.busy = false;
    this.busyT = 0;
    this.resolveT = 0;
    this.state = 'preview';
    this.previewT = 0;
    this.elapsed = 0;
    this.moves = 0;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.pairsFound = 0;
    this.hintsLeft = GAME_CONFIG.hint.charges;
    this.shufflesLeft = GAME_CONFIG.hint.shuffleCharges;
    this.hintCard = -1;
    this.hintT = 0;
    this.idleT = 0;
    this.cards = [];
    this.buildDeck();
    this.layout(this.layoutInfo.x, this.layoutInfo.y, this.layoutInfo.w, this.layoutInfo.h);
  }

  // 计算布局：区域 (x,y,w,h) 内居中排列
  layout(x, y, w, h) {
    const lv = this.level;
    const cfg = GAME_CONFIG.card;
    const gapRatio = cfg.gapRatio;
    const sizeW = w / (lv.cols + gapRatio * (lv.cols - 1));
    const sizeH = h / (lv.rows + gapRatio * (lv.rows - 1));
    let size = Math.min(sizeW, sizeH, cfg.maxSize);
    size = Math.max(size, Math.min(cfg.minSize, sizeW, sizeH));
    const gap = size * gapRatio;
    const bw = lv.cols * size + (lv.cols - 1) * gap;
    const bh = lv.rows * size + (lv.rows - 1) * gap;
    const ox = x + (w - bw) / 2;
    const oy = y + (h - bh) / 2;

    this.layoutInfo = { x, y, w, h, card: size, gap, bw, bh, ox, oy };
    this.cards.forEach((c) => {
      c.homeX = ox + c.col * (size + gap);
      c.homeY = oy + c.row * (size + gap);
      c.w = size;
      c.h = size;
      c.x = c.homeX;
      c.y = c.homeY;
    });
  }

  get trayRect() {
    const L = this.layoutInfo;
    const p = GAME_CONFIG.board.trayPad;
    return { x: L.ox - p, y: L.oy - p, w: L.bw + p * 2, h: L.bh + p * 2 };
  }

  // ---------------- 更新 ----------------
  update(dt, time) {
    // 预览阶段：全部翻开，倒计时后合上
    if (this.state === 'preview') {
      this.previewT += dt;
      const dur = this.level.preview || 0;
      if (this.previewT >= dur) {
        this.state = 'playing';
        this.cards.forEach((c) => { if (!c.matched) c.flipTarget = 0; });
        this.idleT = 0;
      } else {
        this.cards.forEach((c) => { if (!c.matched) c.flipTarget = 1; });
      }
    }

    if (this.state === 'playing' || this.state === 'won') {
      this.elapsed += dt;
    }

    // 计时关卡
    if (this.level.timeLimit && this.state === 'playing') {
      if (this.elapsed >= this.level.timeLimit) {
        this.state = 'lost';
        this.hooks.onLose && this.hooks.onLose();
      }
    }

    // 翻牌插值
    const spd = 1 / GAME_CONFIG.card.flipDuration;
    for (const c of this.cards) {
      if (c.flip < c.flipTarget) c.flip = Math.min(c.flipTarget, c.flip + spd * dt);
      else if (c.flip > c.flipTarget) c.flip = Math.max(c.flipTarget, c.flip - spd * dt);

      if (c.matched) c.matchedT += dt;
      if (c.wobble) {
        c.wobble.t += dt;
        if (c.wobble.t > 0.42) c.wobble = null;
      }
      if (c.shuffleT > 0) c.shuffleT = Math.max(0, c.shuffleT - dt);

      // 偷牌动画
      if (c.steal !== c.stealTarget) {
        const dir = c.stealTarget > c.steal ? 1 : -1;
        c.steal = clamp(c.steal + dir * dt * 2.6, 0, 1);
      }
      if (c.steal > 0.001) {
        const tx = this.bossMouth.x - c.w / 2;
        const ty = this.bossMouth.y - c.h / 2;
        c.alpha = c.stolen ? 1 - c.steal * 0.96 : Math.min(1, c.steal + 0.2);
        c.scale = 1 - c.steal * 0.72;
        c.x = c.homeX + (tx - c.homeX) * c.steal;
        c.y = c.homeY + (ty - c.homeY) * c.steal;
      } else {
        c.alpha = 1;
        c.scale = 1;
        c.x = c.homeX;
        c.y = c.homeY;
      }

      // 空闲卡牌轻微漂浮
      if (c.matched) {
        c.lift = Math.sin(time * 2 + c.seed * 6.28) * 1.2;
      }
    }

    // 结算配对
    if (this.resolveT > 0) {
      this.resolveT -= dt;
      if (this.resolveT <= 0) this.resolvePair();
    }

    // 失败回翻等待
    if (this.busy && this.busyT > 0) {
      this.busyT -= dt;
      if (this.busyT <= 0) {
        this.busy = false;
        this.flipped.forEach((i) => {
          const c = this.cards[i];
          if (c && !c.matched) c.flipTarget = 0;
        });
        this.flipped = [];
      }
    }

    // 提示高亮
    if (this.hintT > 0) {
      this.hintT -= dt;
      if (this.hintT <= 0) {
        this.cards.forEach((c) => { c.glow = false; });
        this.hintCard = -1;
      }
    }

    // 空闲自动提示计时
    if (this.state === 'playing' && !this.busy && this.flipped.length === 0) {
      this.idleT += dt;
    } else {
      this.idleT = 0;
    }
  }

  // ---------------- 交互 ----------------
  cardAt(px, py) {
    for (let i = this.cards.length - 1; i >= 0; i--) {
      const c = this.cards[i];
      if (c.stolen || c.matched) continue;
      if (px >= c.x && px <= c.x + c.w && py >= c.y && py <= c.y + c.h) return i;
    }
    return -1;
  }

  tryFlip(index) {
    if (this.state !== 'playing' || this.busy || this.resolveT > 0) return false;
    const c = this.cards[index];
    if (!c || c.matched || c.stolen || c.flipTarget === 1) return false;

    c.flipTarget = 1;
    c.lift = 3;
    this.flipped.push(index);
    this.idleT = 0;
    this.hooks.onFlip && this.hooks.onFlip(index);

    if (this.flipped.length === 2) {
      this.moves += 1;
      this.resolveT = GAME_CONFIG.card.flipDuration * 0.55;
    }
    return true;
  }

  resolvePair() {
    const [a, b] = this.flipped;
    const ca = this.cards[a], cb = this.cards[b];
    if (!ca || !cb) { this.flipped = []; return; }

    if (ca.foodId === cb.foodId) {
      ca.matched = true; cb.matched = true;
      ca.matchedT = 0; cb.matchedT = 0;
      ca.flip = 1; cb.flip = 1;
      ca.lift = 0; cb.lift = 0;
      this.pairsFound += 1;
      this.combo += 1;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      const bonus = GAME_CONFIG.scoring.comboStep * Math.min(this.combo - 1, GAME_CONFIG.scoring.comboMax);
      const gain = GAME_CONFIG.scoring.match + bonus;
      this.score += gain;
      this.flipped = [];
      this.hooks.onMatch && this.hooks.onMatch(ca, cb, gain, this.combo);

      if (this.pairsFound >= this.level.pairs) this.win();
    } else {
      this.combo = 0;
      ca.wobble = { t: 0, amp: 0.05 };
      cb.wobble = { t: 0, amp: 0.05 };
      this.busy = true;
      this.busyT = this.level.mismatchHold || GAME_CONFIG.card.mismatchHold;
      this.hooks.onMismatch && this.hooks.onMismatch(ca, cb);
      this.flipped = this.flipped.slice(); // 保持两卡开启，等待回翻
    }
  }

  win() {
    if (this.state === 'won') return;
    this.state = 'won';
    const sm = starMoves(this.level);
    let stars = 1;
    if (this.moves <= sm.three) stars = 3;
    else if (this.moves <= sm.two) stars = 2;
    // 时间奖励
    let timeBonus = 0;
    if (this.level.timeLimit) {
      timeBonus = Math.max(0, Math.round((this.level.timeLimit - this.elapsed) * GAME_CONFIG.scoring.timeBonusPerSec));
    }
    const starBonus = (stars - 1) * 150;
    const perfect = this.moves === this.level.pairs;
    if (perfect) this.score += 300;
    this.score += timeBonus + starBonus;
    this.result = {
      score: this.score,
      moves: this.moves,
      time: this.elapsed,
      stars,
      perfect,
      timeBonus,
      maxCombo: this.maxCombo,
    };
    this.hooks.onWin && this.hooks.onWin(this.result);
  }

  // ---------------- 道具 ----------------
  useHint() {
    if (this.hintsLeft <= 0 || this.state !== 'playing') return false;
    // 找一对未配对的卡
    const groups = {};
    this.cards.forEach((c, i) => {
      if (c.matched || c.stolen) return;
      (groups[c.foodId] = groups[c.foodId] || []).push(i);
    });
    let pair = null;
    for (const k in groups) {
      if (groups[k].length >= 2) { pair = groups[k].slice(0, 2); break; }
    }
    if (!pair) return false;
    this.hintsLeft -= 1;
    this.hintT = GAME_CONFIG.hint.peekSeconds;
    this.hintPair = pair;
    pair.forEach((i, k) => {
      const c = this.cards[i];
      c.flipTarget = 1;
      c.glow = true;
      setTimeout(() => {
        if (this.state === 'playing' && !c.matched && this.flipped.indexOf(i) < 0) c.flipTarget = 0;
      }, GAME_CONFIG.hint.peekSeconds * 1000);
    });
    // 短暂展示后恢复
    setTimeout(() => {
      pair.forEach((i) => {
        const c = this.cards[i];
        if (!c.matched && this.flipped.indexOf(i) < 0) c.flipTarget = 0;
      });
    }, GAME_CONFIG.hint.peekSeconds * 1000);
    this.hooks.onHint && this.hooks.onHint(pair);
    return true;
  }

  useShuffle() {
    if (this.shufflesLeft <= 0 || this.state !== 'playing' || this.busy) return false;
    this.shufflesLeft -= 1;
    this.shuffleRemaining();
    this.hooks.onShuffle && this.hooks.onShuffle();
    return true;
  }

  // 重排未配对的牌（BOSS 也会调用）
  shuffleRemaining() {
    const idxs = [];
    this.cards.forEach((c, i) => {
      if (!c.matched && !c.stolen) idxs.push(i);
    });
    if (idxs.length < 2) return;
    const foods = idxs.map((i) => this.cards[i].foodId);
    shuffle(foods);
    idxs.forEach((i, k) => {
      const c = this.cards[i];
      c.foodId = foods[k];
      c.flipTarget = 0;
      c.shuffleT = 0.5;
    });
    // 若正有翻开的卡，重置
    this.flipped = [];
    this.busy = false;
    this.busyT = 0;
  }

  // BOSS 偷牌：返回被偷的卡索引
  stealCard() {
    const candidates = [];
    this.cards.forEach((c, i) => {
      if (!c.matched && !c.stolen && c.flip < 0.5) candidates.push(i);
    });
    if (!candidates.length) return -1;
    const i = candidates[Math.floor(Math.random() * candidates.length)];
    const c = this.cards[i];
    c.stolen = true;
    c.stealTarget = 1;
    // 从待翻列表移除
    this.flipped = this.flipped.filter((k) => k !== i);
    return i;
  }

  returnStolen(index) {
    const c = this.cards[index];
    if (!c) return;
    c.stealTarget = 0;
    setTimeout(() => {
      c.stolen = false;
      c.flip = 0;
      c.flipTarget = 0;
      c.steal = 0;
    }, 380);
  }

  get remainingPairs() {
    return this.level.pairs - this.pairsFound;
  }

  get timeLeft() {
    if (!this.level.timeLimit) return null;
    return Math.max(0, this.level.timeLimit - this.elapsed);
  }
}
