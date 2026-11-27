// =============================================================
// BOSS 角色美术 (Munchy the Gobbler)
// 完整造型：身体/肚皮/犄角/耳朵/眼睛/嘴/舌头/牙齿/手脚/叉子，
// 含呼吸、眨眼、咀嚼、受击、偷牌、战败等状态动画。
// 局部坐标：脚底 y=0，身高约 100 单位，向上为负。
// =============================================================
import { TAU, clamp } from './palette.js';
import { lin, rad, smooth, stroke, blobGloss, contactShadow, speckle } from './shapes.js';

function bodyPath(ctx) {
  const pts = [
    [-30, -10], [-39, -34], [-36, -62], [-22, -84], [-6, -93],
    [10, -92], [26, -82], [38, -60], [39, -34], [30, -10],
    [17, -2], [0, 0], [-17, -2],
  ];
  smooth(ctx, pts, 1);
}

function drawHorn(ctx, x, y, dir) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.beginPath();
  ctx.moveTo(-7, 2);
  ctx.bezierCurveTo(-9, -8, -4, -18, 4, -22);
  ctx.bezierCurveTo(7, -23, 9, -20, 7, -17);
  ctx.bezierCurveTo(2, -12, 3, -4, 7, 2);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, -22, 0, 3, [[0, '#FFF3D8'], [0.55, '#EFD9AE'], [1, '#C9A870']]);
  ctx.fill();
  stroke(ctx, '#8A6A3E', 1.4);
  // 纹理
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-2 + i * 1.5, -3 - i * 5);
    ctx.lineTo(4 + i * 1.2, -5 - i * 5);
    ctx.strokeStyle = 'rgba(150,110,60,.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}

function drawEye(ctx, x, y, side, blink, rage, defeat) {
  ctx.save();
  ctx.translate(x, y);
  const open = 1 - clamp(blink, 0, 1) * 0.92;
  // 眼白（杏仁形）
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  ctx.bezierCurveTo(-8, -10 * open, 6, -11 * open, 11, 0);
  ctx.bezierCurveTo(6, 9 * open, -8, 8 * open, -11, 0);
  ctx.closePath();
  ctx.fillStyle = '#FFFDF4';
  ctx.fill();
  stroke(ctx, '#3A1E2C', 1.4);

  if (!defeat) {
    // 虹膜
    const ix = side * 2.4;
    ctx.beginPath();
    ctx.ellipse(ix, 0.5, 5.2, 7 * open + 0.4, 0, 0, TAU);
    ctx.fillStyle = rad(ctx, ix - 1, -2, 0.5, ix, 0, 6,
      [[0, '#FFD86A'], [0.55, '#E8A32E'], [1, '#A85E12']]);
    ctx.fill();
    // 瞳孔
    ctx.beginPath();
    ctx.ellipse(ix, 1, 2.4, 4.4 * open, 0, 0, TAU);
    ctx.fillStyle = '#2A1220';
    ctx.fill();
    // 高光
    ctx.beginPath();
    ctx.ellipse(ix - 1.6, -2.2 * open, 1.5, 1.6 * open + 0.2, -0.4, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ix + 1.8, 2.4 * open, 0.8, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,.6)';
    ctx.fill();
  } else {
    // 战败：叉叉眼
    ctx.beginPath();
    ctx.moveTo(-5, -5); ctx.lineTo(5, 5);
    ctx.moveTo(5, -5); ctx.lineTo(-5, 5);
    ctx.strokeStyle = '#3A1E2C';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // 眼皮（上）
  ctx.beginPath();
  ctx.moveTo(-11.5, 0);
  ctx.bezierCurveTo(-8, -12.5 * open, 6, -13.5 * open, 11.5, 0);
  ctx.strokeStyle = '#4A2536';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 怒眉
  if (rage && !defeat) {
    ctx.beginPath();
    ctx.moveTo(-11, -10);
    ctx.lineTo(7, -14);
    ctx.strokeStyle = '#3A1E2C';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

function drawFork(ctx, x, y, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  // 柄
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 30);
  ctx.strokeStyle = '#C6D2D6';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-1, 0);
  ctx.lineTo(-1, 30);
  ctx.strokeStyle = 'rgba(255,255,255,.7)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // 叉头
  ctx.beginPath();
  ctx.moveTo(-6, -2);
  ctx.lineTo(-6, -13);
  ctx.lineTo(6, -13);
  ctx.lineTo(6, -2);
  ctx.closePath();
  ctx.fillStyle = '#D6E0E4';
  ctx.fill();
  stroke(ctx, '#8A9AA0', 1);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-5 + i * 5, -13);
    ctx.lineTo(-5 + i * 5, -22);
    ctx.strokeStyle = '#C6D2D6';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

// 主绘制
// st: { hp, mouth, hit, defeat, blink, rage, steal }
export function drawBoss(ctx, x, y, scale, time, st) {
  const s = st || {};
  const hp = s.hp == null ? 1 : s.hp;
  const mouth = clamp(s.mouth || 0, 0, 1);
  const hit = clamp(s.hit || 0, 0, 1);
  const defeat = clamp(s.defeat || 0, 0, 1);
  const rage = !!s.rage || hp < 0.4;
  const blink = s.blink == null ? (Math.sin(time * 1.1) > 0.985 ? 1 : 0) : s.blink;

  const breathe = 1 + Math.sin(time * 2.1) * 0.014;
  const squash = 1 - Math.sin(time * 2.1) * 0.010;
  const swing = Math.sin(time * 1.6) * 0.06;
  const shakeX = hit > 0 ? Math.sin(time * 46) * hit * 5 : 0;
  const slump = defeat * 10;

  ctx.save();
  ctx.translate(x + shakeX, y);

  // 地面阴影
  ctx.save();
  ctx.translate(0, 2);
  ctx.scale(1, 0.3);
  contactShadow(ctx, 0, 0, 52, 16, 0.4);
  ctx.restore();

  ctx.save();
  ctx.translate(0, slump);
  if (defeat > 0) ctx.rotate(Math.sin(time * 2) * 0.02);

  // ---- 脚 ----
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(dir * 19, -2);
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.bezierCurveTo(-14, -9, -4, -12, 0, -8);
    ctx.bezierCurveTo(5, -12, 14, -9, 12, 0);
    ctx.bezierCurveTo(7, 4, -7, 4, -12, 0);
    ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, -12, 0, 4, [[0, '#8A66B4'], [1, '#5B3A78']]);
    ctx.fill();
    stroke(ctx, '#3E2652', 1.4);
    // 脚趾
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(i * 5.5, -1, 2.2, 1.5, 0, 0, TAU);
      ctx.fillStyle = '#E5D2F2';
      ctx.fill();
    }
    ctx.restore();
  }

  // ---- 后手臂（举叉）----
  ctx.save();
  ctx.translate(36, -44 + swing * 12);
  ctx.rotate(-0.55 + swing * 0.5);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(10, -4, 18, 4, 18, 14);
  ctx.bezierCurveTo(18, 22, 10, 24, 6, 18);
  ctx.bezierCurveTo(2, 12, 4, 6, 0, 4);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, -2, 18, 20, [[0, '#8E6ABA'], [1, '#6A478E']]);
  ctx.fill();
  stroke(ctx, '#3E2652', 1.5);
  // 手指
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(15, 8 + i * 5, 2.4, 0, TAU);
    ctx.fillStyle = '#7B56A6';
    ctx.fill();
  }
  drawFork(ctx, 17, 2, 0.25);
  ctx.restore();

  // ---- 身体 ----
  ctx.save();
  const bx = 0;
  const by = -50;
  ctx.translate(bx, by);
  ctx.scale(1 / squash, squash * breathe);
  ctx.translate(0, 50);

  bodyPath(ctx);
  const bg = rad(ctx, -14, -76, 6, 0, -45, 58,
    [[0, '#A57BD0'], [0.45, '#8A63B8'], [0.8, '#6B4790'], [1, '#4E3168']]);
  ctx.fillStyle = bg;
  ctx.fill();
  // 边缘光
  ctx.save();
  bodyPath(ctx);
  ctx.clip();
  const rim = lin(ctx, 0, -92, 40, -10, [[0, 'rgba(255,235,255,.35)'], [0.4, 'rgba(255,235,255,0)']]);
  ctx.fillStyle = rim;
  ctx.fillRect(-50, -100, 100, 105);
  // 底部暗部
  const low = lin(ctx, 0, -30, 0, 0, [[0, 'rgba(40,15,60,0)'], [1, 'rgba(40,15,60,.45)']]);
  ctx.fillStyle = low;
  ctx.fillRect(-50, -30, 100, 32);
  ctx.restore();
  bodyPath(ctx);
  stroke(ctx, '#35204A', 2.6);

  // 肚皮
  const belly = [
    [-20, -34], [-23, -50], [-17, -66], [-4, -72], [10, -70],
    [20, -58], [21, -42], [14, -30], [0, -26], [-12, -29],
  ];
  smooth(ctx, belly);
  ctx.fillStyle = rad(ctx, 0, -58, 3, 0, -46, 30,
    [[0, '#F0DCFA'], [0.6, '#DCC0EF'], [1, '#C4A2DF']]);
  ctx.fill();
  stroke(ctx, 'rgba(80,50,110,.35)', 1.2);
  // 肚皮斑点
  speckle(ctx, 0, -48, 15, 18, 10, 'rgba(130,90,160,.35)', 33, 2.4, 0.5);

  // ---- 犄角 ----
  drawHorn(ctx, -24, -88, -1);
  drawHorn(ctx, 24, -88, 1);

  // ---- 耳朵 ----
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(dir * 38, -64);
    ctx.scale(dir, 1);
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.bezierCurveTo(12, 0, 18, -10, 14, -18);
    ctx.bezierCurveTo(9, -12, 2, -8, -2, -2);
    ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, -18, 14, 6, [[0, '#9C72C6'], [1, '#6B478E']]);
    ctx.fill();
    stroke(ctx, '#3E2652', 1.5);
    ctx.beginPath();
    ctx.moveTo(2, 2);
    ctx.bezierCurveTo(8, -2, 11, -8, 11, -12);
    ctx.strokeStyle = 'rgba(240,210,250,.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore(); // 身体缩放结束

  // ---- 手臂（前臂，随状态伸出）----
  const armReach = clamp((s.steal || 0) * 1.2 + mouth * 0.3, 0, 1);
  ctx.save();
  ctx.translate(-36, -42 + Math.sin(time * 1.9) * 2);
  ctx.rotate(-0.2 - armReach * 0.9 + swing * 0.4);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-12, 2, -22, 10 - armReach * 6, -26 - armReach * 12, 18 - armReach * 10);
  ctx.bezierCurveTo(-24, 24, -14, 22, -8, 16);
  ctx.bezierCurveTo(-2, 10, 2, 6, 2, 2);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, 0, -24, 18, [[0, '#9C72C6'], [1, '#6A478E']]);
  ctx.fill();
  stroke(ctx, '#3E2652', 1.5);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(-27 - armReach * 12, 14 + i * 4.2 - armReach * 6, 2.5, 0, TAU);
    ctx.fillStyle = '#7B56A6';
    ctx.fill();
    stroke(ctx, '#3E2652', 0.8);
  }
  ctx.restore();

  // ---- 脸 ----
  // 眼睛
  drawEye(ctx, -14, -68, -1, blink, rage, defeat);
  drawEye(ctx, 14, -68, 1, blink, rage, defeat);

  // 嘴（张合）
  const mh = 4 + mouth * 22 - defeat * 2;
  const mw = 20 + mouth * 8;
  ctx.save();
  ctx.translate(0, -40);
  ctx.beginPath();
  ctx.moveTo(-mw, 0);
  ctx.bezierCurveTo(-mw * 0.6, mh * 0.9, mw * 0.6, mh * 0.9, mw, 0);
  ctx.bezierCurveTo(mw * 0.6, -4, -mw * 0.6, -4, -mw, 0);
  ctx.closePath();
  ctx.fillStyle = '#43162D';
  ctx.fill();
  stroke(ctx, '#2E0E1F', 1.6);

  if (mh > 5) {
    // 口腔
    ctx.beginPath();
    ctx.moveTo(-mw * 0.86, 1);
    ctx.bezierCurveTo(-mw * 0.55, mh * 0.85, mw * 0.55, mh * 0.85, mw * 0.86, 1);
    ctx.bezierCurveTo(mw * 0.5, mh * 0.55, -mw * 0.5, mh * 0.55, -mw * 0.86, 1);
    ctx.closePath();
    ctx.fillStyle = '#5C1C36';
    ctx.fill();
    // 舌头
    ctx.beginPath();
    ctx.moveTo(-8, mh * 0.55);
    ctx.bezierCurveTo(-8, mh * 0.95, 8, mh * 0.95, 8, mh * 0.55);
    ctx.bezierCurveTo(4, mh * 0.4, -4, mh * 0.4, -8, mh * 0.55);
    ctx.closePath();
    ctx.fillStyle = '#E86A86';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, mh * 0.68, 3, 1.6, 0, 0, TAU);
    ctx.fillStyle = 'rgba(255,180,190,.6)';
    ctx.fill();
  }
  // 牙齿
  const drawTooth = (tx, dir) => {
    ctx.beginPath();
    ctx.moveTo(tx, 0.5);
    ctx.lineTo(tx + dir * 5, 0.5);
    ctx.lineTo(tx + dir * 3.2, 5.2);
    ctx.closePath();
    ctx.fillStyle = '#FFF8E8';
    ctx.fill();
    stroke(ctx, 'rgba(90,50,60,.4)', 0.7);
  };
  drawTooth(-mw * 0.52, 1);
  drawTooth(-mw * 0.12, 1);
  drawTooth(mw * 0.28, 1);
  if (mh > 8) {
    drawTooth(-mw * 0.78, 1);
    drawTooth(mw * 0.5, 1);
  }
  // 口水
  if (mouth > 0.4) {
    ctx.globalAlpha = (mouth - 0.4) * 0.9;
    ctx.beginPath();
    ctx.moveTo(-mw * 0.3, mh * 0.6);
    ctx.bezierCurveTo(-mw * 0.32, mh * 0.6 + 7, -mw * 0.22, mh * 0.6 + 8, -mw * 0.2, mh * 0.6 + 2);
    ctx.fillStyle = 'rgba(220,245,255,.85)';
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // 受击白闪
  if (hit > 0.02) {
    ctx.save();
    ctx.globalAlpha = hit * 0.55;
    ctx.globalCompositeOperation = 'lighter';
    bodyPath(ctx);
    ctx.fillStyle = '#FFE0E0';
    ctx.fill();
    ctx.restore();
  }

  // 怒气符号
  if (rage && !defeat && Math.sin(time * 5) > 0.3) {
    ctx.save();
    ctx.translate(30, -96);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(8, -4);
    ctx.moveTo(0, 0);
    ctx.lineTo(8, 4);
    ctx.moveTo(0, 0);
    ctx.lineTo(4, 8);
    ctx.strokeStyle = '#FF7A59';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore(); // slump
  ctx.restore(); // translate
}

// BOSS 头顶血条绘制（canvas 版本，用于演出阶段）
export function drawBossBar(ctx, x, y, w, h, ratio) {
  ctx.save();
  // 底槽
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.bezierCurveTo(x - w / 2, y - h, x + w / 2, y - h, x + w / 2, y);
  ctx.closePath();
  ctx.fillStyle = 'rgba(40,20,50,.65)';
  ctx.fill();
  // 血量
  const rr = Math.max(0, Math.min(1, ratio));
  if (rr > 0.01) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.bezierCurveTo(x - w / 2, y - h, x + w / 2, y - h, x + w / 2, y);
    ctx.closePath();
    ctx.clip();
    const g = lin(ctx, x - w / 2, 0, x + w / 2, 0,
      [[0, '#FF8A5C'], [0.5, '#FF5E7A'], [1, '#C9306A']]);
    ctx.fillStyle = g;
    ctx.fillRect(x - w / 2, y - h, w * rr, h);
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.fillRect(x - w / 2, y - h + 1, w * rr, h * 0.28);
    ctx.restore();
  }
  ctx.restore();
}
