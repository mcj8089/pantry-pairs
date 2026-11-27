// =============================================================
// 特效系统 (Particles & Feedback)
// 配对星火、失败烟雾、过关彩带、扩散光环、飘字。
// 全部为完整造型（星形/彩纸/软雾）+ 生命周期动画。
// =============================================================
import { TAU, rgba, clamp, rng } from './palette.js';

export class Effects {
  constructor(max = 320) {
    this.max = max;
    this.parts = [];
    this.texts = [];
    this.rings = [];
    this.flash = 0;
    this.flashColor = '#FF6B4A';
    this.shake = 0;
    this._seed = 7;
  }

  _rnd() {
    this._seed = (this._seed * 16807) % 2147483647;
    return this._seed / 2147483647;
  }

  reset() {
    this.parts.length = 0;
    this.texts.length = 0;
    this.rings.length = 0;
    this.flash = 0;
    this.shake = 0;
  }

  _push(p) {
    if (this.parts.length >= this.max) this.parts.shift();
    this.parts.push(p);
  }

  // 配对成功：星火 + 碎屑
  matchBurst(x, y, color, power = 1) {
    const n = Math.round(16 * power);
    for (let i = 0; i < n; i++) {
      const a = this._rnd() * TAU;
      const sp = 90 + this._rnd() * 190;
      this._push({
        type: this._rnd() > 0.45 ? 'spark' : 'crumb',
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 60,
        g: 380,
        life: 0.55 + this._rnd() * 0.5,
        max: 0.55 + this._rnd() * 0.5,
        size: 2.4 + this._rnd() * 4.4,
        color: [color, '#FFF3C4', '#FFFFFF', color][Math.floor(this._rnd() * 4)],
        rot: this._rnd() * TAU,
        vr: (this._rnd() - 0.5) * 14,
        drag: 0.92,
      });
    }
    this.ring(x, y, color, 26, 0.45);
    this.ring(x, y, '#FFF3C4', 56, 0.6);
  }

  // 配对失败：烟雾 + 红闪 + 震屏
  mismatchPuff(x, y) {
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (this._rnd() - 0.5) * 2.2;
      const sp = 40 + this._rnd() * 70;
      this._push({
        type: 'smoke',
        x: x + (this._rnd() - 0.5) * 24,
        y: y + (this._rnd() - 0.5) * 18,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        g: -20,
        life: 0.5 + this._rnd() * 0.4,
        max: 0.9,
        size: 10 + this._rnd() * 14,
        color: 'rgba(120,90,70,0.5)',
        rot: 0,
        vr: 0,
        drag: 0.9,
      });
    }
    this.flash = 0.45;
    this.flashColor = '#E24E3A';
    this.shake = 9;
  }

  // 过关彩带
  confetti(W, H, count = 90) {
    const colors = ['#FF7A59', '#F2B233', '#2E7F76', '#FF9CC1', '#7FC8F2', '#FFF3C4'];
    for (let i = 0; i < count; i++) {
      this._push({
        type: 'confetti',
        x: this._rnd() * W,
        y: -20 - this._rnd() * H * 0.5,
        vx: (this._rnd() - 0.5) * 90,
        vy: 60 + this._rnd() * 130,
        g: 40,
        life: 2.6 + this._rnd() * 1.8,
        max: 4.4,
        size: 4 + this._rnd() * 6,
        color: colors[Math.floor(this._rnd() * colors.length)],
        rot: this._rnd() * TAU,
        vr: (this._rnd() - 0.5) * 10,
        drag: 0.995,
      });
    }
  }

  // BOSS 技能：紫色烟雾
  bossPuff(x, y) {
    for (let i = 0; i < 16; i++) {
      const a = this._rnd() * TAU;
      this._push({
        type: 'smoke',
        x: x + (this._rnd() - 0.5) * 40,
        y: y + (this._rnd() - 0.5) * 30,
        vx: Math.cos(a) * 30,
        vy: Math.sin(a) * 30 - 20,
        g: -14,
        life: 0.8 + this._rnd() * 0.6,
        max: 1.4,
        size: 16 + this._rnd() * 22,
        color: 'rgba(120,80,160,0.35)',
        rot: 0,
        vr: 0,
        drag: 0.94,
      });
    }
    this.ring(x, y, '#A97BD8', 70, 0.7);
  }

  ring(x, y, color, maxR, life) {
    this.rings.push({ x, y, color, r: 4, maxR, t: 0, life });
  }

  floatText(x, y, text, color = '#FFF3C4', size = 26) {
    this.texts.push({ x, y, text, color, size, t: 0, life: 1.15 });
  }

  update(dt) {
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.life -= dt;
      if (p.life <= 0) { this.parts.splice(i, 1); continue; }
      p.vy += p.g * dt;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const tx = this.texts[i];
      tx.t += dt;
      tx.y -= 54 * dt;
      if (tx.t >= tx.life) this.texts.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.t += dt;
      if (r.t >= r.life) this.rings.splice(i, 1);
    }
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2.6);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 42);
  }

  draw(ctx, W, H) {
    // 扩散光环
    for (const r of this.rings) {
      const k = clamp(r.t / r.life, 0, 1);
      const rad = r.r + (r.maxR - r.r) * (1 - Math.pow(1 - k, 3));
      ctx.save();
      ctx.globalAlpha = (1 - k) * 0.75;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3.5 * (1 - k) + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = (1 - k) * 0.18;
      ctx.lineWidth = 10 * (1 - k) + 2;
      ctx.stroke();
      ctx.restore();
    }

    // 粒子
    for (const p of this.parts) {
      const k = clamp(p.life / p.max, 0, 1);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = k;
      if (p.type === 'spark') {
        ctx.rotate(p.rot);
        const s = p.size * (0.6 + k * 0.7);
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU;
          const rr = i % 2 === 0 ? s : s * 0.36;
          const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.globalAlpha = k * 0.4;
        ctx.beginPath();
        ctx.arc(0, 0, s * 1.8, 0, TAU);
        ctx.fillStyle = p.color;
        ctx.fill();
      } else if (p.type === 'crumb') {
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(-p.size, -p.size * 0.5);
        ctx.lineTo(p.size * 0.8, -p.size * 0.8);
        ctx.lineTo(p.size, p.size * 0.6);
        ctx.lineTo(-p.size * 0.6, p.size);
        ctx.closePath();
        ctx.fill();
      } else if (p.type === 'confetti') {
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        const wob = Math.abs(Math.cos(p.rot * 1.4));
        ctx.fillRect(-p.size / 2, -p.size * 0.28 * wob, p.size, p.size * 0.56 * wob + 1.5);
      } else {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size);
        g.addColorStop(0, p.color);
        g.addColorStop(1, 'rgba(120,90,70,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    // 飘字
    for (const tx of this.texts) {
      const k = tx.t / tx.life;
      const pop = k < 0.18 ? 0.6 + (k / 0.18) * 0.55 : 1.15 - Math.min(0.15, (k - 0.18) * 0.4);
      ctx.save();
      ctx.globalAlpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
      ctx.translate(tx.x, tx.y);
      ctx.scale(pop, pop);
      ctx.font = `800 ${tx.size}px "Trebuchet MS", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(60,32,12,.55)';
      ctx.strokeText(tx.text, 0, 0);
      ctx.fillStyle = tx.color;
      ctx.fillText(tx.text, 0, 0);
      ctx.restore();
    }

    // 全屏闪光
    if (this.flash > 0.001) {
      ctx.save();
      ctx.globalAlpha = this.flash * 0.22;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }
}
