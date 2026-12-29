export interface LevelRecord {
  unlocked: number; // highest 1-based level unlocked
  completed: Record<number, number>; // 1-based level -> stars (1..3)
}

const LEVELS_STORAGE_KEY = 'game_vo_tri_levels_v1';

type AllLevelsMap = Record<string, LevelRecord>;

function readAllLevels(): AllLevelsMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LEVELS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as AllLevelsMap;
  } catch {
    return {};
  }
}

function writeAllLevels(data: AllLevelsMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LEVELS_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadLevelRecord(gameKey: string): LevelRecord {
  const all = readAllLevels();
  const rec = all[gameKey];
  if (!rec || typeof rec !== 'object') {
    return {unlocked: 1, completed: {}};
  }
  const unlocked = typeof rec.unlocked === 'number' && rec.unlocked >= 1 ? Math.floor(rec.unlocked) : 1;
  const completed: Record<number, number> = {};
  if (rec.completed && typeof rec.completed === 'object') {
    for (const [k, v] of Object.entries(rec.completed)) {
      const lvl = Number(k);
      if (Number.isFinite(lvl) && lvl >= 1 && typeof v === 'number' && v >= 1) {
        completed[lvl] = Math.min(3, Math.floor(v));
      }
    }
  }
  return {unlocked, completed};
}

export function saveLevelClear(gameKey: string, clearedLevel1Based: number, stars = 1): LevelRecord {
  const all = readAllLevels();
  const cur = loadLevelRecord(gameKey);
  const clampedStars = Math.max(1, Math.min(3, Math.floor(stars)));
  const prevStars = cur.completed[clearedLevel1Based] ?? 0;
  const next: LevelRecord = {
    unlocked: Math.max(cur.unlocked, clearedLevel1Based + 1),
    completed: {
      ...cur.completed,
      [clearedLevel1Based]: Math.max(prevStars, clampedStars),
    },
  };
  all[gameKey] = next;
  writeAllLevels(all);
  return next;
}

export function unlockLevel(gameKey: string, level1Based: number): LevelRecord {
  const all = readAllLevels();
  const cur = loadLevelRecord(gameKey);
  const next: LevelRecord = {
    unlocked: Math.max(cur.unlocked, Math.floor(level1Based)),
    completed: cur.completed,
  };
  all[gameKey] = next;
  writeAllLevels(all);
  return next;
}
