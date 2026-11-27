// =============================================================
// 社媒分享模块 (Social Share)
// ① 移动端优先 navigator.share；② 桌面端打开官方分享 URL；
// ③ TikTok / Instagram / YouTube 无通用接口 -> 生成分享卡片 + 复制链接。
// 分享卡片实时截取游戏画面，叠加昵称、logo、网址与真实可扫描二维码。
// =============================================================
import { t } from './i18n.js';
import { QR_MATRIX, QR_SIZE } from './qr-data.js';

export const SHARE_URL = 'https://pipygames.com';

const I = (body) => `<svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;

export const SHARE_TARGETS = [
  {
    id: 'facebook', name: 'Facebook', color: '#1877F2', brand: '#1877F2',
    icon: I('<path fill="currentColor" d="M13.6 22v-8.2h2.8l.4-3.2h-3.2V8.6c0-.9.3-1.6 1.7-1.6h1.6V4.1c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.5H7.6v3.2h2.9V22z"/>'),
    web: (u) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}`,
  },
  {
    id: 'twitter', name: 'X', color: '#0f1419', brand: '#0f1419',
    icon: I('<path fill="currentColor" d="M17.5 3h3.1l-6.8 7.8L21.8 21h-6.3l-4.9-6.4L5 21H1.9l7.3-8.3L2.5 3h6.4l4.4 5.9zm-1.1 16.2h1.7L7.7 4.7H5.9z"/>'),
    web: (u, x) => `https://twitter.com/intent/tweet?url=${encodeURIComponent(u)}&text=${encodeURIComponent(x)}`,
  },
  {
    id: 'reddit', name: 'Reddit', color: '#FF4500', brand: '#FF4500',
    icon: I('<circle cx="12" cy="12" r="9.2" fill="currentColor"/><circle cx="8.6" cy="11" r="1.5" fill="#fff"/><circle cx="15.4" cy="11" r="1.5" fill="#fff"/><path d="M7.6 15.2c1.3 1.2 2.8 1.8 4.4 1.8s3.1-.6 4.4-1.8" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/><circle cx="18.2" cy="6.6" r="1.5" fill="currentColor"/><path d="M18.2 6.6l-2.6 3" stroke="currentColor" stroke-width="1.2"/>'),
    web: (u, x) => `https://www.reddit.com/submit?url=${encodeURIComponent(u)}&title=${encodeURIComponent(x)}`,
  },
  {
    id: 'whatsapp', name: 'WhatsApp', color: '#25D366', brand: '#25D366',
    icon: I('<path fill="currentColor" d="M12 2a9.9 9.9 0 00-8.5 15L2 22l5.2-1.4A10 10 0 1012 2zm0 18.1c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3.1.8.8-3-.2-.3A8.1 8.1 0 1112 20.1zm4.6-5.9c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 01-3.3-2.9c-.1-.2 0-.4.1-.5l.5-.6c.1-.2.1-.3 0-.5l-.7-1.7c-.2-.4-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.3.3-.9 1-.9 2.1s.9 2.4 1.1 2.6c.1.2 1.8 2.8 4.4 3.8 1.6.6 2.2.6 3 .5.5-.1 1.5-.6 1.7-1.2.2-.6.2-1 .1-1.1z"/>'),
    web: (u, x) => `https://api.whatsapp.com/send?text=${encodeURIComponent(x + ' ' + u)}`,
  },
  {
    id: 'telegram', name: 'Telegram', color: '#229ED9', brand: '#229ED9',
    icon: I('<path fill="currentColor" d="M21.9 4.3l-3 14.2c-.2 1-.8 1.2-1.6.8l-4.5-3.3-2.2 2.1c-.2.2-.4.4-.9.4l.3-4.6 8.4-7.6c.4-.3-.1-.5-.6-.2L7.4 12.9 3 11.5c-1-.3-1-1 .2-1.4l17.4-6.7c.8-.3 1.5.2 1.3.9z"/>'),
    web: (u, x) => `https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(x)}`,
  },
  {
    id: 'linkedin', name: 'LinkedIn', color: '#0A66C2', brand: '#0A66C2',
    icon: I('<rect x="3" y="3" width="18" height="18" rx="3" fill="currentColor"/><path fill="#fff" d="M7.1 9.4h2.3V17H7.1zM8.2 6.3a1.3 1.3 0 110 2.7 1.3 1.3 0 010-2.7zM11.3 9.4H13v1c.3-.6 1.1-1.2 2.3-1.2 2 0 2.6 1.2 2.6 3.1V17h-2.3v-4c0-1-.3-1.7-1.2-1.7-.8 0-1.2.5-1.4 1.1-.1.2-.1.5-.1.7V17h-2.3z"/>'),
    web: (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(u)}`,
  },
  {
    id: 'tiktok', name: 'TikTok', color: '#010101', brand: '#010101', card: true,
    icon: I('<path fill="currentColor" d="M16.6 3c.3 2.1 1.6 3.6 3.7 3.9v2.8c-1.4.1-2.7-.3-3.9-1.1v5.6c0 3.4-2.2 5.8-5.4 5.8-2.9 0-5.1-2.2-5.1-5 0-2.9 2.4-5.2 5.5-4.9v2.9c-.4-.1-.8-.2-1.2-.2-1.3 0-2.3 1-2.3 2.3 0 1.3 1 2.3 2.3 2.3 1.4 0 2.3-.9 2.3-2.5V3z"/>'),
  },
  {
    id: 'instagram', name: 'Instagram', color: '#E1306C', brand: '#E1306C', card: true,
    icon: I('<rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.2" cy="6.9" r="1.3" fill="currentColor"/>'),
  },
  {
    id: 'youtube', name: 'YouTube', color: '#FF0000', brand: '#FF0000', card: true,
    icon: I('<rect x="2" y="5.4" width="20" height="13.2" rx="4" fill="currentColor"/><path fill="#fff" d="M10.2 9.2l5.2 2.8-5.2 2.8z"/>'),
  },
];

function isMobile() {
  return /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

// ---------- canvas 绘制辅助 ----------
function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

// 绘制真实二维码（来自 qrcode 库生成的矩阵）
function drawQr(ctx, x, y, size) {
  const n = QR_SIZE;
  const cell = size / n;
  ctx.save();
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, x - 10, y - 10, size + 20, size + 20, 12);
  ctx.fill();
  ctx.fillStyle = '#1a120b';
  for (let r = 0; r < n; r++) {
    const row = QR_MATRIX[r] || '';
    for (let c = 0; c < n; c++) {
      if (row.charCodeAt(c) === 49) {
        ctx.fillRect(x + c * cell, y + r * cell, Math.ceil(cell), Math.ceil(cell));
      }
    }
  }
  ctx.restore();
}

// 装饰：锯齿圆徽章 + 交叉餐具
function drawEmblem(ctx, cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);
  // 锯齿外圈
  ctx.beginPath();
  const spikes = 22;
  for (let i = 0; i < spikes * 2; i++) {
    const a = (Math.PI * i) / spikes - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.88;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  const g = ctx.createLinearGradient(0, -r, 0, r);
  g.addColorStop(0, '#ffe1a6');
  g.addColorStop(1, '#e79a3c');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(120,64,20,.6)';
  ctx.stroke();

  // 内圆
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.74, 0, Math.PI * 2);
  const g2 = ctx.createLinearGradient(0, -r, 0, r);
  g2.addColorStop(0, '#fff6e6');
  g2.addColorStop(1, '#ffd9a8');
  ctx.fillStyle = g2;
  ctx.fill();

  // 叉子
  ctx.save();
  ctx.translate(-r * 0.22, 0);
  ctx.rotate(-0.22);
  ctx.strokeStyle = '#8a5423';
  ctx.lineWidth = r * 0.09;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.45);
  ctx.lineTo(0, r * 0.45);
  ctx.stroke();
  ctx.lineWidth = r * 0.055;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * r * 0.11, -r * 0.45);
    ctx.lineTo(i * r * 0.11, -r * 0.22);
    ctx.stroke();
  }
  ctx.restore();

  // 勺子
  ctx.save();
  ctx.translate(r * 0.22, 0);
  ctx.rotate(0.22);
  ctx.fillStyle = '#8a5423';
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.3, r * 0.14, r * 0.19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5423';
  ctx.lineWidth = r * 0.09;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.1);
  ctx.lineTo(0, r * 0.45);
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxW, lh, maxLines) {
  const cjk = /[\u4e00-\u9fa5]/.test(text);
  const tokens = cjk ? text.split('') : text.split(/(\s+)/).filter((s) => s.length);
  let line = '';
  let lines = 0;
  for (const tk of tokens) {
    const test = line + tk;
    if (ctx.measureText(test).width > maxW && line.trim()) {
      ctx.fillText(line, x, y);
      y += lh; lines++;
      line = tk.replace(/^\s+/, '');
      if (maxLines && lines >= maxLines - 1) break;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, y);
}

function drawCover(ctx, img, dx, dy, dw, dh) {
  const iw = img.width || img.videoWidth || 1;
  const ih = img.height || img.videoHeight || 1;
  const s = Math.max(dw / iw, dh / ih);
  const sw = dw / s, sh = dh / s;
  const sx = (iw - sw) / 2, sy = (ih - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

// 生成分享卡片（PNG dataURL）
export function generateCard(gameCanvas, nickname, info) {
  const W = 640, H = 920;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');

  // 背景：暖木色渐变 + 放射光晕
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#3a2416');
  bg.addColorStop(0.55, '#2a1a10');
  bg.addColorStop(1, '#1d120a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.5, 300, 40, W * 0.5, 300, 520);
  glow.addColorStop(0, 'rgba(255,196,110,.28)');
  glow.addColorStop(1, 'rgba(255,196,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // 背景点阵纹理
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#ffd9a8';
  for (let yy = 18; yy < H; yy += 26) {
    for (let xx = (yy % 52 === 18 ? 14 : 27); xx < W; xx += 26) {
      ctx.beginPath();
      ctx.arc(xx, yy, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 顶部品牌
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffdfae';
  ctx.font = '800 15px "Trebuchet MS", system-ui, sans-serif';
  ctx.letterSpacing = '4px';
  ctx.fillText('PIPYGAMES.COM', 40, 52);
  ctx.letterSpacing = '0px';
  ctx.fillStyle = '#fff7ea';
  ctx.font = '800 46px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText('Pantry Pairs', 40, 106);
  ctx.fillStyle = '#f0b96a';
  ctx.font = '600 18px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText(t('brand.tag'), 42, 134);

  // 游戏画面（带相框）
  const px = 40, py = 158, pw = W - 80, ph = 360;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.55)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#0f0a06';
  roundRect(ctx, px, py, pw, ph, 22);
  ctx.fill();
  ctx.restore();

  if (gameCanvas) {
    ctx.save();
    roundRect(ctx, px, py, pw, ph, 22);
    ctx.clip();
    try { drawCover(ctx, gameCanvas, px, py, pw, ph); } catch (e) { /* ignore */ }
    ctx.restore();
  } else {
    const g = ctx.createLinearGradient(px, py, px, py + ph);
    g.addColorStop(0, '#7ec8ef');
    g.addColorStop(1, '#2e8bc0');
    ctx.fillStyle = g;
    roundRect(ctx, px, py, pw, ph, 22);
    ctx.fill();
  }
  // 相框描边
  ctx.strokeStyle = 'rgba(255,225,166,.55)';
  ctx.lineWidth = 3;
  roundRect(ctx, px, py, pw, ph, 22);
  ctx.stroke();
  // 顶部高光
  ctx.save();
  roundRect(ctx, px, py, pw, ph, 22);
  ctx.clip();
  const sheen = ctx.createLinearGradient(px, py, px + pw, py + ph * 0.7);
  sheen.addColorStop(0, 'rgba(255,255,255,.16)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(px, py, pw, ph);
  ctx.restore();

  // 昵称邀请文案
  const who = (nickname || '').trim();
  const invite = who
    ? t('share.inviteNamed', { name: who })
    : t('share.invite');
  ctx.fillStyle = '#fff4e4';
  ctx.font = '600 26px "Trebuchet MS", system-ui, "Microsoft YaHei", sans-serif';
  wrapText(ctx, invite, 40, 566, W - 240, 36, 3);

  // 成绩行
  if (info && info.score != null) {
    ctx.fillStyle = '#f7c46f';
    ctx.font = '800 22px "Trebuchet MS", system-ui, sans-serif';
    const bits = [`SCORE ${info.score}`];
    if (info.level) bits.push(`LV ${info.level}`);
    if (info.stars != null) bits.push(`${info.stars}/3 ★`);
    ctx.fillText(bits.join('   ·   '), 40, 640);
  }

  // 二维码
  drawQr(ctx, W - 186, 560, 130);
  ctx.fillStyle = '#e9c48c';
  ctx.font = '600 14px "Trebuchet MS", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(t('share.scanTip'), W - 121, 716);
  ctx.textAlign = 'left';

  // 徽章
  drawEmblem(ctx, 76, 748, 38);

  // 底部信息
  ctx.fillStyle = '#ffdfae';
  ctx.font = '800 20px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText('pipygames.com', 132, 744);
  ctx.fillStyle = '#c9a678';
  ctx.font = '500 15px "Trebuchet MS", system-ui, "Microsoft YaHei", sans-serif';
  wrapText(ctx, t('share.cardTip'), 132, 774, W - 180, 22, 3);

  // 底部装饰条
  const bar = ctx.createLinearGradient(0, H - 14, 0, H);
  bar.addColorStop(0, 'rgba(255,200,120,0)');
  bar.addColorStop(1, 'rgba(255,200,120,.35)');
  ctx.fillStyle = bar;
  ctx.fillRect(0, H - 14, W, 14);

  return cv.toDataURL('image/png');
}

function downloadDataUrl(dataUrl, filename) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function downloadCard(dataUrl, filename = 'pantry-pairs-card.png') {
  downloadDataUrl(dataUrl, filename);
}

// 主分享入口
export function doShare(target, opts) {
  const { url = SHARE_URL, text = t('share.shareText'), nickname = '', gameCanvas, info } = opts || {};
  trackShare(target.id, 'start');

  if (isMobile() && navigator.share) {
    navigator.share({ title: 'Pantry Pairs', text, url }).then(
      () => trackShare(target.id, 'success'),
      () => trackShare(target.id, 'cancel'),
    );
    return { type: 'native' };
  }

  if (target.card) {
    const card = generateCard(gameCanvas, nickname, info);
    trackShare(target.id, 'card');
    return { type: 'card', card };
  }

  const link = target.web(url, text);
  window.open(link, '_blank', 'noopener');
  trackShare(target.id, 'web');
  return { type: 'web', link };
}

export function trackShare(platform, result) {
  try {
    const ev = { type: 'share', platform, result, ts: Date.now() };
    window.__SHARE_EVENTS__ = window.__SHARE_EVENTS__ || [];
    window.__SHARE_EVENTS__.push(ev);
    console.log('[SHARE]', ev);
    if (window.SDK && typeof window.SDK.track === 'function') window.SDK.track('share', ev);
  } catch (e) { /* noop */ }
}

export function copyLink(url = SHARE_URL) {
  if (navigator.clipboard) navigator.clipboard.writeText(url).catch(() => {});
  return url;
}
