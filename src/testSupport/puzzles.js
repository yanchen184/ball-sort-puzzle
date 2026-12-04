import { canMove, isSolved } from '../utils/gameUtils';

export const R = '#FF5252';
export const G = '#4CAF50';

export const seededRandom = (seed) => {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
};

const isUniform = (tube) => tube.every((ball) => ball === tube[0]);

const legalMoves = (tubes) =>
  tubes.flatMap((tube, from) => {
    if (tube.length === 4 && isUniform(tube)) return [];
    return tubes
      .map((target, to) => ({ from, to, score: target.length && isUniform(target) ? target.length : 0 }))
      .filter(({ to }) => from !== to && canMove(tubes, from, to));
  });

const move = (tubes, from, to) =>
  tubes.map((tube, index) => {
    if (index === from) return tube.slice(1);
    if (index === to) return [tubes[from][0], ...tube];
    return tube;
  });

// 回傳 true 代表有解，false 代表無解；超過 limit 個盤面時拋錯。
export const isSolvable = (start, limit = 50000) => {
  const seen = new Set();
  const stack = [start];
  while (stack.length > 0) {
    const tubes = stack.pop();
    if (isSolved(tubes)) return true;
    const key = tubes.map((tube) => tube.join()).sort().join('|');
    if (seen.has(key)) continue;
    seen.add(key);
    if (seen.size > limit) throw new Error('搜尋超過上限');
    legalMoves(tubes)
      .sort((a, b) => a.score - b.score)
      .forEach(({ from, to }) => stack.push(move(tubes, from, to)));
  }
  return false;
};
