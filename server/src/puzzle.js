/**
 * 大廳帳號模式的盤面規則：開局、倒球、復原與戰績。出題用本機遊戲同一份題庫（puzzles.js），合法性沿用 gameUtils。
 * 每個函式都回傳新物件，不改動傳入的盤面。
 */
import { canMove, isSolved } from '../../src/utils/gameUtils.js';
import { DIFFICULTY_LEVELS } from '../../src/utils/difficulty.js';
import { parOf, pickPuzzle, puzzleFromSeed } from '../../src/utils/puzzles.js';

export class PuzzleError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'PuzzleError';
    this.status = status;
  }
}

export const EMPTY_STATS = Object.freeze({ played: 0, solved: 0, best: {} });

const cloneTubes = (tubes) => tubes.map((tube) => [...tube]);

/** 從題庫抽一題；帶 seed 時重玩題庫裡的那一題。 */
const fromBank = (difficulty, seed) => {
  if (seed === undefined) return pickPuzzle(difficulty);
  const par = Number.isInteger(seed) ? parOf(difficulty, seed) : null;
  if (par === null) throw new PuzzleError(400, '題庫沒有這一題');
  return { seed, par, tubes: puzzleFromSeed(difficulty, seed) };
};

export function newPuzzle({ id, difficulty, now, seed, pick = fromBank }) {
  const level = typeof difficulty === 'string' && Object.hasOwn(DIFFICULTY_LEVELS, difficulty) ? DIFFICULTY_LEVELS[difficulty] : null;
  if (!level) throw new PuzzleError(400, '沒有這個難度');
  const chosen = pick(difficulty, seed);
  return {
    id,
    difficulty,
    seed: chosen.seed,
    par: chosen.par,
    tubes: chosen.tubes,
    moves: [],
    moveCount: 0,
    status: 'playing',
    startedAt: now,
    solvedAt: null,
    result: null,
  };
}

function requirePlaying(puzzle) {
  if (puzzle.status !== 'playing') throw new PuzzleError(409, '這局已經完成');
}

function requireTubeIndex(puzzle, value) {
  if (!Number.isInteger(value) || value < 0 || value >= puzzle.tubes.length) throw new PuzzleError(400, '試管編號不正確');
}

/** 把 from 頂端的球倒到 to；完成時記下步數與秒數。 */
export function pourBall(puzzle, { from, to }, now) {
  requirePlaying(puzzle);
  requireTubeIndex(puzzle, from);
  requireTubeIndex(puzzle, to);
  if (from === to || !canMove(puzzle.tubes, from, to)) throw new PuzzleError(400, '這一步不能倒');

  const tubes = cloneTubes(puzzle.tubes);
  const [ball] = tubes[from].splice(0, 1);
  tubes[to].unshift(ball);
  const moveCount = puzzle.moveCount + 1;
  const next = { ...puzzle, tubes, moves: [...puzzle.moves, { from, to }], moveCount };
  if (!isSolved(tubes)) return next;
  const seconds = Math.max(0, Math.floor((now - puzzle.startedAt) / 1000));
  return { ...next, status: 'solved', solvedAt: now, result: { moves: moveCount, seconds } };
}

/** 復原最後一步，步數減一。 */
export function undoMove(puzzle) {
  requirePlaying(puzzle);
  const last = puzzle.moves.at(-1);
  if (!last) throw new PuzzleError(409, '沒有可以復原的步驟');
  const tubes = cloneTubes(puzzle.tubes);
  const [ball] = tubes[last.to].splice(0, 1);
  tubes[last.from].unshift(ball);
  return { ...puzzle, tubes, moves: puzzle.moves.slice(0, -1), moveCount: puzzle.moveCount - 1 };
}

/** 與本機遊戲相同：沒有紀錄、步數更少、或步數相同但更快，才算新紀錄。 */
export function isBetter(previous, result) {
  if (!previous) return true;
  if (result.moves !== previous.moves) return result.moves < previous.moves;
  return result.seconds < previous.time;
}

export function recordSolve(stats, difficulty, result) {
  const previous = stats.best[difficulty];
  const best = isBetter(previous, result) ? { ...stats.best, [difficulty]: { moves: result.moves, time: result.seconds } } : stats.best;
  return { played: stats.played + 1, solved: stats.solved + 1, best };
}

export const recordAbandon = (stats) => ({ ...stats, played: stats.played + 1 });
