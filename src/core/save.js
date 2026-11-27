// =============================================================
// 存档模块 (Save / Load via localStorage)
// 保存关卡进度、星级、最高分、教学状态、音效设置。
// =============================================================
const KEY = 'pantry_pairs_save_v1';

const DEFAULT_SAVE = {
  unlockedLevel: 1,
  tutorialSeen: false,
  stars: {},        // { levelId: 0..3 }
  bestScore: {},    // { levelId: number }
  bestMoves: {},    // { levelId: number }
  sfxOn: true,
  musicOn: true,
  totalMatches: 0,
};

let cache = null;

export function loadSave() {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? mergeDeep({ ...DEFAULT_SAVE }, JSON.parse(raw)) : { ...DEFAULT_SAVE };
  } catch (e) {
    cache = { ...DEFAULT_SAVE };
  }
  return cache;
}

function mergeDeep(base, extra) {
  for (const k of Object.keys(extra || {})) {
    if (extra[k] && typeof extra[k] === 'object' && !Array.isArray(extra[k])) {
      base[k] = { ...(base[k] || {}), ...extra[k] };
    } else {
      base[k] = extra[k];
    }
  }
  return base;
}

export function saveSave(partial) {
  const s = loadSave();
  Object.assign(s, partial);
  cache = s;
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch (e) { /* 隐私模式静默失败 */ }
  return s;
}

export function unlockLevel(n) {
  const s = loadSave();
  if (n > s.unlockedLevel) saveSave({ unlockedLevel: n });
}

export function markTutorialSeen() {
  saveSave({ tutorialSeen: true });
}

// 记录一次通关结果，返回是否刷新纪录
export function recordResult(levelId, { score, moves, stars }) {
  const s = loadSave();
  const prevBest = s.bestScore[levelId] || 0;
  const prevStars = s.stars[levelId] || 0;
  s.bestScore[levelId] = Math.max(prevBest, score);
  s.stars[levelId] = Math.max(prevStars, stars);
  const prevMoves = s.bestMoves[levelId] || 9999;
  s.bestMoves[levelId] = Math.min(prevMoves, moves);
  saveSave({ bestScore: s.bestScore, stars: s.stars, bestMoves: s.bestMoves });
  return { newBest: score > prevBest, best: s.bestScore[levelId] };
}

export function totalStars() {
  const s = loadSave();
  return Object.values(s.stars).reduce((a, b) => a + (b || 0), 0);
}

export function resetProgress() {
  const s = loadSave();
  const keep = { sfxOn: s.sfxOn, musicOn: s.musicOn };
  cache = { ...DEFAULT_SAVE, ...keep };
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) { /* noop */ }
  return cache;
}
