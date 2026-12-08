import { canMove, createRng, generatePuzzle, isSolved } from '../utils/gameUtils';
import { PUZZLE_BANK } from '../utils/puzzleBank';
import { puzzleFromSeed } from '../utils/puzzles';
import { applyMove, getHint, isDeadEnd, solve } from '../utils/solver';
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
