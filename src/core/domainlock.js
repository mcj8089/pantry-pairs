// =============================================================
// 域名锁模块 (Domain Lock)
// 仅允许 localhost / 127.0.0.1 / pipygames.com 运行；
// 其它域名加载完成后等待 3 秒自动跳转至 pipygames.com。
// =============================================================
import { isDomainAllowed, DOMAIN_CONFIG } from '../../config/domains.config.js';

export function checkDomain() {
  if (typeof window === 'undefined') return { allowed: true };
  const host = window.location.hostname;
  const protocol = window.location.protocol;
  const allowed = isDomainAllowed(host, protocol);
  return { allowed, host, protocol };
}

// 返回 true 表示被拦截（并已安排跳转）
export function applyDomainLock() {
  if (typeof window === 'undefined') return false;
  const { allowed, host } = checkDomain();
  if (allowed) {
    console.log('[DomainLock] allowed:', host || '(file)');
    return false;
  }
  console.warn('[DomainLock] blocked host:', host, '-> redirect in', DOMAIN_CONFIG.redirectDelay, 'ms');
  showRedirectNotice();
  setTimeout(() => {
    try {
      window.location.replace(DOMAIN_CONFIG.redirectTo);
    } catch (e) {
      window.location.href = DOMAIN_CONFIG.redirectTo;
    }
  }, DOMAIN_CONFIG.redirectDelay);
  return true;
}

// 拦截提示层：风格与游戏统一（不裸跳）
function showRedirectNotice() {
  if (document.getElementById('domainLockNotice')) return;
  const el = document.createElement('div');
  el.id = 'domainLockNotice';
  el.innerHTML = `
    <div class="dl-card">
      <div class="dl-badge">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <defs>
            <linearGradient id="dlg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#ffd98a"/><stop offset="1" stop-color="#f0a63c"/>
            </linearGradient>
          </defs>
          <path d="M60 6l42 17v33c0 26-17 45-42 58C35 101 18 82 18 56V23z" fill="url(#dlg)" stroke="#8a5423" stroke-width="5"/>
          <path d="M60 38v30" stroke="#6b3b12" stroke-width="9" stroke-linecap="round"/>
          <path d="M60 85v1" stroke="#6b3b12" stroke-width="11" stroke-linecap="round"/>
        </svg>
      </div>
      <h3>Unofficial hosting detected</h3>
      <p>This game is licensed to <b>pipygames.com</b>.<br>Redirecting you home in <b id="dlCount">3</b>s…</p>
      <a class="dl-btn" href="https://pipygames.com">Go now</a>
    </div>`;
  document.body.appendChild(el);
  let n = Math.ceil(DOMAIN_CONFIG.redirectDelay / 1000);
  const timer = setInterval(() => {
    n -= 1;
    const c = document.getElementById('dlCount');
    if (c) c.textContent = String(Math.max(0, n));
    if (n <= 0) clearInterval(timer);
  }, 1000);
}
