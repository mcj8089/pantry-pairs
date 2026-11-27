// =============================================================
// 调色板与数学工具 (Palette & Math)
// 统一暖色厨房主题色系，所有绘制模块共享。
// =============================================================

export const C = {
  // 木质
  wood: '#C98A4B',
  woodLight: '#E3B27A',
  woodDark: '#8A5423',
  woodDeep: '#5C3617',
  // 奶油 / 纸张
  cream: '#FFF6E6',
  creamDark: '#F0DCBB',
  ivory: '#FFFBF2',
  paper: '#FBEED6',
  // 主题色
  teal: '#2E7F76',
  tealDark: '#1B5B54',
  tealLight: '#67BCB1',
  coral: '#FF7A59',
  coralDark: '#D24E33',
  mustard: '#F2B233',
  mustardDark: '#C98A1B',
  plum: '#5B3A57',
  plumDark: '#392237',
  // 描边 / 文字
  ink: '#3B2415',
  inkSoft: '#6B4B33',
  outline: '#7A4A22',
  // 天空（卡背）
  sky1: '#9BDCF5',
  sky2: '#4AA6D6',
  sky3: '#2E7FBB',
  // 通用
  white: '#FFFFFF',
  shadow: 'rgba(54,30,12,0.42)',
  shadowSoft: 'rgba(54,30,12,0.22)',
};

// 数值工具
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const inv = (a, b, v) => (b - a === 0 ? 0 : (v - a) / (b - a));
export const TAU = Math.PI * 2;

// 缓动
export const ease = {
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  outQuart: (t) => 1 - Math.pow(1 - t, 4),
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outBack: (t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2),
  outElastic: (t) => {
    if (t === 0 || t === 1) return t;
    const c4 = (TAU) / 3;
    return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
  },
  outBounce: (t) => {
    const n1 = 7.5625, d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) { t -= 1.5 / d1; return n1 * t * t + 0.75; }
    if (t < 2.5 / d1) { t -= 2.25 / d1; return n1 * t * t + 0.9375; }
    t -= 2.625 / d1; return n1 * t * t + 0.984375;
  },
};

// 确定性伪随机（用于纹理，保证每次绘制一致）
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// 颜色微调
export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = clamp(Math.round(r + amt), 0, 255);
  g = clamp(Math.round(g + amt), 0, 255);
  b = clamp(Math.round(b + amt), 0, 255);
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

export function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
