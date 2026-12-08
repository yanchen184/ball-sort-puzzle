// 以題庫自對打，輸出 docs/metrics.json 並對 docs/acceptance.md 的 PLAY-M1..M5 判定通過與否。
// 執行：npm run metrics
import { writeFileSync } from 'node:fs';
import { DIFFICULTY_LEVELS } from '../src/utils/difficulty.js';
import { canMove, createRng, isSolved } from '../src/utils/gameUtils.js';
import { applyMove, estimate, solve } from '../src/utils/solver.js';
import { PUZZLE_BANK } from '../src/utils/puzzleBank.js';
import { puzzleFromSeed } from '../src/utils/puzzles.js';

const MAX_MOVES = 1000;
const RUNS_PER_PUZZLE = 3;
const PAR_BUDGET = 3;
const SOLVER = { maxNodes: 200000, weight: 2 };
const OUT = new URL('../docs/metrics.json', import.meta.url);
const LEVELS = Object.keys(DIFFICULTY_LEVELS);

const legalMoves = (tubes) => {
  const moves = [];
  tubes.forEach((_, from) => tubes.forEach((__, to) => {
    if (from !== to && canMove(tubes, from, to)) moves.push({ from, to });
  }));
  return moves;
};

const keyOf = (tubes) => tubes.map((tube) => tube.join(',')).join('|');

/** 亂走合法步。 */
const randomPick = (moves, _tubes, rng) => moves[Math.floor(rng() * moves.length)];

/** 每步挑走完後估計值最小、且沒走過的盤面；同分隨機。 */
const greedyPick = (moves, tubes, rng, seen) => {
  const scored = moves
    .map((move) => ({ move, next: applyMove(tubes, move) }))
    .filter(({ next }) => !seen.has(keyOf(next)))
    .map((entry) => ({ ...entry, score: estimate(entry.next) + rng() * 0.5 }));
  if (scored.length === 0) return randomPick(moves, tubes, rng);
  return scored.reduce((best, entry) => (entry.score < best.score ? entry : best)).move;
};

/** @returns {{ outcome: 'solved'|'dead'|'limit', steps: number }} */
const play = (start, pick, rng) => {
  let tubes = start;
  const seen = new Set([keyOf(tubes)]);
  for (let step = 0; step < MAX_MOVES; step += 1) {
    if (isSolved(tubes)) return { outcome: 'solved', steps: step };
    const moves = legalMoves(tubes);
    if (moves.length === 0) return { outcome: 'dead', steps: step };
    tubes = applyMove(tubes, pick(moves, tubes, rng, seen));
    seen.add(keyOf(tubes));
  }
  return { outcome: isSolved(tubes) ? 'solved' : 'limit', steps: MAX_MOVES };
};

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

const pct = (count, total) => Math.round((count / total) * 1000) / 10;

const measureLevel = (difficulty) => {
  const entries = PUZZLE_BANK[difficulty];
  const tally = { random: { solved: 0, dead: 0, limit: 0 }, greedy: { solved: 0, dead: 0, limit: 0 } };
  const withinBudget = { random: 0, greedy: 0 };
  let solvable = 0;
  for (const [seed, par] of entries) {
    const tubes = puzzleFromSeed(difficulty, seed);
    const result = solve(tubes, SOLVER);
    if (result.status === 'solved' && result.moves.length === par) solvable += 1;
    for (let run = 0; run < RUNS_PER_PUZZLE; run += 1) {
      const games = {
        random: play(tubes, randomPick, createRng(seed * 101 + run)),
        greedy: play(tubes, greedyPick, createRng(seed * 211 + run)),
      };
      for (const [bot, { outcome, steps }] of Object.entries(games)) {
        tally[bot][outcome] += 1;
        if (outcome === 'solved' && steps <= PAR_BUDGET * par) withinBudget[bot] += 1;
      }
    }
  }
  const games = entries.length * RUNS_PER_PUZZLE;
  return {
    puzzles: entries.length,
    solvableRate: pct(solvable, entries.length),
    parMedian: median(entries.map(([, par]) => par)),
    randomSolvedRate: pct(tally.random.solved, games),
    randomDeadEndRate: pct(tally.random.dead, games),
    greedySolvedRate: pct(tally.greedy.solved, games),
    randomSolvedWithinBudgetRate: pct(withinBudget.random, games),
    greedySolvedWithinBudgetRate: pct(withinBudget.greedy, games),
  };
};

/** PLAY-M4 每級目標區間：[隨機 bot 解完率下限, 上限]、[參考步數中位數下限, 上限]（含端點）。 */
export const PLAY_M4_TARGETS = {
  BEGINNER: { random: [90, 100], par: [10, 17] },
  EASY: { random: [75, 97], par: [17, 25] },
  MEDIUM: { random: [50, 80], par: [24, 32] },
  HARD: { random: [30, 55], par: [32, 40] },
  EXPERT: { random: [20, 42], par: [37, 45] },
  MASTER: { random: [12, 30], par: [40, 48] },
  INSANE: { random: [5, 18], par: [45, 54] },
  NIGHTMARE: { random: [0, 6], par: [52, 64] },
};

const within = (value, [low, high]) => value >= low && value <= high;

const judge = (levels) => {
  const medians = LEVELS.map((level) => levels[level].parMedian);
  const randoms = LEVELS.map((level) => levels[level].randomSolvedRate);
  const inRange = LEVELS.every((level) =>
    within(levels[level].randomSolvedRate, PLAY_M4_TARGETS[level].random)
    && within(levels[level].parMedian, PLAY_M4_TARGETS[level].par));
  const randomDecreasing = randoms.every((rate, i) => i === 0 || rate < randoms[i - 1]);
  return {
    'PLAY-M1': { rule: '題庫可解率 = 100%', pass: LEVELS.every((level) => levels[level].solvableRate === 100) },
    'PLAY-M2': { rule: '參考步數中位數隨難度嚴格遞增', value: medians, pass: medians.every((m, i) => i === 0 || m > medians[i - 1]) },
    'PLAY-M3': {
      rule: '隨機 bot 解完率：入門 ≥ 50%，噩夢 ≤ 5%',
      value: { BEGINNER: levels.BEGINNER.randomSolvedRate, NIGHTMARE: levels.NIGHTMARE.randomSolvedRate },
      pass: levels.BEGINNER.randomSolvedRate >= 50 && levels.NIGHTMARE.randomSolvedRate <= 5,
    },
    'PLAY-M4': {
      rule: '隨機 bot 解完率隨難度嚴格遞減；每級隨機解完率與參考步數中位數落在目標區間',
      value: Object.fromEntries(LEVELS.map((level) => [level, { random: levels[level].randomSolvedRate, par: levels[level].parMedian }])),
      pass: randomDecreasing && inRange,
    },
    'PLAY-M5': {
      rule: '隨機 bot 死局率：噩夢 > 入門',
      value: { BEGINNER: levels.BEGINNER.randomDeadEndRate, NIGHTMARE: levels.NIGHTMARE.randomDeadEndRate },
      pass: levels.NIGHTMARE.randomDeadEndRate > levels.BEGINNER.randomDeadEndRate,
    },
  };
};

const levels = {};
for (const difficulty of LEVELS) {
  levels[difficulty] = measureLevel(difficulty);
  process.stdout.write(`${difficulty} ${JSON.stringify(levels[difficulty])}\n`);
}
const checks = judge(levels);
const report = { config: { maxMoves: MAX_MOVES, runsPerPuzzle: RUNS_PER_PUZZLE, withinBudget: `${PAR_BUDGET} × par` }, levels, checks };
writeFileSync(OUT, `${JSON.stringify(report, null, 2)}\n`);
for (const [id, check] of Object.entries(checks)) {
  process.stdout.write(`${check.pass ? 'PASS' : 'FAIL'} ${id} ${check.rule} ${JSON.stringify(check.value ?? '')}\n`);
}
if (!Object.values(checks).every((check) => check.pass)) process.exitCode = 1;
