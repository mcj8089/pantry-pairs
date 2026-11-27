// =============================================================
// 绘图基础函数 (Shape & Paint Helpers)
// 用贝塞尔曲线构建有机轮廓，配合多层渐变/高光/描边，
// 让所有造型是完整插画而非几何图形拼接。
// =============================================================

// 线性渐变
export function lin(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const s of stops) g.addColorStop(s[0], s[1]);
  return g;
}

// 径向渐变
export function rad(ctx, x0, y0, r0, x1, y1, r1, stops) {
  const g = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
  for (const s of stops) g.addColorStop(s[0], s[1]);
  return g;
}

// Catmull-Rom -> 贝塞尔，生成顺滑有机轮廓（不闭合）
export function addSmooth(ctx, pts, tension = 1) {
  const n = pts.length;
  if (n < 2) return;
  ctx.lineTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(n - 1, i + 2)];
    const c1x = p1[0] + ((p2[0] - p0[0]) / 6) * tension;
    const c1y = p1[1] + ((p2[1] - p0[1]) / 6) * tension;
    const c2x = p2[0] - ((p3[0] - p1[0]) / 6) * tension;
    const c2y = p2[1] - ((p3[1] - p1[1]) / 6) * tension;
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2[0], p2[1]);
  }
}

// 闭合顺滑轮廓
export function smooth(ctx, pts, tension = 1) {
  const n = pts.length;
  if (n < 3) return;
  ctx.beginPath();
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

// 圆角矩形路径
export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

// 有机椭圆（比正圆更像手绘）
export function organicCircle(ctx, cx, cy, rx, ry, wobble = 0.04, seed = 7) {
  const pts = [];
  const n = 16;
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + (rnd() - 0.5) * 2 * wobble;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  smooth(ctx, pts, 1);
}

// 描边
export function stroke(ctx, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

// 内发光 / 边缘光
export function rimLight(ctx, pts, color, width, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  smooth(ctx, pts);
  ctx.clip();
  ctx.globalAlpha = alpha * 0.5;
  ctx.filter = `blur(${width}px)`;
  ctx.strokeStyle = color;
  ctx.lineWidth = width * 2;
  ctx.stroke();
  ctx.restore();
}

// 柔和高光斑
export function blobGloss(ctx, cx, cy, rx, ry, color, alpha = 0.5, rot = -0.5) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

// 接触阴影
export function contactShadow(ctx, cx, cy, rx, ry, alpha = 0.28) {
  ctx.save();
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry));
  g.addColorStop(0, `rgba(60,32,10,${alpha})`);
  g.addColorStop(0.55, `rgba(60,32,10,${alpha * 0.55})`);
  g.addColorStop(1, 'rgba(60,32,10,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// 细密点状纹理
export function speckle(ctx, cx, cy, rx, ry, count, color, seed = 1, size = 1.2, alpha = 0.35) {
  let s = seed | 0 || 1;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd());
    const x = cx + Math.cos(a) * rx * d;
    const y = cy + Math.sin(a) * ry * d;
    ctx.beginPath();
    ctx.arc(x, y, size * (0.6 + rnd() * 0.8), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// 旋转小长条（糖针、芝麻等）
export function sprinkles(ctx, cx, cy, rx, ry, count, colors, seed = 1, len = 3.4, w = 1.5) {
  let s = seed | 0 || 1;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = w;
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * 0.92;
    const x = cx + Math.cos(a) * rx * d;
    const y = cy + Math.sin(a) * ry * d;
    const rot = rnd() * Math.PI;
    ctx.strokeStyle = colors[(i * 7 + 3) % colors.length];
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(rot) * len, y - Math.sin(rot) * len);
    ctx.lineTo(x + Math.cos(rot) * len, y + Math.sin(rot) * len);
    ctx.stroke();
  }
  ctx.restore();
}
