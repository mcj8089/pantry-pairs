// =============================================================
// 广告位配置 (Ad SDK Configuration)
// 预留广告 SDK 配置位，支持后续快速接入广告账号。
// 配置项：广告位 ID、渠道开关、展示频率控制。
// =============================================================
export const ADS_CONFIG = {
  enabled: false,          // 广告总开关（接入账号后置 true）
  provider: 'placeholder', // adsense / unity / ironsource / applovin
  appId: 'YOUR_APP_ID',
  slots: {
    splash: {
      id: 'PP_SPLASH_01',
      enabled: false,
      channel: 'splash',
      minInterval: 120000,
    },
    interstitial: {
      id: 'PP_INTERSTITIAL_01',
      enabled: false,
      channel: 'interstitial',
      minInterval: 90000,
      everyLevels: 2,      // 每通关 N 关展示一次
    },
    rewarded: {
      id: 'PP_REWARDED_01',
      enabled: false,
      channel: 'rewarded',
      reward: 'hint',      // 激励视频奖励：额外提示次数
    },
    banner: {
      id: 'PP_BANNER_01',
      enabled: false,
      channel: 'banner',
    },
  },
  frequency: {
    maxInterstitialPerSession: 5,
    firstDelay: 30000,
  },
};

// 简易埋点：记录广告展示/点击（后续可对接真实 SDK）
export function trackAd(slot, action) {
  try {
    const ev = { type: 'ad', slot, action, ts: Date.now() };
    if (typeof window !== 'undefined') {
      window.__AD_EVENTS__ = window.__AD_EVENTS__ || [];
      window.__AD_EVENTS__.push(ev);
    }
    console.log('[ADS]', ev);
  } catch (e) { /* noop */ }
}
