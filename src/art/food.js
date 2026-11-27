// =============================================================
// 食物插画 (Food Illustrations)
// 全部为原创程序化绘制：贝塞尔有机轮廓 + 多层渐变 + 高光 + 接触阴影，
// 不使用基础几何拼凑。绘制坐标系为 [-50,50] 的局部空间。
// =============================================================
import { C, rgba, rng } from './palette.js';
import {
  lin, rad, smooth, addSmooth, organicCircle, stroke, contactShadow,
  blobGloss, speckle, sprinkles,
} from './shapes.js';

// 追加闭合子路径（不 beginPath，用于 evenodd 挖洞）
function addClosed(ctx, pts, tension = 1) {
  const n = pts.length;
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1x = p1[0] + ((p2[0] - p0[0]) / 6) * tension;
    const c1y = p1[1] + ((p2[1] - p0[1]) / 6) * tension;
    const c2x = p2[0] - ((p3[0] - p1[0]) / 6) * tension;
    const c2y = p2[1] - ((p3[1] - p1[1]) / 6) * tension;
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2[0], p2[1]);
  }
  ctx.closePath();
}

function polyBlob(cx, cy, rx, ry, n, wob, seed) {
  const pts = [];
  let s = seed | 0 || 3;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + (rnd() - 0.5) * 2 * wob;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return pts;
}

// ---------------- 吐司 ----------------
function breadPath(ctx) {
  ctx.beginPath();
  ctx.moveTo(-30, 40);
  ctx.bezierCurveTo(-35, 22, -35, 4, -28, -9);
  ctx.bezierCurveTo(-22, -21, -11, -23, -7, -14);
  ctx.bezierCurveTo(-3, -5, 3, -5, 7, -14);
  ctx.bezierCurveTo(11, -23, 22, -21, 28, -9);
  ctx.bezierCurveTo(35, 4, 35, 22, 30, 40);
  ctx.bezierCurveTo(28, 46, 21, 48, 15, 48);
  ctx.lineTo(-15, 48);
  ctx.bezierCurveTo(-21, 48, -28, 46, -30, 40);
  ctx.closePath();
}

function drawToast(ctx) {
  contactShadow(ctx, 0, 45, 33, 6.5, 0.34);
  // 面包皮
  breadPath(ctx);
  ctx.fillStyle = lin(ctx, -6, -24, 10, 50, [[0, '#F5BE6A'], [0.45, '#E39B43'], [1, '#BE7130']]);
  ctx.fill();
  // 内部松软层
  ctx.save();
  ctx.translate(0, 1.5);
  ctx.scale(0.855, 0.84);
  breadPath(ctx);
  ctx.fillStyle = lin(ctx, 0, -22, 0, 48, [[0, '#FFF3D2'], [0.5, '#FBE7B8'], [1, '#EFCF95']]);
  ctx.fill();
  ctx.restore();
  // 边缘焦色
  ctx.save();
  breadPath(ctx);
  ctx.clip();
  ctx.filter = 'blur(5px)';
  ctx.strokeStyle = 'rgba(150,80,24,.55)';
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.restore();
  // 高光
  blobGloss(ctx, -14, 2, 14, 9, '#FFF6E0', 0.35, -0.5);
  // 黄油
  ctx.beginPath();
  ctx.moveTo(-13, -8);
  ctx.bezierCurveTo(-6, -10, 6, -10, 13, -8);
  ctx.bezierCurveTo(15, -6, 15, 1, 13, 4);
  ctx.bezierCurveTo(10, 8, 8, 3, 5, 6);
  ctx.bezierCurveTo(2, 9, 0, 4, -3, 7);
  ctx.bezierCurveTo(-6, 10, -8, 3, -11, 5);
  ctx.bezierCurveTo(-14, 3, -15, -4, -13, -8);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, -10, 0, 9, [[0, '#FFF0B0'], [1, '#FFC85A']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(190,130,40,.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  blobGloss(ctx, -4, -5, 6, 2.4, '#FFFFFF', 0.7, -0.2);
  // 黄油融化滴
  ctx.beginPath();
  ctx.moveTo(9, 5);
  ctx.bezierCurveTo(11, 10, 9, 13, 7.5, 11);
  ctx.bezierCurveTo(6.5, 9, 7.5, 7, 9, 5);
  ctx.fillStyle = '#FFD46B';
  ctx.fill();
  // 面包屑
  speckle(ctx, 0, 20, 24, 20, 26, '#C9924E', 11, 0.7, 0.4);
  // 轮廓
  breadPath(ctx);
  stroke(ctx, '#8A4E1E', 2.3);
  blobGloss(ctx, -20, 30, 3, 9, '#FFE3B0', 0.18, -0.3);
}

// ---------------- 草莓 ----------------
function drawStrawberry(ctx) {
  contactShadow(ctx, 0, 43, 28, 6, 0.32);
  const body = [
    [0, -33], [17, -30], [28, -17], [31, -1], [26, 16], [16, 31], [0, 45],
    [-16, 31], [-26, 16], [-31, -1], [-28, -17], [-17, -30],
  ];
  smooth(ctx, body);
  ctx.fillStyle = rad(ctx, -8, -14, 6, 0, 0, 48,
    [[0, '#FF8A72'], [0.35, '#F2543F'], [0.8, '#D22C2C'], [1, '#A81820']]);
  ctx.fill();
  // 底部暗部
  ctx.save();
  smooth(ctx, body);
  ctx.clip();
  const g = lin(ctx, 0, 8, 0, 46, [[0, 'rgba(120,10,20,0)'], [1, 'rgba(120,10,20,.45)']]);
  ctx.fillStyle = g;
  ctx.fillRect(-36, 0, 72, 50);
  ctx.restore();
  // 籽
  const seeds = [
    [-14, -10], [0, -14], [14, -8], [-20, 4], [-7, 2], [7, 3], [20, 2],
    [-13, 15], [0, 12], [13, 16], [-6, 26], [6, 27], [0, 4],
  ];
  for (let i = 0; i < seeds.length; i++) {
    const [x, y] = seeds[i];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.3 + (i % 3) * 0.25);
    ctx.fillStyle = '#FFE7A8';
    ctx.beginPath();
    ctx.ellipse(0, 0, 1.5, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(180,110,30,.5)';
    ctx.beginPath();
    ctx.ellipse(0.4, 0.6, 0.7, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // 叶冠
  const leaves = [
    { a: -2.5, l: 20 }, { a: -1.9, l: 24 }, { a: -1.25, l: 22 },
    { a: -0.55, l: 20 }, { a: 0.1, l: 16 },
  ];
  for (const lf of leaves) {
    ctx.save();
    ctx.translate(0, -30);
    ctx.rotate(lf.a + 1.6);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(lf.l * 0.35, -6, lf.l * 0.85, -5, lf.l, 0);
    ctx.bezierCurveTo(lf.l * 0.8, 6, lf.l * 0.3, 7, 0, 0);
    ctx.fillStyle = lin(ctx, 0, 0, lf.l, 0, [[0, '#7FB84A'], [1, '#4E8F2E']]);
    ctx.fill();
    ctx.strokeStyle = '#3C7222';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
  // 果蒂
  ctx.beginPath();
  ctx.moveTo(-2, -34);
  ctx.bezierCurveTo(-1, -41, 3, -43, 5, -40);
  ctx.bezierCurveTo(6, -37, 2, -35, 0, -32);
  ctx.closePath();
  ctx.fillStyle = '#5E9B37';
  ctx.fill();
  // 主高光
  blobGloss(ctx, -12, -8, 8, 14, '#FFFFFF', 0.34, -0.55);
  blobGloss(ctx, -16, 6, 3.5, 6, '#FFFFFF', 0.22, -0.5);
  speckle(ctx, -6, -6, 18, 16, 18, '#FFD9C0', 7, 0.6, 0.3);
  smooth(ctx, body);
  stroke(ctx, '#A3202A', 2.2);
}

// ---------------- 甜甜圈 ----------------
function drawDonut(ctx) {
  contactShadow(ctx, 0, 34, 37, 8, 0.3);
  const outer = polyBlob(0, -3, 38, 33, 18, 0.045, 21);
  const hole = polyBlob(0, -4, 13.5, 11, 14, 0.08, 9);
  // 面包体
  ctx.beginPath();
  addClosed(ctx, outer);
  addClosed(ctx, hole);
  ctx.fillStyle = lin(ctx, 0, -36, 0, 30, [[0, '#E8A85F'], [0.6, '#D08C42'], [1, '#B26E2C']]);
  ctx.fill('evenodd');
  // 糖霜
  const glaze = [];
  const n = 20;
  let s = 5;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const drip = rnd() > 0.72 ? 1.12 : 1.0;
    glaze.push([Math.cos(a) * 34 * drip, -6 + Math.sin(a) * 29 * drip]);
  }
  const hole2 = polyBlob(0, -6, 12.5, 10, 14, 0.07, 13);
  ctx.beginPath();
  addClosed(ctx, glaze);
  addClosed(ctx, hole2);
  ctx.fillStyle = lin(ctx, -8, -34, 10, 24, [[0, '#FFB6D2'], [0.55, '#FF8FBC'], [1, '#EE6BA3']]);
  ctx.fill('evenodd');
  // 糖霜边缘
  ctx.beginPath();
  addClosed(ctx, glaze);
  stroke(ctx, '#D9558C', 1.6);
  // 糖霜高光
  ctx.save();
  ctx.beginPath();
  addClosed(ctx, glaze);
  addClosed(ctx, hole2);
  ctx.clip('evenodd');
  blobGloss(ctx, -14, -20, 13, 7, '#FFFFFF', 0.55, -0.35);
  blobGloss(ctx, 10, 6, 5, 12, '#FFFFFF', 0.16, 0.4);
  ctx.restore();
  // 糖针
  sprinkles(ctx, 0, -8, 29, 22, 22, ['#FFF07A', '#7FE08E', '#7EC8F5', '#FFFFFF', '#FF6B8A'], 31, 2.8, 1.5);
  // 甜甜圈底部焦边
  ctx.beginPath();
  addClosed(ctx, outer);
  stroke(ctx, '#8B4E1C', 2.2);
  // 内孔阴影
  ctx.beginPath();
  addClosed(ctx, hole);
  stroke(ctx, 'rgba(120,66,24,.55)', 2.4);
  blobGloss(ctx, 0, -30, 18, 4, '#FFE0EE', 0.3, 0);
}

// ---------------- 曲奇 ----------------
function drawCookie(ctx) {
  contactShadow(ctx, 0, 35, 33, 7, 0.3);
  const body = polyBlob(0, -1, 35, 33, 20, 0.055, 44);
  smooth(ctx, body);
  ctx.fillStyle = rad(ctx, -8, -10, 4, 0, 0, 40,
    [[0, '#E6B879'], [0.6, '#D49A57'], [1, '#B97A3A']]);
  ctx.fill();
  // 烘焙斑驳
  speckle(ctx, 0, 0, 30, 28, 40, '#A96B2E', 17, 1.0, 0.25);
  speckle(ctx, 0, 0, 30, 28, 26, '#F3D19A', 23, 0.9, 0.3);
  // 巧克力豆
  const chips = [
    [-18, -14, 5.2], [-4, -20, 4.4], [13, -16, 5.0], [21, -2, 4.2],
    [-22, 6, 4.6], [-6, 2, 5.4], [6, 10, 4.4], [18, 16, 4.8],
    [-12, 20, 4.0], [2, 25, 3.6],
  ];
  for (const [x, y, r] of chips) {
    const p = polyBlob(x, y, r, r * 0.86, 8, 0.18, (x * 31 + y * 17) | 0 || 5);
    smooth(ctx, p);
    ctx.fillStyle = lin(ctx, x - r, y - r, x + r, y + r, [[0, '#6B3A1C'], [1, '#3E2110']]);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x - r * 0.3, y - r * 0.35, r * 0.32, r * 0.2, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,220,180,.35)';
    ctx.fill();
  }
  // 缺口（啃过一口）
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(26, -24, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(33, -13, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(20, -31, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // 碎屑
  [[30, -32, 2.4], [37, -22, 1.8], [24, -36, 1.5]].forEach(([x, y, r]) => {
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.8, 0.6, 0, Math.PI * 2);
    ctx.fillStyle = '#C68A4C';
    ctx.fill();
  });
  // 轮廓
  smooth(ctx, body);
  stroke(ctx, '#8E5524', 2.2);
  blobGloss(ctx, -12, -8, 13, 8, '#FFE8C4', 0.24, -0.4);
}

// ---------------- 冰棒 ----------------
function drawPopsicle(ctx) {
  contactShadow(ctx, 0, 44, 24, 6, 0.3);
  // 木棍
  ctx.beginPath();
  ctx.moveTo(-5.5, 18);
  ctx.lineTo(5.5, 18);
  ctx.lineTo(5.5, 46);
  ctx.bezierCurveTo(5.5, 49, -5.5, 49, -5.5, 46);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, -5, 0, 5, 0, [[0, '#E8C084'], [0.5, '#D6A567'], [1, '#B9854A']]);
  ctx.fill();
  stroke(ctx, '#9A6A34', 1.4);
  // 冰体
  ctx.beginPath();
  ctx.moveTo(-25, -30);
  ctx.bezierCurveTo(-26, -40, -16, -43, 0, -42);
  ctx.bezierCurveTo(16, -43, 26, -40, 25, -30);
  ctx.bezierCurveTo(26, -6, 24, 12, 22, 20);
  ctx.bezierCurveTo(18, 27, -18, 27, -22, 20);
  ctx.bezierCurveTo(-24, 12, -26, -6, -25, -30);
  ctx.closePath();
  const bodyPath = ctx;
  ctx.fillStyle = lin(ctx, -12, -40, 16, 26, [[0, '#FFC9DD'], [0.45, '#FF9CC1'], [1, '#EC6B9E']]);
  ctx.fill();
  // 内部果肉波浪
  ctx.save();
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(-30, -18);
  ctx.bezierCurveTo(-12, -28, 6, -6, 30, -14);
  ctx.bezierCurveTo(30, -6, 12, 4, -30, -4);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,120,165,.38)';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-30, 6);
  ctx.bezierCurveTo(-10, -2, 8, 16, 30, 8);
  ctx.bezierCurveTo(30, 16, 8, 24, -30, 18);
  ctx.closePath();
  ctx.fillStyle = 'rgba(214,70,126,.22)';
  ctx.fill();
  // 霜花
  speckle(ctx, 0, -6, 20, 28, 30, '#FFFFFF', 41, 0.8, 0.28);
  ctx.restore();
  // 高光
  blobGloss(ctx, -12, -18, 6, 17, '#FFFFFF', 0.5, -0.06);
  blobGloss(ctx, 12, 4, 3.5, 10, '#FFFFFF', 0.18, 0.1);
  // 轮廓
  ctx.beginPath();
  ctx.moveTo(-25, -30);
  ctx.bezierCurveTo(-26, -40, -16, -43, 0, -42);
  ctx.bezierCurveTo(16, -43, 26, -40, 25, -30);
  ctx.bezierCurveTo(26, -6, 24, 12, 22, 20);
  ctx.bezierCurveTo(18, 27, -18, 27, -22, 20);
  ctx.bezierCurveTo(-24, 12, -26, -6, -25, -30);
  ctx.closePath();
  stroke(ctx, '#B23E6E', 2.2);
}

// ---------------- 披萨 ----------------
function drawPizza(ctx) {
  contactShadow(ctx, 0, 42, 32, 6, 0.32);
  // 饼底
  ctx.beginPath();
  ctx.moveTo(-35, -26);
  ctx.bezierCurveTo(-20, -38, 20, -38, 35, -26);
  ctx.lineTo(7, 44);
  ctx.bezierCurveTo(3, 47, -3, 47, -7, 44);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, -30, 0, 46, [[0, '#F0B45A'], [0.35, '#FFD98C'], [1, '#F6C463']]);
  ctx.fill();
  // 芝士覆盖（略内缩）
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-33, -26);
  ctx.bezierCurveTo(-18, -36, 18, -36, 33, -26);
  ctx.lineTo(5, 40);
  ctx.bezierCurveTo(2, 42, -2, 42, -5, 40);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, -30, 0, 42, [[0, '#FFE7A6'], [0.5, '#FFD06B'], [1, '#F5B94B']]);
  ctx.fill();
  ctx.clip();
  // 芝士焦斑
  speckle(ctx, 0, 0, 30, 34, 22, '#E89A3C', 13, 1.2, 0.3);
  speckle(ctx, 0, 0, 28, 32, 16, '#FFF0C6', 19, 1.4, 0.35);
  // 番茄酱
  ctx.beginPath();
  ctx.moveTo(-24, -20);
  ctx.bezierCurveTo(-6, -26, 12, -14, 26, -22);
  ctx.bezierCurveTo(16, -8, -8, -2, -24, -20);
  ctx.fillStyle = 'rgba(214,60,40,.24)';
  ctx.fill();
  ctx.restore();
  // 饼边
  ctx.beginPath();
  ctx.moveTo(-35, -26);
  ctx.bezierCurveTo(-20, -38, 20, -38, 35, -26);
  ctx.bezierCurveTo(33, -18, 28, -14, 24, -17);
  ctx.bezierCurveTo(12, -25, -12, -25, -24, -17);
  ctx.bezierCurveTo(-28, -14, -33, -18, -35, -26);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, -38, 0, -14, [[0, '#F6C273'], [1, '#DE9A48']]);
  ctx.fill();
  stroke(ctx, '#B9762E', 1.4);
  // 意式香肠
  const peps = [[-13, -8, 9], [12, -6, 8], [-1, 12, 8.5], [14, 15, 6.4]];
  for (const [x, y, r] of peps) {
    const p = polyBlob(x, y, r, r * 0.94, 12, 0.05, (x * 13 + y * 7) | 0 || 3);
    smooth(ctx, p);
    ctx.fillStyle = rad(ctx, x - r * 0.3, y - r * 0.3, 1, x, y, r,
      [[0, '#FF7A5E'], [0.7, '#E5472F'], [1, '#C22E22']]);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x - r * 0.25, y - r * 0.3, r * 0.35, r * 0.22, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,220,200,.4)';
    ctx.fill();
    // 香肠斑点
    for (let i = 0; i < 4; i++) {
      const a = i * 1.8;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45, r * 0.11, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(140,20,20,.35)';
      ctx.fill();
    }
  }
  // 罗勒叶
  for (const [x, y, s, rot] of [[-20, 14, 1, -0.5], [22, -20, 0.9, 0.7]]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(6, -8, 14, -6, 15, 0);
    ctx.bezierCurveTo(14, 6, 6, 8, 0, 0);
    ctx.fillStyle = lin(ctx, 0, -6, 12, 6, [[0, '#7BB84A'], [1, '#4A8A2A']]);
    ctx.fill();
    ctx.strokeStyle = '#3C7222';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(1, 0);
    ctx.lineTo(12, 0);
    ctx.strokeStyle = 'rgba(40,90,20,.6)';
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.restore();
  }
  // 芝士拉丝
  ctx.beginPath();
  ctx.moveTo(-4, 34);
  ctx.bezierCurveTo(-1, 40, 0, 45, 2, 42);
  ctx.bezierCurveTo(3, 38, 2, 35, 1, 32);
  ctx.fillStyle = '#FFD87A';
  ctx.fill();
  // 轮廓
  ctx.beginPath();
  ctx.moveTo(-35, -26);
  ctx.bezierCurveTo(-20, -38, 20, -38, 35, -26);
  ctx.lineTo(7, 44);
  ctx.bezierCurveTo(3, 47, -3, 47, -7, 44);
  ctx.closePath();
  stroke(ctx, '#A9622A', 2.2);
}

// ---------------- 塔可 ----------------
function drawTaco(ctx) {
  contactShadow(ctx, 0, 40, 36, 6, 0.3);
  // 后层馅料
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-36, -12);
  ctx.bezierCurveTo(-32, -30, 32, -30, 36, -12);
  ctx.lineTo(30, 8);
  ctx.bezierCurveTo(10, -6, -10, -6, -30, 8);
  ctx.closePath();
  ctx.clip();
  // 生菜
  const lettuce = [];
  for (let i = 0; i <= 10; i++) {
    const x = -34 + i * 6.8;
    const y = -24 + Math.sin(i * 1.4) * 5;
    lettuce.push([x, y]);
  }
  lettuce.push([36, -6], [-36, -6]);
  smooth(ctx, lettuce);
  ctx.fillStyle = lin(ctx, 0, -30, 0, -4, [[0, '#8FD05C'], [1, '#4E9E36']]);
  ctx.fill();
  // 番茄
  for (const [x, y, r] of [[-16, -12, 6], [8, -13, 6.5], [24, -10, 5]]) {
    const p = polyBlob(x, y, r, r * 0.8, 10, 0.12, (x * 9 + 3) | 0 || 2);
    smooth(ctx, p);
    ctx.fillStyle = lin(ctx, x, y - r, x, y + r, [[0, '#FF6A55'], [1, '#C82A22']]);
    ctx.fill();
  }
  // 芝士丝
  for (let i = 0; i < 5; i++) {
    const x = -20 + i * 10;
    ctx.beginPath();
    ctx.moveTo(x, -8);
    ctx.bezierCurveTo(x + 3, -2, x - 2, 2, x + 1, 6);
    ctx.strokeStyle = '#FFDF7A';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  // 肉末
  speckle(ctx, 0, -14, 28, 8, 26, '#8B4B2A', 29, 1.5, 0.55);
  ctx.restore();
  // 玉米饼壳（前层）
  ctx.beginPath();
  ctx.moveTo(-37, -14);
  ctx.bezierCurveTo(-40, 4, -26, 30, 0, 41);
  ctx.bezierCurveTo(26, 30, 40, 4, 37, -14);
  ctx.bezierCurveTo(30, -2, 12, 2, 0, 2);
  ctx.bezierCurveTo(-12, 2, -30, -2, -37, -14);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, -20, -10, 20, 40, [[0, '#FBD07A'], [0.45, '#F5B94F'], [1, '#D68F2E']]);
  ctx.fill();
  // 壳上烘焙斑
  ctx.save();
  ctx.clip();
  speckle(ctx, 0, 18, 30, 18, 26, '#C57E28', 37, 1.4, 0.3);
  // 折痕
  ctx.beginPath();
  ctx.moveTo(-30, -2);
  ctx.bezierCurveTo(-12, 8, 12, 8, 30, -2);
  ctx.strokeStyle = 'rgba(160,96,28,.4)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(-37, -14);
  ctx.bezierCurveTo(-40, 4, -26, 30, 0, 41);
  ctx.bezierCurveTo(26, 30, 40, 4, 37, -14);
  ctx.bezierCurveTo(30, -2, 12, 2, 0, 2);
  ctx.bezierCurveTo(-12, 2, -30, -2, -37, -14);
  ctx.closePath();
  stroke(ctx, '#A05E1E', 2.2);
  blobGloss(ctx, -18, 12, 5, 12, '#FFF0C8', 0.3, -0.4);
}

// ---------------- 纸杯蛋糕 ----------------
function drawCupcake(ctx) {
  contactShadow(ctx, 0, 45, 30, 6, 0.3);
  // 纸杯
  ctx.beginPath();
  ctx.moveTo(-27, 44);
  ctx.lineTo(-33, 2);
  ctx.bezierCurveTo(-18, -2, 18, -2, 33, 2);
  ctx.lineTo(27, 44);
  ctx.bezierCurveTo(10, 47, -10, 47, -27, 44);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, -30, 0, 30, 0, [[0, '#E06A4C'], [0.5, '#F2825F'], [1, '#C9523A']]);
  ctx.fill();
  // 纸杯褶皱
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 8.6, 2);
    ctx.lineTo(i * 7.2, 44);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,220,200,.35)' : 'rgba(140,50,30,.22)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }
  // 杯口
  ctx.beginPath();
  ctx.moveTo(-33, 2);
  ctx.bezierCurveTo(-18, -2, 18, -2, 33, 2);
  ctx.bezierCurveTo(18, 8, -18, 8, -33, 2);
  ctx.fillStyle = '#FFE0C8';
  ctx.fill();
  stroke(ctx, '#A9452C', 1.4);
  // 糖霜（三层螺旋）
  const frost = [
    { cy: 0, rx: 30, ry: 12 },
    { cy: -10, rx: 24, ry: 11 },
    { cy: -20, rx: 17, ry: 9.5 },
    { cy: -28, rx: 10, ry: 7 },
  ];
  for (let i = 0; i < frost.length; i++) {
    const f = frost[i];
    const p = polyBlob(0, f.cy, f.rx, f.ry, 14, 0.06, 51 + i * 7);
    smooth(ctx, p);
    ctx.fillStyle = lin(ctx, 0, f.cy - f.ry, 0, f.cy + f.ry,
      [[0, '#FFC3DC'], [0.5, '#FF9EC5'], [1, '#F578A8']]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(214,90,140,.35)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
  // 糖霜高光
  blobGloss(ctx, -13, -8, 8, 4, '#FFFFFF', 0.5, -0.4);
  blobGloss(ctx, 4, -22, 5, 3, '#FFFFFF', 0.4, -0.4);
  // 樱桃
  ctx.beginPath();
  ctx.arc(2, -34, 6.5, 0, Math.PI * 2);
  ctx.fillStyle = rad(ctx, -1, -37, 1, 2, -34, 7, [[0, '#FF8A7A'], [1, '#C8202E']]);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-1, -36.5, 2, 1.4, -0.6, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,.7)';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(2, -40);
  ctx.bezierCurveTo(4, -46, 8, -48, 9, -45);
  ctx.strokeStyle = '#4E7C2A';
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.stroke();
  // 糖针
  sprinkles(ctx, 0, -14, 24, 14, 16, ['#FFF06A', '#7FE08E', '#7EC8F5', '#FFFFFF'], 61, 2.6, 1.4);
  // 轮廓
  ctx.beginPath();
  ctx.moveTo(-27, 44);
  ctx.lineTo(-33, 2);
  ctx.bezierCurveTo(-18, -2, 18, -2, 33, 2);
  ctx.lineTo(27, 44);
  ctx.bezierCurveTo(10, 47, -10, 47, -27, 44);
  ctx.closePath();
  stroke(ctx, '#9E3A28', 2.2);
}

// ---------------- 寿司 ----------------
function drawSushi(ctx) {
  contactShadow(ctx, 0, 34, 36, 6, 0.3);
  const rolls = [
    { cx: 12, cy: -10, r: 20, inner: '#F58A4B', inner2: '#7FBF4D', seed: 5 },
    { cx: -10, cy: 12, r: 24, inner: '#F2765A', inner2: '#8FCB58', seed: 11 },
  ];
  for (const rl of rolls) {
    // 海苔
    const nori = polyBlob(rl.cx, rl.cy, rl.r, rl.r * 0.94, 16, 0.03, rl.seed);
    smooth(ctx, nori);
    ctx.fillStyle = lin(ctx, rl.cx - rl.r, rl.cy - rl.r, rl.cx + rl.r, rl.cy + rl.r,
      [[0, '#2C3A2A'], [0.5, '#1C2A1E'], [1, '#0F1713']]);
    ctx.fill();
    // 米饭
    const rice = polyBlob(rl.cx, rl.cy, rl.r * 0.86, rl.r * 0.82, 16, 0.04, rl.seed + 3);
    smooth(ctx, rice);
    ctx.fillStyle = lin(ctx, rl.cx, rl.cy - rl.r, rl.cx, rl.cy + rl.r,
      [[0, '#FFFDF4'], [1, '#EADFC4']]);
    ctx.fill();
    // 米粒质感
    speckle(ctx, rl.cx, rl.cy, rl.r * 0.78, rl.r * 0.74, 34, '#FFFFFF', rl.seed + 9, 1.0, 0.5);
    speckle(ctx, rl.cx, rl.cy, rl.r * 0.74, rl.r * 0.7, 18, '#CDBF9C', rl.seed + 15, 0.8, 0.3);
    // 内馅
    ctx.beginPath();
    ctx.ellipse(rl.cx, rl.cy, rl.r * 0.42, rl.r * 0.36, 0.3, 0, Math.PI * 2);
    ctx.fillStyle = lin(ctx, rl.cx, rl.cy - rl.r * 0.4, rl.cx, rl.cy + rl.r * 0.4,
      [[0, '#FFB27A'], [1, rl.inner]]);
    ctx.fill();
    // 蔬菜
    ctx.beginPath();
    ctx.ellipse(rl.cx + rl.r * 0.16, rl.cy - rl.r * 0.1, rl.r * 0.2, rl.r * 0.16, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = rl.inner2;
    ctx.fill();
    // 海苔高光
    ctx.beginPath();
    ctx.arc(rl.cx, rl.cy, rl.r * 0.9, Math.PI * 1.05, Math.PI * 1.45);
    ctx.strokeStyle = 'rgba(140,180,150,.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // 轮廓
    smooth(ctx, nori);
    stroke(ctx, '#0B120C', 1.6);
  }
  // 芝麻
  sprinkles(ctx, -10, 10, 18, 16, 10, ['#FFF3D6', '#E8D9B0'], 71, 1.4, 1.2);
}

// ---------------- 樱桃 ----------------
function drawCherry(ctx) {
  contactShadow(ctx, 0, 40, 30, 6, 0.3);
  // 果柄
  ctx.beginPath();
  ctx.moveTo(-14, 6);
  ctx.bezierCurveTo(-12, -14, -2, -28, 6, -34);
  ctx.bezierCurveTo(10, -37, 14, -36, 13, -32);
  ctx.strokeStyle = '#5C8A32';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(14, 8);
  ctx.bezierCurveTo(12, -10, 10, -26, 8, -34);
  ctx.strokeStyle = '#4E7A28';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  // 叶子
  ctx.save();
  ctx.translate(10, -32);
  ctx.rotate(-0.5);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(8, -10, 22, -8, 24, 0);
  ctx.bezierCurveTo(20, 8, 8, 8, 0, 0);
  ctx.fillStyle = lin(ctx, 0, -6, 20, 6, [[0, '#8CCB52'], [1, '#4E8F2E']]);
  ctx.fill();
  ctx.strokeStyle = '#3C7222';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(3, 0);
  ctx.bezierCurveTo(10, -2, 16, -1, 21, 0);
  ctx.strokeStyle = 'rgba(40,90,20,.5)';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.restore();
  // 两颗果
  const fruits = [{ x: -16, y: 20, r: 17 }, { x: 14, y: 22, r: 15 }];
  for (const f of fruits) {
    const p = polyBlob(f.x, f.y, f.r, f.r * 0.96, 14, 0.04, (f.x * 7 + 13) | 0);
    smooth(ctx, p);
    ctx.fillStyle = rad(ctx, f.x - f.r * 0.35, f.y - f.r * 0.4, 1, f.x, f.y, f.r,
      [[0, '#FF6F6F'], [0.55, '#D8263A'], [1, '#8E0E24']]);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(f.x, f.y - f.r * 0.96, f.r * 0.28, f.r * 0.12, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(120,10,30,.5)';
    ctx.fill();
    blobGloss(ctx, f.x - f.r * 0.32, f.y - f.r * 0.38, f.r * 0.3, f.r * 0.2, '#FFFFFF', 0.75, -0.6);
    blobGloss(ctx, f.x + f.r * 0.3, f.y + f.r * 0.3, f.r * 0.16, f.r * 0.1, '#FFC8C8', 0.35, -0.5);
    smooth(ctx, p);
    stroke(ctx, '#7C0C1E', 2);
  }
}

// ---------------- 椒盐卷饼 ----------------
function drawPretzel(ctx) {
  contactShadow(ctx, 0, 38, 33, 6, 0.3);
  const knot = () => {
    ctx.beginPath();
    ctx.moveTo(-16, 22);
    ctx.bezierCurveTo(-34, 18, -38, -8, -22, -16);
    ctx.bezierCurveTo(-8, -23, 4, -8, 0, 4);
    ctx.bezierCurveTo(-3, 12, -14, 10, -14, 1);
    ctx.bezierCurveTo(-14, -6, -4, -6, 2, 0);
    ctx.bezierCurveTo(10, 10, 24, 10, 30, 0);
    ctx.bezierCurveTo(40, -14, 32, -30, 18, -28);
    ctx.bezierCurveTo(8, -27, 2, -18, 4, -8);
    ctx.bezierCurveTo(7, 4, 20, 14, 16, 24);
    ctx.bezierCurveTo(13, 30, 4, 28, -2, 24);
  };
  const drawStroke = (color, w) => {
    knot();
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  };
  // 外描边 -> 主体 -> 高光（三层制造立体绳索）
  drawStroke('#8A4A1C', 15);
  knot();
  ctx.strokeStyle = lin(ctx, 0, -30, 0, 28, [[0, '#D99A4E'], [0.5, '#B8742F'], [1, '#95551F']]);
  ctx.lineWidth = 12;
  ctx.stroke();
  knot();
  ctx.strokeStyle = 'rgba(255,214,150,.55)';
  ctx.lineWidth = 4;
  ctx.stroke();
  // 盐粒
  const salt = [
    [-26, 8], [-20, -8], [-10, -18], [2, -4], [10, 8], [22, 6], [28, -8],
    [18, -22], [4, -22], [-2, 18], [8, 22], [-14, 16], [24, 16], [-30, -2],
  ];
  ctx.fillStyle = '#FFF8EE';
  for (const [x, y] of salt) {
    ctx.beginPath();
    ctx.ellipse(x, y, 1.7, 1.4, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(180,150,110,.5)';
    ctx.lineWidth = 0.4;
    ctx.stroke();
  }
}

// ---------------- 三明治 ----------------
function drawSandwich(ctx) {
  contactShadow(ctx, 0, 40, 34, 6, 0.3);
  // 底层面包
  ctx.beginPath();
  ctx.moveTo(-34, 26);
  ctx.bezierCurveTo(-38, 30, -32, 36, -24, 36);
  ctx.bezierCurveTo(-10, 38, 10, 38, 24, 36);
  ctx.bezierCurveTo(32, 36, 38, 30, 34, 26);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, 24, 0, 38, [[0, '#E7B273'], [1, '#C98A4A']]);
  ctx.fill();
  stroke(ctx, '#9A6228', 1.8);
  // 生菜边
  const lettuce = [];
  for (let i = 0; i <= 10; i++) {
    const x = -35 + i * 7;
    const y = 18 + (i % 2 === 0 ? -3 : 3) + Math.sin(i * 1.2) * 2;
    lettuce.push([x, y]);
  }
  lettuce.push([35, 27], [-35, 27]);
  smooth(ctx, lettuce);
  ctx.fillStyle = lin(ctx, 0, 12, 0, 28, [[0, '#8ED05A'], [1, '#4F9A34']]);
  ctx.fill();
  stroke(ctx, '#3E7A26', 1.4);
  // 番茄片
  ctx.beginPath();
  ctx.moveTo(-30, 12);
  ctx.bezierCurveTo(-14, 8, 14, 8, 30, 12);
  ctx.bezierCurveTo(14, 18, -14, 18, -30, 12);
  ctx.fillStyle = lin(ctx, 0, 8, 0, 18, [[0, '#FF6B55'], [1, '#C8281E']]);
  ctx.fill();
  stroke(ctx, '#A02018', 1.3);
  // 芝士
  ctx.beginPath();
  ctx.moveTo(-32, 6);
  ctx.lineTo(32, 6);
  ctx.bezierCurveTo(34, 10, 28, 12, 24, 9);
  ctx.bezierCurveTo(14, 5, -14, 5, -24, 9);
  ctx.bezierCurveTo(-28, 12, -34, 10, -32, 6);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, 4, 0, 12, [[0, '#FFE08A'], [1, '#F2B93E']]);
  ctx.fill();
  // 火腿
  ctx.beginPath();
  ctx.moveTo(-31, -2);
  ctx.bezierCurveTo(-16, -7, 16, -7, 31, -2);
  ctx.bezierCurveTo(16, 4, -16, 4, -31, -2);
  ctx.fillStyle = lin(ctx, 0, -6, 0, 4, [[0, '#F09080'], [1, '#D26152']]);
  ctx.fill();
  // 顶层面包
  ctx.beginPath();
  ctx.moveTo(-35, -12);
  ctx.bezierCurveTo(-36, -34, 36, -34, 35, -12);
  ctx.bezierCurveTo(20, -6, -20, -6, -35, -12);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, -34, 0, -6, [[0, '#F5C98A'], [0.6, '#E8B06A'], [1, '#D0914A']]);
  ctx.fill();
  stroke(ctx, '#9A6228', 2);
  // 芝麻
  const sesame = [[-22, -20], [-12, -25], [0, -27], [12, -25], [22, -20], [-4, -16], [16, -14], [-18, -12]];
  for (const [x, y] of sesame) {
    ctx.beginPath();
    ctx.ellipse(x, y, 1.6, 2.2, 0.6, 0, Math.PI * 2);
    ctx.fillStyle = '#FFF3D4';
    ctx.fill();
    ctx.strokeStyle = 'rgba(170,130,80,.5)';
    ctx.lineWidth = 0.4;
    ctx.stroke();
  }
  blobGloss(ctx, -16, -22, 8, 3, '#FFF0D0', 0.3, -0.2);
  // 整体轮廓
  ctx.beginPath();
  ctx.moveTo(-34, 26);
  ctx.bezierCurveTo(-38, 30, -32, 36, -24, 36);
  ctx.bezierCurveTo(-10, 38, 10, 38, 24, 36);
  ctx.bezierCurveTo(32, 36, 38, 30, 34, 26);
  stroke(ctx, 'rgba(154,98,40,.35)', 1.2);
}

// =============================================================
// 注册表
// =============================================================
export const FOODS = {
  toast: { accent: '#F2B45E', draw: drawToast },
  strawberry: { accent: '#F2564A', draw: drawStrawberry },
  donut: { accent: '#FF8FBC', draw: drawDonut },
  cookie: { accent: '#D49A57', draw: drawCookie },
  popsicle: { accent: '#FF9CC1', draw: drawPopsicle },
  pizza: { accent: '#FFC65C', draw: drawPizza },
  taco: { accent: '#F5B94F', draw: drawTaco },
  cupcake: { accent: '#FF9EC5', draw: drawCupcake },
  sushi: { accent: '#8FCB58', draw: drawSushi },
  cherry: { accent: '#E03A46', draw: drawCherry },
  pretzel: { accent: '#C98A4B', draw: drawPretzel },
  sandwich: { accent: '#E8B06A', draw: drawSandwich },
};

export const FOOD_IDS = Object.keys(FOODS);

// 渲染食物精灵到离屏 canvas（缓存）
const spriteCache = new Map();

export function getFoodSprite(id, size = 256) {
  const key = `${id}@${size}`;
  if (spriteCache.has(key)) return spriteCache.get(key);
  const cv = document.createElement('canvas');
  cv.width = size;
  cv.height = size;
  const ctx = cv.getContext('2d');
  const def = FOODS[id] || FOODS.toast;
  ctx.save();
  ctx.translate(size / 2, size / 2);
  const k = size / 116; // 116 单位画布 -> 留白
  ctx.scale(k, k);
  def.draw(ctx);
  ctx.restore();
  spriteCache.set(key, cv);
  return cv;
}

// 通用：在任意 ctx 上直接绘制食物
export function drawFood(ctx, id, cx, cy, size) {
  const def = FOODS[id] || FOODS.toast;
  ctx.save();
  ctx.translate(cx, cy);
  const k = size / 116;
  ctx.scale(k, k);
  def.draw(ctx);
  ctx.restore();
}

export function foodAccent(id) {
  return (FOODS[id] || FOODS.toast).accent;
}
