// =============================================================
// 场景美术 (Scene Art) — 暖心厨房
// 分层绘制：墙面 -> 瓷砖挡板 -> 窗户/窗帘 -> 货架/罐子 -> 吊灯 -> 台面。
// 全部使用路径 + 渐变 + 光影，构建有景深的插画背景。
// 场景只渲染一次到离屏 canvas，运行时按尺寸缩放，性能开销极低。
// =============================================================
import { C, rgba, rng, TAU } from './palette.js';
import { lin, rad, roundRect, smooth, stroke, speckle, blobGloss } from './shapes.js';

function woodGrad(ctx, x0, y0, x1, y1, light, mid, dark) {
  return lin(ctx, x0, y0, x1, y1, [[0, light], [0.45, mid], [1, dark]]);
}

// 木纹线
function grain(ctx, x, y, w, h, seed, count, alpha, horizontal = true) {
  const r = rng(seed);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const t = r();
    ctx.beginPath();
    ctx.globalAlpha = alpha * (0.4 + r() * 0.6);
    ctx.strokeStyle = r() > 0.5 ? '#8A5423' : '#F0C992';
    ctx.lineWidth = 0.6 + r() * 1.2;
    if (horizontal) {
      const yy = y + t * h;
      ctx.moveTo(x, yy);
      ctx.bezierCurveTo(x + w * 0.3, yy + (r() - 0.5) * 4, x + w * 0.6, yy + (r() - 0.5) * 4, x + w, yy + (r() - 0.5) * 3);
    } else {
      const xx = x + t * w;
      ctx.moveTo(xx, y);
      ctx.bezierCurveTo(xx + (r() - 0.5) * 4, y + h * 0.3, xx + (r() - 0.5) * 4, y + h * 0.6, xx + (r() - 0.5) * 3, y + h);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------- 墙面 ----------------
function drawWall(ctx, W, H) {
  const g = lin(ctx, 0, 0, W * 0.4, H,
    [[0, '#F8E8CC'], [0.4, '#F0D9B4'], [0.75, '#E3C39A'], [1, '#CFA97C']]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // 窗光晕
  const glow = rad(ctx, 0.2 * W, 0.28 * H, 10, 0.2 * W, 0.28 * H, Math.max(W, H) * 0.62,
    [[0, 'rgba(255,248,226,.85)'], [0.35, 'rgba(255,240,205,.32)'], [1, 'rgba(255,240,205,0)']]);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // 灰泥肌理
  speckle(ctx, W * 0.5, H * 0.4, W * 0.5, H * 0.45, 120, '#C79A68', 77, 0.7, 0.12);
  speckle(ctx, W * 0.5, H * 0.4, W * 0.5, H * 0.45, 90, '#FFF3DA', 88, 0.8, 0.14);
}

// ---------------- 瓷砖挡板 ----------------
function drawBacksplash(ctx, W, H, top) {
  const y0 = top;
  const y1 = H * 0.76;
  const h = y1 - y0;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y0, W, h);
  ctx.clip();
  ctx.fillStyle = lin(ctx, 0, y0, 0, y1, [[0, '#FBF0DA'], [1, '#F2E0C2']]);
  ctx.fillRect(0, y0, W, h);

  const tw = Math.max(54, W / 16);
  const th = tw * 0.92;
  const r = rng(301);
  for (let row = 0; row * th < h + th; row++) {
    for (let col = -1; col * tw < W + tw; col++) {
      const x = col * tw + (row % 2 ? tw / 2 : 0);
      const y = y0 + row * th;
      ctx.save();
      ctx.globalAlpha = 0.35 + r() * 0.35;
      ctx.fillStyle = r() > 0.5 ? '#FFF8E9' : '#F6E7CC';
      roundRect(ctx, x + 2, y + 2, tw - 4, th - 4, 4);
      ctx.fill();
      // 釉面高光
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      roundRect(ctx, x + 5, y + 4, (tw - 10) * 0.55, (th - 8) * 0.3, 3);
      ctx.fill();
      ctx.restore();
    }
  }
  // 勾缝
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = '#C9A87B';
  ctx.lineWidth = 1.4;
  for (let row = 0; row * th < h; row++) {
    const y = y0 + row * th;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  for (let col = 0; col * tw < W + tw; col++) {
    for (let row = 0; row * th < h; row++) {
      const x = col * tw + (row % 2 ? tw / 2 : 0);
      ctx.beginPath(); ctx.moveTo(x, y0 + row * th); ctx.lineTo(x, y0 + (row + 1) * th); ctx.stroke();
    }
  }
  ctx.restore();

  // 顶部木质压条
  const railH = Math.max(9, H * 0.012);
  ctx.fillStyle = woodGrad(ctx, 0, y0 - railH, 0, y0 + 2, '#E7BC86', '#C48C50', '#8E5A27');
  roundRect(ctx, 0, y0 - railH, W, railH + 4, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,240,210,.5)';
  ctx.fillRect(0, y0 - railH + 1, W, 1.4);
}

// ---------------- 窗户 ----------------
function drawWindow(ctx, W, H) {
  const ww = Math.min(W * 0.235, H * 0.42);
  const wh = ww * 1.18;
  const wx = W * 0.055;
  const wy = H * 0.075;
  const frame = Math.max(7, ww * 0.055);

  // 窗下阴影
  ctx.save();
  ctx.shadowColor = 'rgba(90,55,24,.30)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#B98A56';
  roundRect(ctx, wx - frame * 1.4, wy - frame * 1.4, ww + frame * 2.8, wh + frame * 2.8, frame * 2.2);
  ctx.fill();
  ctx.restore();

  // 外框
  roundRect(ctx, wx - frame * 1.4, wy - frame * 1.4, ww + frame * 2.8, wh + frame * 2.8, frame * 2.2);
  ctx.fillStyle = woodGrad(ctx, wx, wy - frame * 2, wx, wy + wh, '#FFF0D4', '#E0B27C', '#A26A34');
  ctx.fill();
  ctx.strokeStyle = '#8A5423';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 玻璃
  ctx.save();
  roundRect(ctx, wx, wy, ww, wh, frame * 0.9);
  ctx.clip();
  // 天空
  ctx.fillStyle = lin(ctx, 0, wy, 0, wy + wh,
    [[0, '#BCE8FB'], [0.35, '#8ED5F2'], [0.72, '#5AAEDD'], [1, '#3A88BE']]);
  ctx.fillRect(wx, wy, ww, wh);
  // 太阳
  const sunX = wx + ww * 0.74, sunY = wy + wh * 0.2;
  const sg = rad(ctx, sunX, sunY, 2, sunX, sunY, ww * 0.4,
    [[0, 'rgba(255,252,232,1)'], [0.25, 'rgba(255,244,196,.7)'], [1, 'rgba(255,244,196,0)']]);
  ctx.fillStyle = sg;
  ctx.fillRect(wx, wy, ww, wh);
  ctx.beginPath();
  ctx.arc(sunX, sunY, ww * 0.06, 0, TAU);
  ctx.fillStyle = '#FFF7DC';
  ctx.fill();

  // 云
  const cloud = (cx, cy, s, a) => {
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(s, s); ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.moveTo(-26, 7);
    ctx.bezierCurveTo(-34, 4, -34, -6, -25, -7);
    ctx.bezierCurveTo(-25, -18, -10, -21, -5, -13);
    ctx.bezierCurveTo(-2, -22, 13, -22, 15, -10);
    ctx.bezierCurveTo(24, -12, 28, -3, 25, 3);
    ctx.bezierCurveTo(26, 8, 17, 10, 10, 8);
    ctx.bezierCurveTo(3, 11, -16, 11, -26, 7);
    ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, -20, 0, 10, [[0, '#FFFFFF'], [1, '#D8EEF9']]);
    ctx.fill();
    ctx.restore();
  };
  cloud(wx + ww * 0.3, wy + wh * 0.26, ww / 190, 0.95);
  cloud(wx + ww * 0.68, wy + wh * 0.44, ww / 260, 0.8);
  cloud(wx + ww * 0.24, wy + wh * 0.56, ww / 330, 0.6);

  // 远处树影
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = '#3F7C6A';
  for (let i = 0; i < 5; i++) {
    const bx = wx + ww * (0.1 + i * 0.2);
    const by = wy + wh * 0.9;
    ctx.beginPath();
    ctx.ellipse(bx, by, ww * 0.14, wh * 0.16, 0, Math.PI, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 玻璃反光
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(wx + ww * 0.05, wy + wh * 0.9);
  ctx.lineTo(wx + ww * 0.5, wy + wh * 0.05);
  ctx.lineTo(wx + ww * 0.7, wy + wh * 0.05);
  ctx.lineTo(wx + ww * 0.2, wy + wh * 0.95);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  // 窗棂
  const bar = Math.max(4, frame * 0.5);
  ctx.fillStyle = woodGrad(ctx, wx, wy, wx + ww, wy + wh, '#FFF1D8', '#E2B681', '#A56D36');
  roundRect(ctx, wx + ww / 2 - bar / 2, wy, bar, wh, bar * 0.4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,72,30,.5)'; ctx.lineWidth = 1; ctx.stroke();
  roundRect(ctx, wx, wy + wh * 0.46 - bar / 2, ww, bar, bar * 0.4);
  ctx.fill();
  ctx.stroke();
  // 窗棂高光
  ctx.fillStyle = 'rgba(255,255,255,.45)';
  ctx.fillRect(wx + ww / 2 - bar / 2 + 1, wy + 2, 1.4, wh - 4);
  ctx.fillRect(wx + 2, wy + wh * 0.46 - bar / 2 + 1, ww - 4, 1.4);

  // 内框
  roundRect(ctx, wx, wy, ww, wh, frame * 0.9);
  ctx.strokeStyle = 'rgba(110,66,28,.55)';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // 窗帘
  const curtainW = ww * 0.24;
  const drawCurtain = (x, flip) => {
    ctx.save();
    ctx.translate(x, wy - frame * 0.6);
    if (flip) ctx.scale(-1, 1);
    const hgt = wh + frame;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(curtainW * 0.9, hgt * 0.1, curtainW * 0.15, hgt * 0.55, curtainW * 1.05, hgt);
    ctx.lineTo(curtainW * 1.5, hgt);
    ctx.bezierCurveTo(curtainW * 0.7, hgt * 0.7, curtainW * 1.4, hgt * 0.4, curtainW * 0.6, 0);
    ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, 0, curtainW * 1.5, hgt,
      [[0, 'rgba(255,250,240,.92)'], [0.5, 'rgba(250,232,206,.9)'], [1, 'rgba(226,198,164,.9)']]);
    ctx.fill();
    // 褶皱
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(curtainW * i * 0.3, 0);
      ctx.bezierCurveTo(curtainW * i * 0.42, hgt * 0.35, curtainW * i * 0.2, hgt * 0.7, curtainW * i * 0.36, hgt);
      ctx.strokeStyle = `rgba(190,150,110,${0.16 + i * 0.04})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();
  };
  drawCurtain(wx - frame * 0.7, false);
  drawCurtain(wx + ww + frame * 0.7, true);

  // 窗台
  const sillH = Math.max(8, frame * 1.1);
  const sillW = ww + frame * 3.4;
  ctx.save();
  ctx.shadowColor = 'rgba(90,55,24,.25)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 5;
  roundRect(ctx, wx - frame * 2, wy + wh + frame * 1.0, sillW, sillH, 4);
  ctx.fillStyle = woodGrad(ctx, 0, wy + wh, 0, wy + wh + sillH, '#F6D9AE', '#D2A067', '#9A6430');
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(255,245,220,.55)';
  ctx.fillRect(wx - frame * 2 + 3, wy + wh + frame * 1.0 + 1, sillW - 6, 1.4);

  // 窗台小盆栽
  const potX = wx + ww * 0.72;
  const potY = wy + wh + frame;
  const ps = ww * 0.13;
  ctx.save();
  ctx.translate(potX, potY);
  // 叶子
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.34;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(ps * 0.5, -ps * 1.2, ps * 1.4, -ps * 1.1, ps * 1.5, -ps * 0.2);
    ctx.bezierCurveTo(ps * 1.2, ps * 0.4, ps * 0.4, ps * 0.3, 0, 0);
    ctx.fillStyle = lin(ctx, 0, -ps, ps * 1.4, 0, [[0, '#7FBE52'], [1, '#3F7F2C']]);
    ctx.fill();
    ctx.restore();
  }
  // 花盆
  ctx.beginPath();
  ctx.moveTo(-ps * 0.55, -ps * 0.1);
  ctx.lineTo(ps * 0.55, -ps * 0.1);
  ctx.lineTo(ps * 0.42, ps * 0.62);
  ctx.bezierCurveTo(ps * 0.2, ps * 0.72, -ps * 0.2, ps * 0.72, -ps * 0.42, ps * 0.62);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, -ps * 0.5, 0, ps * 0.5, 0, [[0, '#D97F4E'], [0.5, '#C4663A'], [1, '#9E4A28']]);
  ctx.fill();
  ctx.strokeStyle = '#8A3F20'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.restore();
}

// ---------------- 吊灯 ----------------
function drawLamps(ctx, W, H) {
  const lamps = [
    { x: W * 0.43, y: H * 0.135, s: Math.min(W, H) * 0.052 },
    { x: W * 0.64, y: H * 0.105, s: Math.min(W, H) * 0.042 },
  ];
  for (const lp of lamps) {
    const { x, y, s } = lp;
    // 吊线
    ctx.beginPath();
    ctx.moveTo(x, -10);
    ctx.lineTo(x, y - s * 0.8);
    ctx.strokeStyle = '#6B4B33';
    ctx.lineWidth = 2;
    ctx.stroke();
    // 光锥
    const beam = rad(ctx, x, y + s * 0.2, s * 0.2, x, y + s * 0.2, s * 4.2,
      [[0, 'rgba(255,226,160,.30)'], [0.45, 'rgba(255,226,160,.10)'], [1, 'rgba(255,226,160,0)']]);
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.7, y);
    ctx.lineTo(x - s * 3.4, y + s * 4.6);
    ctx.lineTo(x + s * 3.4, y + s * 4.6);
    ctx.lineTo(x + s * 0.7, y);
    ctx.closePath();
    ctx.fill();
    // 灯罩
    ctx.beginPath();
    ctx.moveTo(x - s * 0.28, y - s * 0.75);
    ctx.bezierCurveTo(x - s * 0.8, y - s * 0.55, x - s * 1.05, y + s * 0.2, x - s * 0.95, y + s * 0.62);
    ctx.lineTo(x + s * 0.95, y + s * 0.62);
    ctx.bezierCurveTo(x + s * 1.05, y + s * 0.2, x + s * 0.8, y - s * 0.55, x + s * 0.28, y - s * 0.75);
    ctx.closePath();
    ctx.fillStyle = lin(ctx, x - s, y, x + s, y,
      [[0, '#3E6E66'], [0.3, '#67A79B'], [0.55, '#8FC7B8'], [1, '#2E5A54']]);
    ctx.fill();
    ctx.strokeStyle = '#24453F';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // 灯罩高光
    ctx.beginPath();
    ctx.moveTo(x - s * 0.55, y - s * 0.3);
    ctx.bezierCurveTo(x - s * 0.7, y + s * 0.1, x - s * 0.68, y + s * 0.35, x - s * 0.6, y + s * 0.5);
    ctx.strokeStyle = 'rgba(220,255,245,.35)';
    ctx.lineWidth = s * 0.12;
    ctx.stroke();
    // 灯泡光
    const b = rad(ctx, x, y + s * 0.55, 0, x, y + s * 0.55, s * 0.75,
      [[0, 'rgba(255,244,190,.95)'], [0.5, 'rgba(255,220,130,.45)'], [1, 'rgba(255,220,130,0)']]);
    ctx.fillStyle = b;
    ctx.beginPath();
    ctx.ellipse(x, y + s * 0.55, s * 0.8, s * 0.55, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y + s * 0.56, s * 0.24, s * 0.16, 0, 0, TAU);
    ctx.fillStyle = '#FFF6D0';
    ctx.fill();
  }
}

// ---------------- 货架 ----------------
function drawShelfBoard(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(80,45,18,.30)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 6;
  roundRect(ctx, x, y, w, h, 5);
  ctx.fillStyle = woodGrad(ctx, 0, y, 0, y + h, '#F3D2A4', '#CE9459', '#94592A');
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(255,240,214,.6)';
  roundRect(ctx, x + 2, y + 1.5, w - 4, 2, 2);
  ctx.fill();
  grain(ctx, x, y, w, h * 0.6, 71, 7, 0.28, true);
  // 托架
  for (const bx of [x + w * 0.14, x + w * 0.86]) {
    ctx.beginPath();
    ctx.moveTo(bx - 5, y + h);
    ctx.lineTo(bx + 5, y + h);
    ctx.lineTo(bx + 7, y + h + 18);
    ctx.bezierCurveTo(bx, y + h + 12, bx - 7, y + h + 12, bx - 7, y + h + 18);
    ctx.closePath();
    ctx.fillStyle = '#7E4A20';
    ctx.fill();
  }
}

function drawJar(ctx, x, baseY, w, h, kind) {
  const bodyW = w;
  const bodyH = h;
  ctx.save();
  // 罐内阴影
  ctx.shadowColor = 'rgba(70,40,15,.28)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  // 玻璃主体
  roundRect(ctx, x, baseY - bodyH, bodyW, bodyH, bodyW * 0.18);
  ctx.fillStyle = lin(ctx, x, baseY - bodyH, x + bodyW, baseY,
    [[0, 'rgba(240,252,255,.92)'], [0.4, 'rgba(214,240,250,.82)'], [1, 'rgba(178,214,228,.9)']]);
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, x, baseY - bodyH, bodyW, bodyH, bodyW * 0.18);
  ctx.clip();
  // 内容物
  const innerY = baseY - bodyH * 0.62;
  if (kind === 'cookies') {
    const r = bodyW * 0.19;
    const rows = 3, cols = 2;
    for (let i = 0; i < rows * cols; i++) {
      const cx = x + bodyW * (0.3 + (i % 2) * 0.4) + ((i / 2) % 2 ? 4 : 0);
      const cy = innerY + Math.floor(i / 2) * r * 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy + bodyH * 0.22, r, 0, TAU);
      ctx.fillStyle = ['#D9A05C', '#C98C48', '#E3AE6B'][i % 3];
      ctx.fill();
      ctx.fillStyle = '#6B3A1C';
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.arc(cx + Math.cos(k * 1.7) * r * 0.45, cy + bodyH * 0.22 + Math.sin(k * 1.7) * r * 0.45, r * 0.14, 0, TAU);
        ctx.fill();
      }
    }
  } else if (kind === 'pasta') {
    for (let i = 0; i < 34; i++) {
      const px = x + bodyW * (0.14 + (i % 9) * 0.095);
      const ph = bodyH * (0.36 + (i % 4) * 0.04);
      ctx.beginPath();
      ctx.moveTo(px, baseY - bodyH * 0.14);
      ctx.lineTo(px + 2, baseY - bodyH * 0.14 - ph);
      ctx.strokeStyle = ['#F2C86B', '#E8B85A', '#F7D685'][i % 3];
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
  } else {
    // 蜂蜜
    ctx.fillStyle = lin(ctx, 0, innerY, 0, baseY, [[0, '#F7C24E'], [1, '#D99A25']]);
    ctx.fillRect(x, innerY, bodyW, bodyH);
    blobGloss(ctx, x + bodyW * 0.3, innerY + bodyH * 0.14, bodyW * 0.12, bodyH * 0.18, '#FFF0B8', 0.4, -0.3);
  }
  ctx.restore();
  // 玻璃反光
  ctx.save();
  roundRect(ctx, x, baseY - bodyH, bodyW, bodyH, bodyW * 0.18);
  ctx.clip();
  ctx.globalAlpha = 0.5;
  const gl = lin(ctx, x, baseY - bodyH, x + bodyW, baseY,
    [[0, 'rgba(255,255,255,.85)'], [0.4, 'rgba(255,255,255,0)']]);
  ctx.fillStyle = gl;
  ctx.fillRect(x, baseY - bodyH, bodyW * 0.4, bodyH);
  ctx.restore();
  // 玻璃轮廓
  roundRect(ctx, x, baseY - bodyH, bodyW, bodyH, bodyW * 0.18);
  ctx.strokeStyle = 'rgba(120,160,175,.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // 盖子
  const lidH = bodyH * 0.14;
  roundRect(ctx, x - 2, baseY - bodyH - lidH, bodyW + 4, lidH, lidH * 0.45);
  ctx.fillStyle = lin(ctx, 0, baseY - bodyH - lidH, 0, baseY - bodyH,
    [[0, '#D8B07C'], [0.5, '#B98752'], [1, '#8E5E30']]);
  ctx.fill();
  ctx.strokeStyle = '#7A4A22';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // 标签
  const lw = bodyW * 0.62, lh = bodyH * 0.22;
  const lx = x + (bodyW - lw) / 2, ly = baseY - bodyH * 0.48;
  roundRect(ctx, lx, ly, lw, lh, 3);
  ctx.fillStyle = '#FBF0D8';
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,95,45,.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = 'rgba(120,80,40,.7)';
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(lx + lw * 0.16, ly + lh * (0.24 + i * 0.22), lw * (0.6 - i * 0.12), 1.5);
  }
}

function drawBowls(ctx, cx, baseY, s) {
  for (let i = 0; i < 3; i++) {
    const y = baseY - i * s * 0.42;
    const w = s * (1 - i * 0.08);
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, y);
    ctx.bezierCurveTo(cx - w / 2, y + s * 0.5, cx + w / 2, y + s * 0.5, cx + w / 2, y);
    ctx.closePath();
    ctx.fillStyle = lin(ctx, cx - w / 2, y, cx + w / 2, y + s * 0.4,
      [[0, '#F3DCC0'], [0.5, '#E3C29E'], [1, '#C49B70']]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(140,95,50,.5)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // 碗口
    ctx.beginPath();
    ctx.ellipse(cx, y, w / 2, s * 0.08, 0, 0, TAU);
    ctx.fillStyle = '#FFF3DE';
    ctx.fill();
    ctx.strokeStyle = 'rgba(140,95,50,.4)';
    ctx.stroke();
  }
}

function drawHangingHerbs(ctx, x, y, len, s) {
  // 挂绳
  ctx.beginPath();
  ctx.moveTo(x - s * 0.6, y);
  ctx.quadraticCurveTo(x, y + s * 0.2, x + s * 0.6, y);
  ctx.strokeStyle = '#8A6A44';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // 蒜头串
  for (let i = 0; i < len; i++) {
    const yy = y + i * s * 0.55 + s * 0.2;
    ctx.save();
    ctx.translate(x, yy);
    ctx.beginPath();
    ctx.moveTo(-s * 0.16, 0);
    ctx.bezierCurveTo(-s * 0.22, s * 0.28, s * 0.22, s * 0.28, s * 0.16, 0);
    ctx.bezierCurveTo(s * 0.1, -s * 0.14, -s * 0.1, -s * 0.14, -s * 0.16, 0);
    ctx.fillStyle = lin(ctx, -s * 0.2, 0, s * 0.2, s * 0.2, [[0, '#FBF1DF'], [1, '#DFC9A6']]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,110,70,.6)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.1);
    ctx.lineTo(0, s * 0.3);
    ctx.strokeStyle = 'rgba(150,110,70,.35)';
    ctx.stroke();
    ctx.restore();
  }
}

function drawShelves(ctx, W, H) {
  const right = W * 0.665;
  const sw = W * 0.30;
  const y1 = H * 0.245;
  const y2 = H * 0.475;
  const bh = Math.max(10, W * 0.011);

  drawShelfBoard(ctx, right, y1, sw, bh);
  drawShelfBoard(ctx, right, y2, sw, bh);

  // 上层：三个罐子
  const jw = sw * 0.17;
  drawJar(ctx, right + sw * 0.06, y1, jw, H * 0.125, 'cookies');
  drawJar(ctx, right + sw * 0.28, y1, jw * 1.12, H * 0.145, 'pasta');
  drawJar(ctx, right + sw * 0.56, y1, jw * 0.92, H * 0.105, 'honey');
  // 小碗
  drawBowls(ctx, right + sw * 0.82, y1 - H * 0.012, sw * 0.16);

  // 下层：碗 + 书 + 小盆栽
  drawBowls(ctx, right + sw * 0.14, y2, sw * 0.22);
  // 食谱书
  const bx = right + sw * 0.4;
  for (let i = 0; i < 3; i++) {
    const bw = sw * 0.13;
    const bh2 = H * 0.105;
    ctx.save();
    ctx.translate(bx + i * bw * 0.55, y2);
    ctx.rotate(-0.06 + i * 0.03);
    roundRect(ctx, 0, -bh2, bw, bh2, 2);
    ctx.fillStyle = ['#2E7F76', '#C25A44', '#D9A54A'][i];
    ctx.fill();
    ctx.fillStyle = 'rgba(255,248,230,.75)';
    ctx.fillRect(bw * 0.18, -bh2 * 0.72, bw * 0.64, bh2 * 0.26);
    ctx.fillStyle = 'rgba(60,40,20,.45)';
    ctx.fillRect(bw * 0.18, -bh2 * 0.34, bw * 0.5, 2);
    ctx.fillRect(bw * 0.18, -bh2 * 0.24, bw * 0.42, 2);
    ctx.restore();
  }
  // 小盆栽
  const px = right + sw * 0.82;
  ctx.save();
  ctx.translate(px, y2);
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate(-Math.PI / 2 + (i - 2) * 0.4);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(6, -18, 16, -16, 17, -2);
    ctx.bezierCurveTo(13, 5, 4, 4, 0, 0);
    ctx.fillStyle = lin(ctx, 0, -14, 14, 0, [[0, '#82C05A'], [1, '#3F7F2C']]);
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(-9, 0);
  ctx.lineTo(9, 0);
  ctx.lineTo(7, 14);
  ctx.bezierCurveTo(3, 16, -3, 16, -7, 14);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, -8, 0, 8, 14, [[0, '#E09A64'], [1, '#A8542C']]);
  ctx.fill();
  ctx.restore();

  // 吊挂大蒜
  drawHangingHerbs(ctx, right + sw * 0.02, y1 + 16, 4, Math.max(14, W * 0.014));
}

// ---------------- 台面 ----------------
function drawCounter(ctx, W, H) {
  const topY = H * 0.76;
  const topH = H * 0.045;
  // 台面
  const g = lin(ctx, 0, topY, 0, topY + topH,
    [[0, '#E9C08A'], [0.35, '#D8A566'], [1, '#B87C40']]);
  ctx.fillStyle = g;
  ctx.fillRect(0, topY, W, topH);
  grain(ctx, 0, topY, W, topH, 901, 26, 0.22, true);
  // 前沿高光 + 阴影
  ctx.fillStyle = 'rgba(255,246,220,.55)';
  ctx.fillRect(0, topY, W, 2);
  ctx.fillStyle = 'rgba(90,50,20,.28)';
  ctx.fillRect(0, topY + topH - 3, W, 3);

  // 下方柜体
  const g2 = lin(ctx, 0, topY + topH, 0, H,
    [[0, '#C68C50'], [0.4, '#B2763D'], [1, '#8A5528']]);
  ctx.fillStyle = g2;
  ctx.fillRect(0, topY + topH, W, H - topY - topH);
  grain(ctx, 0, topY + topH, W, H - topY, 911, 30, 0.18, false);

  // 竖向板缝
  const panelW = W / 4;
  for (let i = 1; i < 4; i++) {
    ctx.fillStyle = 'rgba(90,50,20,.28)';
    ctx.fillRect(i * panelW - 1.5, topY + topH, 3, H - topY);
    ctx.fillStyle = 'rgba(255,225,180,.22)';
    ctx.fillRect(i * panelW + 1.5, topY + topH, 1.5, H - topY);
  }

  // 黄铜拉手
  for (let i = 0; i < 4; i++) {
    const cx = i * panelW + panelW * 0.5;
    const cy = topY + topH + (H - topY) * 0.28;
    roundRect(ctx, cx - 22, cy - 5, 44, 10, 5);
    ctx.fillStyle = lin(ctx, 0, cy - 5, 0, cy + 5, [[0, '#F6DA9A'], [0.5, '#D2A557'], [1, '#9A6E2C']]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,20,.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // 挂杆 + 厨具
  const railY = topY + topH + (H - topY) * 0.12;
  ctx.fillStyle = lin(ctx, 0, railY - 3, 0, railY + 3, [[0, '#E8CE9A'], [1, '#A77A3E']]);
  roundRect(ctx, W * 0.06, railY - 3, W * 0.28, 6, 3);
  ctx.fill();
  // 锅铲
  const ux = W * 0.12;
  ctx.save();
  ctx.translate(ux, railY);
  ctx.beginPath();
  ctx.moveTo(0, 6); ctx.lineTo(0, 38);
  ctx.strokeStyle = '#8A5A2E'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-7, 34);
  ctx.bezierCurveTo(-10, 48, -4, 56, 0, 56);
  ctx.bezierCurveTo(4, 56, 10, 48, 7, 34);
  ctx.closePath();
  ctx.fillStyle = '#B57B44';
  ctx.fill();
  ctx.strokeStyle = '#7A4A22'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.restore();
  // 打蛋器
  const wx2 = W * 0.2;
  ctx.save();
  ctx.translate(wx2, railY);
  ctx.beginPath();
  ctx.moveTo(0, 6); ctx.lineTo(0, 30);
  ctx.strokeStyle = '#8A5A2E'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.stroke();
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 30);
    ctx.bezierCurveTo(-14 + i * 4, 44, -12 + i * 6, 56, 0, 58);
    ctx.bezierCurveTo(12 - i * 6, 56, 14 - i * 4, 44, 0, 30);
    ctx.strokeStyle = 'rgba(190,205,210,.9)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  ctx.restore();
  // 汤勺
  const sx = W * 0.28;
  ctx.save();
  ctx.translate(sx, railY);
  ctx.beginPath();
  ctx.moveTo(0, 6); ctx.lineTo(0, 40);
  ctx.strokeStyle = '#8A5A2E'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 48, 8, 12, 0, 0, TAU);
  ctx.fillStyle = '#C6D2D6';
  ctx.fill();
  ctx.strokeStyle = '#7E8C92'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.restore();

  // 台面上的砧板
  const bx = W * 0.082, by = topY - H * 0.008, bw = W * 0.105, bh = H * 0.035;
  ctx.save();
  ctx.shadowColor = 'rgba(70,40,15,.3)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  roundRect(ctx, bx, by - bh, bw, bh, 5);
  ctx.fillStyle = woodGrad(ctx, 0, by - bh, 0, by, '#F0CE9C', '#D6A468', '#A87238');
  ctx.fill();
  ctx.restore();
  grain(ctx, bx, by - bh, bw, bh, 61, 6, 0.25, true);
}

// ---------------- 暗角 ----------------
function drawVignette(ctx, W, H) {
  const v = rad(ctx, W * 0.5, H * 0.45, Math.min(W, H) * 0.32, W * 0.5, H * 0.5, Math.max(W, H) * 0.78,
    [[0, 'rgba(60,32,12,0)'], [0.62, 'rgba(60,32,12,.06)'], [1, 'rgba(45,24,8,.42)']]);
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  // 底部压暗
  const b = lin(ctx, 0, H * 0.86, 0, H, [[0, 'rgba(45,24,8,0)'], [1, 'rgba(45,24,8,.35)']]);
  ctx.fillStyle = b;
  ctx.fillRect(0, H * 0.86, W, H * 0.14);
}

// =============================================================
// 构建离屏场景
// =============================================================
export function buildScene(W, H, dpr = 1) {
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(W * dpr));
  cv.height = Math.max(1, Math.round(H * dpr));
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);

  drawWall(ctx, W, H);
  drawBacksplash(ctx, W, H, H * 0.5);
  drawWindow(ctx, W, H);
  drawShelves(ctx, W, H);
  drawCounter(ctx, W, H);
  drawLamps(ctx, W, H);
  drawVignette(ctx, W, H);

  return cv;
}

// 动态氛围：光柱 + 浮尘
export function drawAtmosphere(ctx, W, H, time) {
  // 窗光光柱
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const sway = Math.sin(time * 0.25) * 0.02;
  const beam = lin(ctx, W * 0.16, H * 0.2, W * 0.55, H * 0.95,
    [[0, 'rgba(255,240,190,.10)'], [0.6, 'rgba(255,235,175,.04)'], [1, 'rgba(255,235,175,0)']]);
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(W * 0.08, H * 0.05);
  ctx.lineTo(W * 0.27, H * 0.05);
  ctx.lineTo(W * (0.52 + sway), H);
  ctx.lineTo(W * (0.24 + sway), H);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 浮尘
  ctx.save();
  const r = rng(4242);
  for (let i = 0; i < 26; i++) {
    const baseX = r() * W;
    const baseY = r() * H;
    const spd = 0.15 + r() * 0.35;
    const ph = r() * TAU;
    const x = baseX + Math.sin(time * spd + ph) * 18;
    const y = ((baseY - time * spd * 12) % (H + 40) + H + 40) % (H + 40) - 20;
    const rad2 = 1 + r() * 2.2;
    const a = 0.12 + 0.16 * (0.5 + 0.5 * Math.sin(time * 1.4 + ph));
    ctx.globalAlpha = a;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad2 * 3);
    g.addColorStop(0, 'rgba(255,248,214,.95)');
    g.addColorStop(1, 'rgba(255,248,214,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad2 * 3, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}
