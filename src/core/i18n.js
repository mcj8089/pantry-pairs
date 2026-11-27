// =============================================================
// i18n 多语言模块
// 默认英文(en)，游戏内不显示切换按钮，统一由 config/locales.js 控制。
// =============================================================
import { LOCALES, DEFAULT_LANG } from '../../config/locales.js';

let currentLang = DEFAULT_LANG;

export function setLang(lang) {
  if (LOCALES[lang]) currentLang = lang;
}

export function getLang() {
  return currentLang;
}

// 支持 'a.b.c' 嵌套路径
export function t(path, vars) {
  const parts = path.split('.');
  let node = LOCALES[currentLang];
  for (const p of parts) {
    if (node == null) break;
    node = node[p];
  }
  if (typeof node !== 'string') return path;
  if (vars) {
    return node.replace(/\{(\w+)\}/g, (_, k) => (vars[k] != null ? vars[k] : ''));
  }
  return node;
}

// 取数组型文案（如引导步骤、加载提示）
export function tList(path) {
  const parts = path.split('.');
  let node = LOCALES[currentLang];
  for (const p of parts) {
    if (node == null) break;
    node = node[p];
  }
  return Array.isArray(node) ? node : [];
}

export function langPack() {
  return LOCALES[currentLang];
}

// 把静态 HTML 里的文案替换成当前语言
// 用法：<span data-i18n="menu.play">Play</span>
//       <input data-i18n-attr="placeholder:search.placeholder">
export function applyDom(root) {
  const scope = root || (typeof document !== 'undefined' ? document : null);
  if (!scope || !scope.querySelectorAll) return;
  scope.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    const val = t(key);
    if (val && val !== key) el.textContent = val;
  });
  scope.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    el.getAttribute('data-i18n-attr').split(';').forEach((pair) => {
      const [attr, key] = pair.split(':').map((x) => (x || '').trim());
      if (!attr || !key) return;
      const val = t(key);
      if (val && val !== key) el.setAttribute(attr, val);
    });
  });
}
