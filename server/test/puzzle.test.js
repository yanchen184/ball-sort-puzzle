import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { EMPTY_STATS, PuzzleError, isBetter, newPuzzle, pourBall, recordAbandon, recordSolve, undoMove } from '../src/puzzle.js';
import { DIFFICULTY_LEVELS } from '../../src/utils/difficulty.js';

const R = 'red';
const B = 'blue';
// 五步可解：0→2、1→0、1→2、1→2、1→2
const fixed = () => [[B, R, R, R], [R, B, B, B], [], []];
const start = (tubes = fixed()) => newPuzzle({ id: 'p1', difficulty: 'BEGINNER', now: 1_000, generate: () => tubes });

const throwsStatus = (fn, status, message) =>
  assert.throws(fn, (error) => error instanceof PuzzleError && error.status === status && error.message === message);

describe('newPuzzle', () => {
  it('依難度產生盤面', () => {
    for (const [difficulty, level] of Object.entries(DIFFICULTY_LEVELS)) {
      const puzzle = newPuzzle({ id: difficulty, difficulty, now: 0 });
      assert.equal(puzzle.status, 'playing');
      assert.equal(puzzle.moveCount, 0);
      assert.ok(puzzle.tubes.length >= level.tubes, `${difficulty} 試管數`);
    }
  });

  it('沒有的難度回 400', () => {
    throwsStatus(() => newPuzzle({ id: 'x', difficulty: 'toString', now: 0 }), 400, '沒有這個難度');
    throwsStatus(() => newPuzzle({ id: 'x', difficulty: undefined, now: 0 }), 400, '沒有這個難度');
  });
});

describe('pourBall', () => {
  it('合法的一步：頂端的球移到目標頂端，不改動原盤面', () => {
    const puzzle = start();
    const next = pourBall(puzzle, { from: 0, to: 2 }, 2_000);
    assert.deepEqual(next.tubes, [[R, R, R], [R, B, B, B], [B], []]);
    assert.deepEqual(puzzle.tubes, fixed());
    assert.equal(next.moveCount, 1);
  });

  it('不合法的一步回 400', () => {
    const puzzle = start();
    throwsStatus(() => pourBall(puzzle, { from: 2, to: 3 }, 0), 400, '這一步不能倒');
    throwsStatus(() => pourBall(puzzle, { from: 0, to: 1 }, 0), 400, '這一步不能倒');
    throwsStatus(() => pourBall(puzzle, { from: 0, to: 0 }, 0), 400, '這一步不能倒');
    throwsStatus(() => pourBall(puzzle, { from: 0, to: 9 }, 0), 400, '試管編號不正確');
    throwsStatus(() => pourBall(puzzle, { from: '0', to: 2 }, 0), 400, '試管編號不正確');
  });

  it('完成時記下步數與秒數，之後再倒回 409', () => {
    let puzzle = start();
    for (const move of [{ from: 0, to: 2 }, { from: 1, to: 0 }, { from: 1, to: 2 }, { from: 1, to: 2 }, { from: 1, to: 2 }]) {
      puzzle = pourBall(puzzle, move, 31_500);
    }
    assert.equal(puzzle.status, 'solved');
    assert.deepEqual(puzzle.result, { moves: 5, seconds: 30 });
    throwsStatus(() => pourBall(puzzle, { from: 0, to: 1 }, 0), 409, '這局已經完成');
  });
});

describe('undoMove', () => {
  it('復原最後一步，步數減一', () => {
    const puzzle = start();
    const undone = undoMove(pourBall(puzzle, { from: 0, to: 2 }, 0));
    assert.deepEqual(undone.tubes, fixed());
    assert.equal(undone.moveCount, 0);
  });

  it('沒有步驟時回 409', () => {
    throwsStatus(() => undoMove(start()), 409, '沒有可以復原的步驟');
  });
});

describe('戰績', () => {
  it('新紀錄規則與本機相同', () => {
    assert.equal(isBetter(undefined, { moves: 9, seconds: 9 }), true);
    assert.equal(isBetter({ moves: 9, time: 5 }, { moves: 8, seconds: 99 }), true);
    assert.equal(isBetter({ moves: 9, time: 5 }, { moves: 9, seconds: 4 }), true);
    assert.equal(isBetter({ moves: 9, time: 5 }, { moves: 9, seconds: 5 }), false);
    assert.equal(isBetter({ moves: 9, time: 5 }, { moves: 10, seconds: 1 }), false);
  });

  it('完成記一局一勝並更新最佳；放棄只記一局', () => {
    const first = recordSolve(EMPTY_STATS, 'EASY', { moves: 20, seconds: 60 });
    assert.deepEqual(first, { played: 1, solved: 1, best: { EASY: { moves: 20, time: 60 } } });
    const worse = recordSolve(first, 'EASY', { moves: 25, seconds: 10 });
    assert.deepEqual(worse.best, first.best);
    assert.deepEqual(recordAbandon(worse), { ...worse, played: 3 });
    assert.deepEqual(EMPTY_STATS, { played: 0, solved: 0, best: {} });
  });
});
