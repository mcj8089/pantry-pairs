// =============================================================
// 卡牌美术与翻牌渲染 (Card Art & Flip Renderer)
// 牌面：奶油纸面 + 木质描边 + 食物插画 + 柔和光晕
// 牌背：天空云朵插画 + 锯齿徽章 + 动态高光
// =============================================================
import { C, rgba, clamp, TAU } from './palette.js';
import { lin, rad, roundRect, smooth, stroke, speckle, blobGloss } from './shapes.js';
import { getFoodSprite, foodAccent, FOODS } from './food.js';

const faceCache = new Map();
let backCache = null;
let shadowCache = null;
const RES = 256;

// 四角花纹
function cornerFlourish(ctx, x, y, s, flipX, flipY) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(s * 0.55, 0, s, s * 0.45, s, s);
  ctx.strokeStyle = 'rgba(150,100,52,.42)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(s * 0.82, s * 0.82, s * 0.13, 0, TAU);
  ctx.fillStyle = 'rgba(150,100,52,.5)';
  ctx.fill();
  ctx.restore();
}

function buildFace(foodId) {
  const size = RES;
  const cv = document.createElement('canvas');
  cv.width = size; cv.height = size;
  const ctx = cv.getContext('2d');
  const pad = 6;
  const w = size - pad * 2;
  const r = size * 0.15;
  const accent = foodAccent(foodId);

  // ---- 外框（木质压边）----
  ctx.save();
  roundRect(ctx, pad, pad, w, w, r);
  ctx.fillStyle = lin(ctx, pad, pad, pad + w, pad + w,
    [[0, '#E7C08A'], [0.35, '#F7E2BD'], [0.7, '#DCAE74'], [1, '#B97F45']]);
  ctx.fill();
  ctx.restore();

  // ---- 内层纸面 ----
  const ip = pad + 7;
  const iw = size - ip * 2;
  const ir = r * 0.86;
  ctx.save();
  roundRect(ctx, ip, ip, iw, iw, ir);
  ctx.fillStyle = rad(ctx, ip + iw * 0.3, ip + iw * 0.2, 8, ip + iw * 0.5, ip + iw * 0.55, iw * 0.8,
    [[0, '#FFFDF6'], [0.55, '#FDF3DF'], [1, '#F2E0BE']]);
  ctx.fill();
  ctx.clip();

  // 格子餐布纹理
  ctx.globalAlpha = 0.055;
  ctx.strokeStyle = '#B07A45';
  ctx.lineWidth = 1;
  const step = size * 0.075;
  for (let i = -size; i < size * 2; i += step) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i - size, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + size, size); ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // 食物同色系柔光
  const halo = rad(ctx, size * 0.5, size * 0.56, 4, size * 0.5, size * 0.56, size * 0.44,
    [[0, rgba(accent, 0.30)], [0.55, rgba(accent, 0.13)], [1, rgba(accent, 0)]]);
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  // 细微纸纹
  speckle(ctx, size / 2, size / 2, size * 0.42, size * 0.42, 40, '#B98A52', 91, 0.5, 0.10);

  // 内阴影（四周压暗）
  const vg = rad(ctx, size / 2, size / 2, size * 0.3, size / 2, size / 2, size * 0.62,
    [[0, 'rgba(120,70,30,0)'], [1, 'rgba(120,70,30,.18)']]);
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, size, size);
  ctx.restore();

  // ---- 食物插画 ----
  const sprite = getFoodSprite(foodId, 220);
  const fs = size * 0.84;
  ctx.save();
  // 食物投影
  ctx.globalAlpha = 0.18;
  ctx.filter = 'blur(4px)';
  ctx.drawImage(sprite, (size - fs) / 2, (size - fs) / 2 + 8, fs, fs);
  ctx.filter = 'none';
  ctx.globalAlpha = 1;
  ctx.drawImage(sprite, (size - fs) / 2, (size - fs) / 2, fs, fs);
  ctx.restore();

  // ---- 内边框 ----
  ctx.save();
  roundRect(ctx, ip + 4, ip + 4, iw - 8, iw - 8, ir * 0.9);
  ctx.strokeStyle = 'rgba(160,110,60,.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // 四角花纹
  const cs = size * 0.07;
  cornerFlourish(ctx, ip + 12, ip + 12, cs, false, false);
  cornerFlourish(ctx, size - ip - 12, ip + 12, cs, true, false);
  cornerFlourish(ctx, ip + 12, size - ip - 12, cs, false, true);
  cornerFlourish(ctx, size - ip - 12, size - ip - 12, cs, true, true);

  // ---- 外描边 ----
  ctx.save();
  roundRect(ctx, pad + 1, pad + 1, w - 2, w - 2, r);
  stroke(ctx, '#8A5423', 3);
  roundRect(ctx, pad + 4.5, pad + 4.5, w - 9, w - 9, r * 0.94);
  stroke(ctx, 'rgba(255,244,218,.65)', 1.6);
  ctx.restore();

  return cv;
}

function buildBack() {
  const size = RES;
  const cv = document.createElement('canvas');
  cv.width = size; cv.height = size;
  const ctx = cv.getContext('2d');
  const pad = 6;
  const w = size - pad * 2;
  const r = size * 0.15;

  // 外框
  roundRect(ctx, pad, pad, w, w, r);
  ctx.fillStyle = lin(ctx, pad, pad, pad + w, pad + w,
    [[0, '#EBC795'], [0.35, '#F9E6C3'], [0.7, '#DFB27A'], [1, '#B98046']]);
  ctx.fill();

  const ip = pad + 7;
  const iw = size - ip * 2;
  const ir = r * 0.86;

  // 天空
  ctx.save();
  roundRect(ctx, ip, ip, iw, iw, ir);
  ctx.clip();
  const sky = lin(ctx, 0, ip, 0, size - ip,
    [[0, '#B9E7FB'], [0.35, '#7FCDF0'], [0.7, '#4AA6D6'], [1, '#2E7FBB']]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, size, size);

  // 太阳光晕
  const sun = rad(ctx, size * 0.74, size * 0.26, 2, size * 0.74, size * 0.26, size * 0.42,
    [[0, 'rgba(255,246,214,.9)'], [0.35, 'rgba(255,236,180,.35)'], [1, 'rgba(255,236,180,0)']]);
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, size, size);

  // 云朵（三组，贝塞尔蓬松造型）
  const cloud = (cx, cy, s, alpha) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.globalAlpha = alpha;
    const g = lin(ctx, 0, -18, 0, 12, [[0, '#FFFFFF'], [0.7, '#F4FBFF'], [1, '#D9EFFA']]);
    ctx.beginPath();
    ctx.moveTo(-30, 8);
    ctx.bezierCurveTo(-40, 6, -40, -6, -30, -8);
    ctx.bezierCurveTo(-30, -20, -14, -24, -8, -15);
    ctx.bezierCurveTo(-4, -26, 14, -26, 17, -12);
    ctx.bezierCurveTo(28, -14, 33, -4, 29, 4);
    ctx.bezierCurveTo(30, 10, 20, 12, 12, 10);
    ctx.bezierCurveTo(4, 14, -18, 14, -30, 8);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    // 云底阴影
    ctx.globalAlpha = alpha * 0.5;
    ctx.beginPath();
    ctx.ellipse(0, 8, 24, 4, 0, 0, TAU);
    ctx.fillStyle = 'rgba(190,224,240,.8)';
    ctx.fill();
    ctx.restore();
  };
  cloud(size * 0.30, size * 0.30, 0.95, 0.95);
  cloud(size * 0.72, size * 0.42, 0.62, 0.75);
  cloud(size * 0.24, size * 0.60, 0.55, 0.55);

  // 星星点缀
  const stars = [[0.72, 0.16], [0.84, 0.30], [0.18, 0.46], [0.80, 0.66], [0.35, 0.76]];
  for (const [sx, sy] of stars) {
    ctx.save();
    ctx.translate(size * sx, size * sy);
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU - Math.PI / 2;
      const rr = i % 2 === 0 ? 4.2 : 1.5;
      const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = '#FFF9E4';
    ctx.fill();
    ctx.restore();
  }

  // 斜向高光
  ctx.globalAlpha = 0.18;
  const sheen = lin(ctx, 0, 0, size, size,
    [[0, 'rgba(255,255,255,0)'], [0.42, 'rgba(255,255,255,.9)'], [0.52, 'rgba(255,255,255,0)']]);
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, size, size);
  ctx.globalAlpha = 1;
  ctx.restore();

  // ---- 中央锯齿徽章 ----
  const cx = size / 2, cy = size / 2;
  const R = size * 0.205;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  const spikes = 26;
  for (let i = 0; i < spikes * 2; i++) {
    const a = (Math.PI * i) / spikes - Math.PI / 2;
    const rr = i % 2 === 0 ? R : R * 0.9;
    const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, -R, 0, R, [[0, '#FFF3D6'], [1, '#E9BE7F']]);
  ctx.fill();
  stroke(ctx, '#8A5423', 2);
  // 内圈
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.72, 0, TAU);
  ctx.fillStyle = rad(ctx, -R * 0.2, -R * 0.25, 2, 0, 0, R * 0.8,
    [[0, '#FFFFFF'], [1, '#FBEACB']]);
  ctx.fill();
  // 厨师帽
  ctx.save();
  ctx.scale(R / 30, R / 30);
  ctx.beginPath();
  ctx.moveTo(-11, 6);
  ctx.bezierCurveTo(-17, 3, -16, -6, -9, -7);
  ctx.bezierCurveTo(-11, -15, -1, -18, 2, -12);
  ctx.bezierCurveTo(6, -19, 17, -14, 15, -6);
  ctx.bezierCurveTo(22, -5, 22, 4, 15, 6);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, -18, 0, 8, [[0, '#FFFFFF'], [1, '#F3DDB6']]);
  ctx.fill();
  stroke(ctx, '#8A5423', 1.6);
  // 帽带
  ctx.beginPath();
  ctx.moveTo(-11, 6);
  ctx.lineTo(-11, 11);
  ctx.bezierCurveTo(-4, 13, 4, 13, 11, 11);
  ctx.lineTo(11, 6);
  ctx.closePath();
  ctx.fillStyle = '#F5E3C4';
  ctx.fill();
  stroke(ctx, '#8A5423', 1.5);
  // 字母 P
  ctx.fillStyle = '#8A5423';
  ctx.font = '800 11px "Trebuchet MS", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('P', 0, 11.5);
  ctx.restore();
  ctx.restore();

  // 内边框
  ctx.save();
  roundRect(ctx, ip + 4, ip + 4, iw - 8, iw - 8, ir * 0.9);
  ctx.strokeStyle = 'rgba(255,246,222,.45)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  roundRect(ctx, pad + 1, pad + 1, w - 2, w - 2, r);
  stroke(ctx, '#8A5423', 3);
  roundRect(ctx, pad + 4.5, pad + 4.5, w - 9, w - 9, r * 0.94);
  stroke(ctx, 'rgba(255,244,218,.7)', 1.6);
  ctx.restore();

  return cv;
}

function buildShadow() {
  const size = RES;
  const cv = document.createElement('canvas');
  cv.width = size; cv.height = size;
  const ctx = cv.getContext('2d');
  ctx.shadowColor = 'rgba(46,24,8,0.55)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#000';
  roundRect(ctx, 40, 40, size - 80, size - 80, size * 0.14);
  ctx.fill();
  // 挖掉实体部分，只留柔和投影
  ctx.globalCompositeOperation = 'destination-out';
  roundRect(ctx, 44, 40, size - 88, size - 88, size * 0.13);
  ctx.fill();
  return cv;
}

export function getFaceSprite(foodId) {
  if (!faceCache.has(foodId)) faceCache.set(foodId, buildFace(foodId));
  return faceCache.get(foodId);
}

export function getBackSprite() {
  if (!backCache) backCache = buildBack();
  return backCache;
}

export function getShadowSprite() {
  if (!shadowCache) shadowCache = buildShadow();
  return shadowCache;
}

// =============================================================
// 逐帧绘制一张卡牌
// card: { x, y, w, h, flip, lift, wobble, rot, scale, matched, matchedT,
//         hover, alpha, glow, stolen }
// =============================================================
export function drawCard(ctx, card, time) {
  const w = card.w * (card.scale == null ? 1 : card.scale);
  const h = card.h * (card.scale == null ? 1 : card.scale);
  if (w <= 0 || h <= 0) return;

  const cx = card.x + card.w / 2;
  const cy = card.y + card.h / 2;
  const flip = clamp(card.flip, 0, 1);
  const ang = flip * Math.PI;
  const sx = Math.max(0.035, Math.abs(Math.cos(ang)));
  const isFront = flip > 0.5;
  const lift = (card.lift || 0) + Math.sin(ang) * 10;
  const alpha = card.alpha == null ? 1 : card.alpha;

  // 已配对漂浮
  let floatY = 0;
  let glowPulse = 0;
  if (card.matched) {
    floatY = Math.sin(time * 1.8 + card.seed * 6.28) * 1.6;
    glowPulse = 0.5 + 0.5 * Math.sin(time * 2.2 + card.seed * 6.28);
  }
  if (card.glow) glowPulse = Math.max(glowPulse, 1);

  ctx.save();
  ctx.globalAlpha = alpha;

  // 投影
  const sh = getShadowSprite();
  const shScale = (w / RES) * (1.1 + lift * 0.004);
  ctx.save();
  ctx.globalAlpha = alpha * (0.55 + Math.min(0.35, lift * 0.012));
  ctx.translate(cx, cy + h * 0.06 + lift * 0.5 + floatY);
  ctx.scale(shScale, shScale);
  ctx.drawImage(sh, -RES / 2, -RES / 2);
  ctx.restore();

  // 配对光晕
  if (card.matched || card.glow) {
    ctx.save();
    ctx.globalAlpha = alpha * (card.matched ? 0.30 + glowPulse * 0.25 : 0.5);
    const gg = ctx.createRadialGradient(cx, cy + floatY, w * 0.2, cx, cy + floatY, w * 0.78);
    const accent = foodAccent(card.foodId || 'toast');
    gg.addColorStop(0, rgba(accent, 0.55));
    gg.addColorStop(0.6, rgba(accent, 0.18));
    gg.addColorStop(1, rgba(accent, 0));
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.ellipse(cx, cy + floatY, w * 0.78, h * 0.78, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // 主体
  ctx.save();
  ctx.translate(cx, cy - lift + floatY);
  if (card.rot) ctx.rotate(card.rot);
  if (card.wobble) ctx.rotate(Math.sin(card.wobble.t * 26) * card.wobble.amp);
  const bob = card.hover ? -4 : 0;
  ctx.translate(0, bob);
  ctx.scale(sx, 1 + Math.sin(ang) * 0.04);

  const sprite = isFront ? getFaceSprite(card.foodId || 'toast') : getBackSprite();
  ctx.drawImage(sprite, -w / 2, -h / 2, w, h);

  // 翻牌过程光影
  const shade = Math.sin(ang);
  if (shade > 0.02) {
    ctx.save();
    roundRect(ctx, -w / 2, -h / 2, w, h, w * 0.15);
    ctx.clip();
    ctx.globalAlpha = shade * 0.28;
    ctx.fillStyle = '#3A2210';
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.globalAlpha = shade * 0.22;
    const gl = lin(ctx, -w / 2, -h / 2, w / 2, h / 2,
      [[0, 'rgba(255,255,255,.9)'], [0.5, 'rgba(255,255,255,0)']]);
    ctx.fillStyle = gl;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }

  // 已配对盖章
  if (card.matched && card.matchedT > 0.35) {
    const k = clamp((card.matchedT - 0.35) / 0.3, 0, 1);
    ctx.save();
    ctx.globalAlpha = k * 0.95;
    ctx.translate(w * 0.30, -h * 0.30);
    ctx.rotate(-0.25);
    ctx.scale(0.8 + (1 - k) * 0.5, 0.8 + (1 - k) * 0.5);
    // 小印章：星形 + 圆环
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.105, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(46,127,118,.85)';
    ctx.lineWidth = Math.max(1.2, w * 0.012);
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU - Math.PI / 2;
      const rr = i % 2 === 0 ? w * 0.062 : w * 0.027;
      const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = '#2E7F76';
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
  ctx.restore();
}

// 预热所有牌面精灵（避免首次翻牌卡顿）
export function warmupCardSprites() {
  getBackSprite();
  getShadowSprite();
  for (const id of Object.keys(FOODS)) getFaceSprite(id);
}
