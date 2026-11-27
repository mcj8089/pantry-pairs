// =============================================================
// 广告模块 (Ads)
// 预留广告 SDK 接入位：展示/频率控制/埋点统一在此，游戏逻辑只调用接口。
// 当前 enabled:false 时不产生任何视觉干扰。
// =============================================================
import { ADS_CONFIG, trackAd } from '../../config/ads.config.js';

const state = {
  sessionInterstitials: 0,
  lastInterstitial: 0,
  lastSplash: 0,
  levelsSinceInterstitial: 0,
};

export function adEnabled() {
  return !!ADS_CONFIG.enabled;
}

export function hasSdk() {
  return !!(window.AdsSDK || window.adSdk);
}

// 开屏广告位（预留）
export function showSplashAd() {
  if (!adEnabled() || !ADS_CONFIG.slots.splash.enabled) return false;
  const now = Date.now();
  if (now - state.lastSplash < ADS_CONFIG.slots.splash.minInterval) return false;
  state.lastSplash = now;
  trackAd(ADS_CONFIG.slots.splash.id, 'show');
  // 接入真实 SDK 时在此调用：window.AdsSDK.showSplash(slot.id)
  return true;
}

// 关卡间插屏（预留，按 everyLevels 频率）
export function maybeShowInterstitial(levelCleared) {
  if (!adEnabled() || !ADS_CONFIG.slots.interstitial.enabled) return false;
  const slot = ADS_CONFIG.slots.interstitial;
  state.levelsSinceInterstitial += 1;
  if (state.levelsSinceInterstitial < (slot.everyLevels || 1)) return false;
  if (state.sessionInterstitials >= ADS_CONFIG.frequency.maxInterstitialPerSession) return false;
  const now = Date.now();
  if (now - state.lastInterstitial < slot.minInterval) return false;
  state.levelsSinceInterstitial = 0;
  state.lastInterstitial = now;
  state.sessionInterstitials += 1;
  trackAd(slot.id, 'show');
  // 接入真实 SDK 时在此调用：window.AdsSDK.showInterstitial(slot.id)
  return true;
}

// 激励视频（预留）
export function showRewarded(onReward) {
  if (!adEnabled() || !ADS_CONFIG.slots.rewarded.enabled) {
    if (onReward) onReward(false);
    return false;
  }
  trackAd(ADS_CONFIG.slots.rewarded.id, 'show');
  // 接入真实 SDK 后按回调结果发放奖励
  if (onReward) onReward(true);
  return true;
}

// 横幅广告容器（预留）
export function renderBanner(mountEl) {
  if (!adEnabled() || !ADS_CONFIG.slots.banner.enabled || !mountEl) return;
  mountEl.innerHTML = '';
  mountEl.dataset.adSlot = ADS_CONFIG.slots.banner.id;
  trackAd(ADS_CONFIG.slots.banner.id, 'view');
}

export { trackAd };
