// =============================================================
// 引导视觉 (Guides)
// 呼吸光环、指向箭头、拾取高亮 —— 设计化完整造型，非几何占位。
// =============================================================
import { TAU, rgba } from './palette.js';
import { lin, rad } from './shapes.js';

// 呼吸光环：多层柔光 + 旋转光点
export function drawBreathRing(ctx, cx, cy, w, h, time, color = '#FFD46B') {
  const pulse = 0.5 + 0.5 * Math.sin(time * 3.0);
  const grow = 6 + pulse * 8;
  ctx.save();
  ctx.translate(cx, cy);

  // 外柔光
  ctx.save();
  ctx.globalAlpha = 0.35 + pulse * 0.25;
  const g = ctx.createRadialGradient(0, 0, Math.min(w, h) * 0.32, 0, 0, Math.max(w, h) * 0.72);
  g.addColorStop(0, rgba(color, 0));
  g.addColorStop(0.62, rgba(color, 0.35));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, w / 2 + grow + 16, h / 2 + grow + 16, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  // 主体环（圆角矩形描边，双层）
  const rr = Math.min(w, h) * 0.16;
  const rw = w / 2 + grow;
  const rh = h / 2 + grow;
  const ringPath = () => {
    ctx.beginPath();
    ctx.moveTo(-rw + rr, -rh);
    ctx.arcTo(rw, -rh, rw, rh, rr);
    ctx.arcTo(rw, rh, -rw, rh, rr);
    ctx.arcTo(-rw, rh, -rw, -rh, rr);
    ctx.arcTo(-rw, -rh, rw, -rh, rr);
    ctx.closePath();
  };
  ringPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.4;
  ctx.globalAlpha = 0.85;
  ctx.stroke();

  ctx.globalAlpha = 0.28 + pulse * 0.2;
  ctx.lineWidth = 11;
  ctx.stroke();

  // 四个角的光点（沿环旋转）
  for (let i = 0; i < 4; i++) {
    const a = time * 1.1 + (i / 4) * TAU;
    const px = Math.cos(a) * (rw * 0.96);
    const py = Math.sin(a) * (rh * 0.96);
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(time * 4 + i);
    ctx.beginPath();
    ctx.arc(px, py, 2.4, 0, TAU);
    ctx.fillStyle = '#FFF6D2';
    ctx.fill();
  }
  ctx.restore();
}

// 弹跳箭头（指向卡牌）
export function drawArrow(ctx, x, y, time, color = '#FFD46B') {
  const bob = Math.sin(time * 4) * 5;
  ctx.save();
  ctx.translate(x, y + bob);
  // 柔和落影
  ctx.globalAlpha = 0.18;
  ctx.beginPath();
  ctx.ellipse(0, 26 - bob, 12, 4, 0, 0, TAU);
  ctx.fillStyle = '#3A2210';
  ctx.fill();
  ctx.globalAlpha = 1;

  // 箭头主体（胖水滴 + 尖角）
  ctx.beginPath();
  ctx.moveTo(0, 22);
  ctx.bezierCurveTo(-6, 12, -14, 6, -14, -4);
  ctx.bezierCurveTo(-14, -12, -7, -17, 0, -17);
  ctx.bezierCurveTo(7, -17, 14, -12, 14, -4);
  ctx.bezierCurveTo(14, 6, 6, 12, 0, 22);
  ctx.closePath();
  const g = lin(ctx, 0, -17, 0, 22, [[0, '#FFF0B8'], [0.45, color], [1, '#E79A2E']]);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = '#8A5423';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // 高光
  ctx.beginPath();
  ctx.ellipse(-4.5, -7, 4, 6, -0.35, 0, TAU);
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.fill();

  // 中央感叹号
  ctx.fillStyle = '#7A4218';
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(-1.6, -9, 3.2, 8, 1.6) : ctx.rect(-1.6, -9, 3.2, 8);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 3.4, 1.7, 0, TAU);
  ctx.fill();
  ctx.restore();
}

// 可交互点呼吸高亮（按钮/道具）
export function drawPulseDot(ctx, x, y, r, time, color = '#FFD46B') {
  const p = 0.5 + 0.5 * Math.sin(time * 3.4);
  ctx.save();
  ctx.translate(x, y);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * (2.2 + p));
  g.addColorStop(0, rgba(color, 0.55));
  g.addColorStop(0.5, rgba(color, 0.22));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r * (2.2 + p), 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}
