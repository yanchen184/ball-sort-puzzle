// Builds src/crazygames/levels.json: 200 campaign levels + a daily pool, each solved with
// optimal A* (par = minimum moves) and stored with its solution.
//   node scripts/crazygames/build-levels.mjs           build
//   node scripts/crazygames/build-levels.mjs --verify  replay every solution and re-solve
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  generateLevel, initialState, createRng, isComplete, canMove, applyMove, isSolved, stateKey,
} from '../../src/crazygames/engine.js';
import { solve } from '../../src/crazygames/solver.js';

const OUT = fileURLToPath(new URL('../../src/crazygames/levels.json', import.meta.url));
const CANDIDATES_PER_LEVEL = 3;
const MAX_NODES = 1_500_000;

const BANDS = [
  { count: 5, specs: [{ colors: 3, empty: 2 }] },
  { count: 7, specs: [{ colors: 4, empty: 2 }] },
  { count: 10, specs: [{ colors: 5, empty: 2 }] },
  { count: 10, specs: [{ colors: 5, empty: 2, ice: [1] }] },
  { count: 15, specs: [{ colors: 6, empty: 2 }, { colors: 6, empty: 2, ice: [1] }] },
  { count: 15, specs: [{ colors: 7, empty: 2 }, { colors: 7, empty: 2, ice: [1] }, { colors: 7, empty: 2, ice: [2] }] },
  { count: 18, specs: [{ colors: 8, empty: 2 }, { colors: 8, empty: 2, ice: [1] }, { colors: 8, empty: 2, ice: [2] }] },
  { count: 20, specs: [{ colors: 9, empty: 2 }, { colors: 9, empty: 2, ice: [1, 3] }, { colors: 9, empty: 2, ice: [2] }] },
  { count: 22, specs: [{ colors: 10, empty: 2 }, { colors: 10, empty: 2, ice: [1, 3] }, { colors: 10, empty: 2, ice: [2] }] },
  { count: 23, specs: [{ colors: 11, empty: 2 }, { colors: 11, empty: 2, ice: [2] }, { colors: 11, empty: 3, ice: [1, 3] }] },
  { count: 25, specs: [{ colors: 12, empty: 2 }, { colors: 12, empty: 3, ice: [2, 4] }] },
  { count: 30, specs: [{ colors: 12, empty: 2, ice: [2] }, { colors: 12, empty: 3, ice: [1, 3, 5] }, { colors: 12, empty: 2 }] },
];

const DAILY = {
  count: 60,
  specs: [{ colors: 7, empty: 2, ice: [1] }, { colors: 8, empty: 2, ice: [2] }, { colors: 9, empty: 2, ice: [1, 3] }],
};

// Search effort breaks ties between levels with the same par.
const score = (c) => c.par + Math.log2(c.expanded + 1) / 4;

const solveCandidate = (spec, seed, seen) => {
  const level = generateLevel(spec, createRng(seed));
  if (level.tubes.some(isComplete)) return null;
  const key = stateKey(level, initialState(level));
  if (seen.has(key)) return null;
  seen.add(key);
  const result = solve(level, initialState(level), { maxNodes: MAX_NODES });
  if (result.status !== 'solved') return null;
  return {
    tubes: level.tubes,
    ice: level.ice,
    par: result.moves.length,
    expanded: result.expanded,
    solution: result.moves.map(({ from, to }) => [from, to]),
  };
};

const collect = ({ count, specs }, seedBase, seen) => {
  const want = count * CANDIDATES_PER_LEVEL;
  const out = [];
  for (let i = 0; out.length < want; i += 1) {
    if (i > want * 20) throw new Error(`band ${JSON.stringify(specs)}: not enough solvable candidates`);
    const c = solveCandidate(specs[i % specs.length], seedBase + i, seen);
    if (c) out.push(c);
  }
  return out.sort((a, b) => score(a) - score(b));
};

// Evenly spaced picks from the sorted candidates, so each band ramps from its easier
// to its harder end.
const pickRamp = (sorted, count) => Array.from({ length: count }, (_, k) => {
  const idx = count === 1 ? 0 : Math.round((k * (sorted.length - 1)) / (count - 1));
  return sorted[idx];
});

const strip = ({ expanded, ...rest }) => rest;

const build = () => {
  const seen = new Set();
  const levels = [];
  BANDS.forEach((band, b) => {
    const t = Date.now();
    const picks = pickRamp(collect(band, 100_000 * (b + 1), seen), band.count);
    picks.forEach((p) => levels.push({ id: levels.length + 1, ...strip(p) }));
    console.log(`band ${b + 1}: levels ${levels.length - band.count + 1}-${levels.length} par ${picks.map((p) => p.par).join(',')} (${Date.now() - t}ms)`);
  });
  // Daily pool: middle of the candidate range, shuffled by a fixed seed.
  const dailySorted = collect(DAILY, 9_000_000, seen);
  const from = Math.floor(dailySorted.length / 6);
  const mid = dailySorted.slice(from, from + DAILY.count);
  const rng = createRng(20261222);
  for (let i = mid.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [mid[i], mid[j]] = [mid[j], mid[i]];
  }
  const daily = mid.map((p, i) => ({ id: `d${i + 1}`, ...strip(p) }));
  console.log(`daily: ${daily.length} levels, par ${Math.min(...daily.map((d) => d.par))}-${Math.max(...daily.map((d) => d.par))}`);
  writeFileSync(OUT, `${JSON.stringify({ version: 1, levels, daily })}\n`);
  console.log(`wrote ${OUT}`);
};

const replay = (level) => {
  let state = initialState(level);
  for (const [from, to] of level.solution) {
    if (!canMove(state, from, to)) return false;
    state = applyMove(level, state, { from, to });
  }
  return isSolved(state);
};

const verify = () => {
  const { levels, daily } = JSON.parse(readFileSync(OUT, 'utf8'));
  const all = [...levels, ...daily];
  const errors = [];
  if (levels.length < 200) errors.push(`only ${levels.length} campaign levels`);
  all.forEach((level) => {
    if (level.solution.length !== level.par) errors.push(`${level.id}: solution length ${level.solution.length} != par ${level.par}`);
    if (!replay(level)) errors.push(`${level.id}: stored solution does not solve the level`);
    const r = solve(level, initialState(level), { maxNodes: MAX_NODES });
    if (r.status !== 'solved' || r.moves.length !== level.par) errors.push(`${level.id}: re-solve gives ${r.status} ${r.moves?.length}`);
  });
  const pars = levels.map((l) => l.par);
  const window = 10;
  const avgs = pars.map((_, i) => pars.slice(Math.max(0, i - window + 1), i + 1).reduce((a, b) => a + b, 0) / Math.min(i + 1, window));
  const maxDip = Math.max(...avgs.map((a, i) => (i ? avgs[i - 1] - a : 0)));
  console.log(`verified ${all.length} levels (${levels.length} campaign, ${daily.length} daily); par ${pars[0]} → ${pars[pars.length - 1]}; max dip of 10-level average ${maxDip.toFixed(2)}`);
  if (maxDip > 2) errors.push(`difficulty curve dips by ${maxDip.toFixed(2)}`);
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  console.log('OK');
};

if (process.argv.includes('--verify')) verify();
else build();
