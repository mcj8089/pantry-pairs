// =============================================================
// 关卡配置 (Levels)
// 难度曲线：初始 6 对 -> 经典 8 对 -> 10 对 -> 12 对，
// 第 6 关与第 10 关为 BOSS 战（贪吃怪 Munchy）。
// cols*rows 必须为偶数，且等于 pairs*2。
// =============================================================
export const LEVELS = [
  {
    id: 1,
    name: { en: 'Morning Toast', zh: '晨光吐司' },
    cols: 3, rows: 4, pairs: 6,
    preview: 1.8,          // 开局预览秒数
    mismatchHold: 0.80,    // 回翻等待
    boss: null,
    foods: ['toast', 'strawberry', 'donut', 'cookie', 'popsicle', 'pizza'],
  },
  {
    id: 2,
    name: { en: 'Snack Shelf', zh: '零食货架' },
    cols: 4, rows: 4, pairs: 8,
    preview: 1.5,
    mismatchHold: 0.72,
    boss: null,
  },
  {
    id: 3,
    name: { en: 'Lunch Box', zh: '午餐盒' },
    cols: 4, rows: 4, pairs: 8,
    preview: 1.1,
    mismatchHold: 0.62,
    boss: null,
  },
  {
    id: 4,
    name: { en: 'Picnic Table', zh: '野餐桌' },
    cols: 4, rows: 5, pairs: 10,
    preview: 1.4,
    mismatchHold: 0.66,
    boss: null,
  },
  {
    id: 5,
    name: { en: 'Sweet Counter', zh: '甜点柜台' },
    cols: 5, rows: 4, pairs: 10,
    preview: 1.2,
    mismatchHold: 0.60,
    boss: null,
  },
  {
    id: 6,
    name: { en: "Munchy's Raid", zh: '贪吃怪来袭' },
    cols: 4, rows: 4, pairs: 8,
    preview: 1.6,
    mismatchHold: 0.68,
    timeLimit: 150,
    boss: { kind: 'munchy', tier: 1, stealEvery: 18, shuffleEvery: 0 },
  },
  {
    id: 7,
    name: { en: 'Pantry Puzzle', zh: '储藏室谜题' },
    cols: 5, rows: 4, pairs: 10,
    preview: 1.0,
    mismatchHold: 0.58,
    boss: null,
  },
  {
    id: 8,
    name: { en: 'Big Brunch', zh: '丰盛早午餐' },
    cols: 6, rows: 4, pairs: 12,
    preview: 1.5,
    mismatchHold: 0.62,
    boss: null,
  },
  {
    id: 9,
    name: { en: 'Midnight Snack', zh: '深夜加餐' },
    cols: 4, rows: 6, pairs: 12,
    preview: 1.2,
    mismatchHold: 0.56,
    boss: null,
  },
  {
    id: 10,
    name: { en: 'The Great Gobbler', zh: '大胃王决战' },
    cols: 6, rows: 4, pairs: 12,
    preview: 1.8,
    mismatchHold: 0.62,
    timeLimit: 210,
    boss: { kind: 'munchy', tier: 2, stealEvery: 16, shuffleEvery: 26 },
  },
];

// 依据关卡计算星级所需步数
export function starMoves(level) {
  return {
    three: Math.ceil(level.pairs * 1.34),
    two: Math.ceil(level.pairs * 1.78),
  };
}
