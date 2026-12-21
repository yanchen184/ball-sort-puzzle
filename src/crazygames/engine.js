/**
 * Vialtide rules engine (CrazyGames build). Pure functions, shared by the game UI,
 * the level builder script and the tests.
 *
 * A tube is a string read bottom → top: "abca" has "a" on top. Capacity is 4.
 * One move takes the top orb of one tube and drops it on another tube whose top orb
 * has the same colour, or on an empty tube.
 * Frost vials: ice[i] = n means tube i is frozen until n tubes have been completed
 * (full and one colour). A frozen tube can neither give nor take orbs. Once thawed it
 * stays thawed.
 */

export const CAPACITY = 4;

/**
 * @typedef {{ tube: number, need: number }} Ice
 * @typedef {{ tubes: string[], ice: Ice[] }} Level
 * @typedef {{ tubes: string[], frozen: number[] }} State  frozen: tube indexes still frozen
 * @typedef {{ from: number, to: number }} Move
 */

export const isComplete = (tube) => tube.length === CAPACITY && /^(.)\1*$/.test(tube);

export const completedCount = (tubes) => tubes.reduce((n, t) => n + (isComplete(t) ? 1 : 0), 0);

/** @param {Level} level @returns {State} */
export const initialState = (level) => {
  const tubes = [...level.tubes];
  const done = completedCount(tubes);
  const frozen = level.ice.filter((ice) => done < ice.need).map((ice) => ice.tube);
  return { tubes, frozen };
};

export const top = (tube) => (tube.length ? tube[tube.length - 1] : null);

/** @param {State} state */
export const canMove = (state, from, to) => {
  if (from === to) return false;
  const src = state.tubes[from];
  const dst = state.tubes[to];
  if (src === undefined || dst === undefined) return false;
  if (!src.length || dst.length >= CAPACITY) return false;
  if (state.frozen.includes(from) || state.frozen.includes(to)) return false;
  return !dst.length || top(dst) === top(src);
};

/**
 * @param {Level} level  needed for the thaw thresholds
 * @param {State} state
 * @param {Move} move
 * @returns {State}
 */
export const applyMove = (level, state, { from, to }) => {
  const ball = top(state.tubes[from]);
  const tubes = state.tubes.map((t, i) => {
    if (i === from) return t.slice(0, -1);
    if (i === to) return t + ball;
    return t;
  });
  if (!state.frozen.length) return { tubes, frozen: state.frozen };
  const done = completedCount(tubes);
  const frozen = state.frozen.filter((i) => {
    const ice = level.ice.find((x) => x.tube === i);
    return done < ice.need;
  });
  return { tubes, frozen };
};

/** @param {State} state */
export const isSolved = (state) => state.tubes.every((t) => t.length === 0 || isComplete(t));

/** @param {State} state @returns {Move[]} */
export const legalMoves = (state) => {
  const moves = [];
  for (let from = 0; from < state.tubes.length; from += 1) {
    for (let to = 0; to < state.tubes.length; to += 1) {
      if (canMove(state, from, to)) moves.push({ from, to });
    }
  }
  return moves;
};

/** No legal move left and not solved. */
export const isDeadEnd = (state) => !isSolved(state) && legalMoves(state).length === 0;

/**
 * Lower bound on the moves still needed: every orb above its tube's bottom run must move,
 * and for each colour only one bottom run can stay where it is.
 * @param {string[]} tubes
 */
export const estimate = (tubes) => {
  let misplaced = 0;
  const runs = new Map();
  for (const t of tubes) {
    if (!t.length) continue;
    let run = 1;
    while (run < t.length && t[run] === t[0]) run += 1;
    misplaced += t.length - run;
    const list = runs.get(t[0]);
    if (list) list.push(run);
    else runs.set(t[0], [run]);
  }
  runs.forEach((list) => {
    if (list.length < 2) return;
    let total = 0;
    let max = 0;
    for (const r of list) {
      total += r;
      if (r > max) max = r;
    }
    misplaced += total - max;
  });
  return misplaced;
};

/** Plain tubes are interchangeable; frost vials keep their position and frozen flag. */
export const stateKey = (level, state) => {
  if (!level.ice.length) return [...state.tubes].sort().join('|');
  const iceTubes = new Set(level.ice.map((x) => x.tube));
  const plain = state.tubes.filter((_, i) => !iceTubes.has(i)).sort().join('|');
  const iced = level.ice.map((x) => `${state.tubes[x.tube]}${state.frozen.includes(x.tube) ? '*' : ''}`).join('|');
  return `${plain}#${iced}`;
};

/** Seeded PRNG (mulberry32). */
export const createRng = (seed) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const COLOR_KEYS = 'abcdefghijkl';

/**
 * Random level: `colors` full tubes of shuffled orbs plus `empty` empty tubes; `ice` picks
 * random filled tubes as frost vials with the given thaw thresholds.
 * @param {{ colors: number, empty: number, ice?: number[] }} spec
 * @param {() => number} rng
 * @returns {Level}
 */
export const generateLevel = ({ colors, empty, ice = [] }, rng) => {
  const orbs = COLOR_KEYS.slice(0, colors).repeat(CAPACITY).split('');
  for (let i = orbs.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [orbs[i], orbs[j]] = [orbs[j], orbs[i]];
  }
  const tubes = [];
  for (let i = 0; i < colors; i += 1) tubes.push(orbs.slice(i * CAPACITY, (i + 1) * CAPACITY).join(''));
  for (let i = 0; i < empty; i += 1) tubes.push('');
  const picks = [];
  const pool = tubes.map((_, i) => i).filter((i) => tubes[i].length);
  ice.forEach((need) => {
    const k = Math.floor(rng() * pool.length);
    picks.push({ tube: pool.splice(k, 1)[0], need });
  });
  return { tubes, ice: picks.sort((a, b) => a.tube - b.tube) };
};
