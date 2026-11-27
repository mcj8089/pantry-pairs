// =============================================================
// 游戏主配置 (Game Configuration)
// 物理/动画/相机/计分/提示等可调参数集中在此，方便手感调优。
// =============================================================
export const GAME_CONFIG = {
  // ---- 品牌信息 ----
  brand: 'Pantry Pairs',
  brandZh: '零食配对',
  subtitle: 'A Cozy Memory Match',
  subtitleZh: '暖心厨房记忆配对',
  site: 'pipygames.com',
  url: 'https://pipygames.com',
  version: '1.0.0',
  maxLevel: 10,

  // ---- 卡牌 ----
  card: {
    maxSize: 196,        // 桌面端卡牌最大边长(px)
    minSize: 40,         // 移动端卡牌最小边长(px)
    gapRatio: 0.16,      // 间距 = 卡牌边长 * gapRatio
    radiusRatio: 0.15,   // 圆角半径比例
    flipDuration: 0.36,  // 单次翻牌时长(秒)
    matchHold: 0.24,     // 配对成功后停留(秒)
    mismatchHold: 0.68,  // 配对失败后回翻等待(秒)
    liftHeight: 14,      // 翻牌时抬起高度(px)
    idleFloat: 1.0,      // 已配对卡牌的漂浮幅度
  },

  // ---- 棋盘布局 ----
  board: {
    padX: 20,
    padTop: 14,
    padBottom: 12,
    trayPad: 18,         // 木质托盘内边距
    maxTrayWidth: 1180,
  },

  // ---- 计分与星级 ----
  scoring: {
    match: 100,          // 每次配对基础分
    comboStep: 25,       // 连击每层加分
    comboMax: 10,        // 连击上限层数
    timeBonusPerSec: 2,  // 剩余时间每秒奖励（仅计时关卡）
    threeStarMoveRatio: 1.34, // 步数 <= 对数*该值 => 3 星
    twoStarMoveRatio: 1.78,   // 步数 <= 对数*该值 => 2 星
  },

  // ---- 提示 / 道具 ----
  hint: {
    idleSeconds: 9,      // 空闲多少秒后出现呼吸引导
    charges: 3,          // 每关提示次数
    peekSeconds: 1.5,    // 提示透视时长
    shuffleCharges: 2,   // 每关洗牌次数
  },

  // ---- 相机 ----
  camera: {
    shakeDecay: 8.0,     // 震屏衰减速度
    maxShake: 16,
  },

  // ---- 特效 ----
  effects: {
    maxParticles: 300,
    confettiCount: 90,
  },

  // ---- BOSS ----
  boss: {
    hpPerPair: 1,
    stealEvery: 18,      // 每隔多少秒偷走一张牌
    stealReturn: 7,      // 偷走后多少秒归还
    shuffleEvery: 30,    // 每隔多少秒打乱剩余牌（高级 BOSS）
    introHold: 2.2,      // BOSS 登场演出时长
  },

  // ---- 新手引导 ----
  tutorial: {
    autoShow: true,
    stepHold: 2.6,       // 每步演示循环时长
  },
};
