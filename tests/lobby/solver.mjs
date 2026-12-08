/**
 * 測試用：回傳倒球的解法 [{ from, to }]，用遊戲本身的求解器（src/utils/solver.js）。
 */
import { solve as solvePuzzle } from '../../src/utils/solver.js';

export function solve(start, maxNodes = 200_000) {
  const result = solvePuzzle(start, { maxNodes, weight: 2 });
  if (result.status !== 'solved') throw new Error(`找不到解法（${result.status}）`);
  return result.moves;
}
