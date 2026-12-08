import { canMove, createRng, generatePuzzle, isSolved } from '../utils/gameUtils';
import { PUZZLE_BANK } from '../utils/puzzleBank';
import { puzzleFromSeed } from '../utils/puzzles';
import { applyMove, getHint, isDeadEnd, proveSolvable, searchExhaustive, solve } from '../utils/solver';
import { G, R } from '../testSupport/puzzles';

const B = '#2196F3';

const allLegalMoves = (tubes) =>
  tubes.flatMap((_, from) => tubes.map((__, to) => ({ from, to }))
    .filter(({ from: f, to }) => f !== to && canMove(tubes, f, to)));

/** 無剪枝窮舉：每個合法步都試，盤面不做排序去重。 */
const bruteForceSolvable = (start) => {
  const seen = new Set();
  const stack = [start];
  while (stack.length > 0) {
    const tubes = stack.pop();
    if (isSolved(tubes)) return true;
    const key = JSON.stringify(tubes);
    if (seen.has(key)) continue;
    seen.add(key);
    allLegalMoves(tubes).forEach((move) => stack.push(applyMove(tubes, move)));
  }
  return false;
};

const SMALL = [[4, 3, 1], [5, 3, 2], [5, 4, 1], [6, 4, 2]];

test('LOG-6 求解器的有解／無解判定與無剪枝窮舉一致（小盤 80 例）', () => {
  const rng = createRng(99);
  let solvable = 0;
  let unsolvable = 0;
  SMALL.forEach(([tubes, colors, empty]) => {
    for (let i = 0; i < 20; i += 1) {
      const board = generatePuzzle(tubes, colors, empty, 4, rng);
      const expected = bruteForceSolvable(board);
      const result = solve(board, { maxNodes: 1_000_000 });
      expect(result.status).toBe(expected ? 'solved' : 'unsolvable');
      if (expected) solvable += 1; else unsolvable += 1;
    }
  });
  expect(solvable).toBeGreaterThan(0);
  expect(unsolvable).toBeGreaterThan(0);
});

const replaysToSolved = (start, moves) => {
  let tubes = start;
  for (const move of moves) {
    if (!canMove(tubes, move.from, move.to)) return false;
    tubes = applyMove(tubes, move);
  }
  return isSolved(tubes);
};

test('PLAY-M4 窮舉判定與無剪枝窮舉一致，找到的解逐步重放可解完（小盤 80 例）', () => {
  const rng = createRng(7);
  SMALL.forEach(([tubes, colors, empty]) => {
    for (let i = 0; i < 20; i += 1) {
      const board = generatePuzzle(tubes, colors, empty, 4, rng);
      const result = searchExhaustive(board);
      expect(result.status).toBe(bruteForceSolvable(board) ? 'solved' : 'unsolvable');
      if (result.status === 'solved') expect(replaysToSolved(board, result.moves)).toBe(true);
    }
  });
});

test('PLAY-M4 proveSolvable：A* 解得出時 par 為解法步數；無解盤回報 unsolvable；超出預算回報 unknown', () => {
  const rng = createRng(11);
  let proved = 0;
  let unsolvable = 0;
  for (let i = 0; i < 40; i += 1) {
    const board = generatePuzzle(5, 4, 1, 4, rng);
    const result = proveSolvable(board);
    if (result.status === 'solved') {
      proved += 1;
      expect(result.par).toBe(result.moves.length);
      expect(replaysToSolved(board, result.moves)).toBe(true);
    } else {
      unsolvable += 1;
      expect(result.status).toBe('unsolvable');
      expect(bruteForceSolvable(board)).toBe(false);
    }
  }
  expect(proved).toBeGreaterThan(0);
  expect(unsolvable).toBeGreaterThan(0);
  const big = puzzleFromSeed('NIGHTMARE', PUZZLE_BANK.NIGHTMARE[0][0]);
  expect(proveSolvable(big, { reference: { maxNodes: 1 }, exhaustive: { maxNodes: 1 } }).status).toBe('unknown');
});

test('PLAY-M4 A* 超出預算時改用窮舉證明有解，par 為 null', () => {
  const board = puzzleFromSeed('BEGINNER', PUZZLE_BANK.BEGINNER[0][0]);
  const result = proveSolvable(board, { reference: { maxNodes: 1 } });
  expect(result.status).toBe('solved');
  expect(result.par).toBeNull();
  expect(replaysToSolved(board, result.moves)).toBe(true);
});

describe('LOG-7 提示', () => {
  test('照提示一路走一定解完，每一步都合法', () => {
    ['BEGINNER', 'MEDIUM', 'HARD'].forEach((difficulty) => {
      PUZZLE_BANK[difficulty].slice(0, 3).forEach(([seed, par]) => {
        let tubes = puzzleFromSeed(difficulty, seed);
        let steps = 0;
        while (!isSolved(tubes)) {
          const hint = getHint(tubes);
          expect(['move', 'guess']).toContain(hint.status);
          expect(canMove(tubes, hint.move.from, hint.move.to)).toBe(true);
          tubes = applyMove(tubes, hint.move);
          steps += 1;
          expect(steps).toBeLessThanOrEqual(par * 3);
        }
        expect(getHint(tubes)).toEqual({ status: 'solved' });
      });
    });
  });

  test('不拆已完成的管', () => {
    const hint = getHint([[R, R, R, R], [], [G, G, G], [G]]);
    expect(hint.status).toBe('move');
    expect(hint.move.from).not.toBe(0);
  });

  test('局面已無解時回報 stuck，不亂給一步', () => {
    const tubes = [[G, G, R, R], [B, B, G, B], [B, R, G, R], []];
    expect(isDeadEnd(tubes)).toBe(false);
    expect(getHint(tubes)).toEqual({ status: 'stuck' });
  });

  test('isDeadEnd：沒有任何合法步才算死局', () => {
    expect(isDeadEnd([[R, G, R, G], [G, R, G, R]])).toBe(true);
    expect(isDeadEnd([[R, R, R, R], []])).toBe(false);
    expect(isDeadEnd([[R, G], [G]])).toBe(true);
    expect(isDeadEnd([[R, G], [G], []])).toBe(false);
  });
});
