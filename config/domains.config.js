// =============================================================
// 域名锁配置 (Domain Lock Configuration)
// 游戏仅允许在 localhost / 127.0.0.1 / pipygames.com 下正常运行；
// 其它域名加载完成后等待 3 秒自动跳转至 pipygames.com。
// =============================================================
export const DOMAIN_CONFIG = {
  // 允许的域名白名单
  allowed: [
    'localhost',
    '127.0.0.1',
    'pipygames.com',
    'www.pipygames.com',
  ],
  // 允许 file:// 直接双击打开（单文件离线版）
  allowFile: true,
  // 跳转目标
  redirectTo: 'https://pipygames.com',
  // 拦截后等待多少毫秒再跳转（需求：3 秒）
  redirectDelay: 3000,
  // 域名锁总开关（部署时必须为 true）
  enabled: true,
};

// 判断当前 host 是否在白名单内
export function isDomainAllowed(hostname, protocol) {
  if (!DOMAIN_CONFIG.enabled) return true;
  if (protocol === 'file:' && DOMAIN_CONFIG.allowFile) return true;
  const h = (hostname || '').toLowerCase().replace(/:\d+$/, '');
  if (!h) return !!DOMAIN_CONFIG.allowFile;
  return DOMAIN_CONFIG.allowed.some((d) => h === d || h.endsWith('.' + d));
}
