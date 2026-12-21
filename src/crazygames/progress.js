/**
 * Save data and meta progression for Vialtide: stars, unlocks, daily puzzle, login streak,
 * daily goals and theme unlocks. Pure functions; every update returns a new save object.
 */
import { createRng } from './engine';

export const SAVE_KEY = 'vialtide.save.v1';
export const START_HINTS = 3;
export const FREE_UNDOS = 3;
export const REWARD_UNDOS = 5;
export const REWARD_HINTS = 2;
export const GOAL_REWARD_HINTS = 1;
export const STREAK_REWARD_HINTS = 1;

/** 3★ within 15% (min +2) of the optimal move count, 2★ within 50%, else 1★. */
export const starsFor = (moves, par, { extraTube = false } = {}) => {
  const three = par + Math.max(2, Math.ceil(par * 0.15));
  const two = Math.ceil(par * 1.5);
  const raw = moves <= three ? 3 : moves <= two ? 2 : 1;
  return extraTube ? Math.min(raw, 2) : raw;
};

export const THEMES = [
  { id: 'tide', stars: 0, streak: 0 },
  { id: 'ember', stars: 30, streak: 0 },
  { id: 'dusk', stars: 0, streak: 3 },
  { id: 'grove', stars: 90, streak: 0 },
  { id: 'aurora', stars: 180, streak: 0 },
  { id: 'prism', stars: 0, streak: 7 },
  { id: 'abyss', stars: 360, streak: 0 },
];

const GOAL_POOL = [
  { id: 'clear3', kind: 'clear', target: 3 },
  { id: 'clear5', kind: 'clear', target: 5 },
  { id: 'stars6', kind: 'stars', target: 6 },
  { id: 'perfect2', kind: 'perfect', target: 2 },
  { id: 'frost2', kind: 'frost', target: 2 },
  { id: 'daily', kind: 'daily', target: 1 },
];

export const defaultSave = () => ({
  v: 1,
  unlocked: 1,
  current: 1,
  stars: {},
  best: {},
  hints: START_HINTS,
  theme: 'tide',
  seenThemes: ['tide'],
  streak: { count: 0, best: 0, last: null },
  daily: { date: null, stars: 0 },
  goals: { date: null, ids: [], progress: {}, claimed: [] },
  tutorialDone: false,
  frostTipDone: false,
  cleared: 0,
});

export const parseSave = (raw) => {
  const base = defaultSave();
  if (!raw) return base;
  try {
    const data = JSON.parse(raw);
    if (!data || data.v !== 1) return base;
    return {
      ...base,
      ...data,
      streak: { ...base.streak, ...data.streak },
      daily: { ...base.daily, ...data.daily },
      goals: { ...base.goals, ...data.goals },
    };
  } catch {
    return base;
  }
};

export const totalStars = (save) => Object.values(save.stars).reduce((a, b) => a + b, 0);

export const isThemeUnlocked = (save, theme) =>
  totalStars(save) >= theme.stars && save.streak.best >= theme.streak;

export const unlockedThemes = (save) => THEMES.filter((t) => isThemeUnlocked(save, t)).map((t) => t.id);

/** Next locked theme reachable by stars, for the progress bar. */
export const nextStarTheme = (save) => THEMES.find((t) => t.stars > totalStars(save)) || null;

// ---- dates ---------------------------------------------------------------------------

export const dayKey = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const dayNumber = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
};

export const dailyIndex = (key, poolSize) => ((dayNumber(key) % poolSize) + poolSize) % poolSize;

// ---- login streak ----------------------------------------------------------------------

/** Called once per session start. Returns { save, rewarded } where rewarded is the hint bonus given today. */
export const touchStreak = (save, today) => {
  const { last, count, best } = save.streak;
  if (last === today) return { save, rewarded: 0 };
  const continued = last !== null && dayNumber(today) - dayNumber(last) === 1;
  const nextCount = continued ? count + 1 : 1;
  return {
    save: {
      ...save,
      hints: save.hints + STREAK_REWARD_HINTS,
      streak: { count: nextCount, best: Math.max(best, nextCount), last: today },
    },
    rewarded: STREAK_REWARD_HINTS,
  };
};

// ---- daily goals -----------------------------------------------------------------------

export const goalsFor = (today) => {
  const rng = createRng(dayNumber(today) * 2654435761);
  const pool = [...GOAL_POOL];
  const picks = [];
  while (picks.length < 3) picks.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return picks;
};

export const goalById = (id) => GOAL_POOL.find((g) => g.id === id);

export const ensureGoals = (save, today) => {
  if (save.goals.date === today) return save;
  return { ...save, goals: { date: today, ids: goalsFor(today).map((g) => g.id), progress: {}, claimed: [] } };
};

const bumpGoals = (save, kind, amount) => {
  const progress = { ...save.goals.progress };
  save.goals.ids.map(goalById).filter((g) => g.kind === kind).forEach((g) => {
    progress[g.id] = Math.min(g.target, (progress[g.id] || 0) + amount);
  });
  return { ...save, goals: { ...save.goals, progress } };
};

export const claimableGoals = (save) =>
  save.goals.ids.filter((id) => !save.goals.claimed.includes(id) && (save.goals.progress[id] || 0) >= goalById(id).target);

export const claimGoal = (save, id) => {
  if (!claimableGoals(save).includes(id)) return save;
  return {
    ...save,
    hints: save.hints + GOAL_REWARD_HINTS,
    goals: { ...save.goals, claimed: [...save.goals.claimed, id] },
  };
};

// ---- results ---------------------------------------------------------------------------

/**
 * Records a cleared campaign level. Stars only ever go up.
 * @returns {{ save: object, stars: number, newBest: boolean }}
 */
export const recordLevel = (save, level, moves, { extraTube = false, frost = false, levelCount }) => {
  const stars = starsFor(moves, level.par, { extraTube });
  const prevStars = save.stars[level.id] || 0;
  const prevBest = save.best[level.id];
  const newBest = prevBest === undefined || moves < prevBest;
  let next = {
    ...save,
    stars: { ...save.stars, [level.id]: Math.max(prevStars, stars) },
    best: { ...save.best, [level.id]: newBest ? moves : prevBest },
    unlocked: Math.min(levelCount, Math.max(save.unlocked, level.id + 1)),
    cleared: save.cleared + 1,
  };
  next = bumpGoals(next, 'clear', 1);
  next = bumpGoals(next, 'stars', stars);
  if (stars === 3) next = bumpGoals(next, 'perfect', 1);
  if (frost) next = bumpGoals(next, 'frost', 1);
  return { save: next, stars, newBest };
};

export const recordDaily = (save, today, moves, par, { extraTube = false } = {}) => {
  const stars = starsFor(moves, par, { extraTube });
  const already = save.daily.date === today;
  const next = {
    ...save,
    daily: { date: today, stars: already ? Math.max(save.daily.stars, stars) : stars },
  };
  return { save: already ? next : bumpGoals(next, 'daily', 1), stars };
};

/** Theme ids unlocked but not yet seen in the collection, for the "new" badge. */
export const newThemes = (save) => unlockedThemes(save).filter((id) => !save.seenThemes.includes(id));

export const markThemesSeen = (save) => ({ ...save, seenThemes: unlockedThemes(save) });
