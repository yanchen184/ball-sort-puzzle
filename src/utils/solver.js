/**
 * 倒球求解器：最佳優先搜尋，盤面以排序後的試管字串去重。
 * 回傳 { status: 'solved', moves } / { status: 'unsolvable' } / { status: 'unknown' }（超過節點預算）。
 * 剪枝只略過與其他走法結果等價的走法，所以搜尋窮盡時「無解」成立。
 */
import { canMove, isSolved } from './gameUtils.js';

const CAPACITY = 4;

const isUniform = (tube) => tube.every((ball) => ball === tube[0]);

const keyOf = (tubes) => tubes.map((tube) => tube.join(',')).sort().join('|');

const bottomRun = (tube) => {
  let run = 0;
  const base = tube[tube.length - 1];
  for (let i = tube.length - 1; i >= 0 && tube[i] === base; i -= 1) run += 1;
  return run;
};

/** 估計還要搬幾顆球：壓在底部同色段上方的球，加上同色底段分散在多管時較短那幾段。 */
export const estimate = (tubes) => {
  let misplaced = 0;
  const runsByColor = new Map();
  tubes.forEach((tube) => {
    if (tube.length === 0) return;
    const run = bottomRun(tube);
    misplaced += tube.length - run;
    const base = tube[tube.length - 1];
    runsByColor.set(base, [...(runsByColor.get(base) || []), run]);
  });
  runsByColor.forEach((runs) => {
    const total = runs.reduce((sum, run) => sum + run, 0);
    misplaced += total - Math.max(...runs);
  });
  return misplaced;
};

/** 實際有意義的合法走法；完成的管不動、同色管不倒進空管、多個空管只取第一個。 */
export const candidateMoves = (tubes) => {
  const firstEmpty = tubes.findIndex((tube) => tube.length === 0);
  const moves = [];
  tubes.forEach((source, from) => {
    if (source.length === 0) return;
    if (source.length === CAPACITY && isUniform(source)) return;
    tubes.forEach((target, to) => {
      if (from === to || !canMove(tubes, from, to)) return;
      if (target.length === 0 && (to !== firstEmpty || isUniform(source))) return;
      moves.push({ from, to });
    });
  });
  return moves;
};

export const applyMove = (tubes, { from, to }) =>
  tubes.map((tube, index) => {
    if (index === from) return tube.slice(1);
    if (index === to) return [tubes[from][0], ...tube];
    return tube;
  });

class MinHeap {
  constructor() {
    this.items = [];
  }

  get size() {
    return this.items.length;
  }

  push(item) {
    const { items } = this;
    items.push(item);
    let i = items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (items[parent].f <= item.f) break;
      items[i] = items[parent];
      i = parent;
    }
    items[i] = item;
  }

  pop() {
    const { items } = this;
    const top = items[0];
    const last = items.pop();
    if (items.length > 0) {
      let i = 0;
      for (;;) {
        const left = 2 * i + 1;
        if (left >= items.length) break;
        const right = left + 1;
        const child = right < items.length && items[right].f < items[left].f ? right : left;
        if (items[child].f >= last.f) break;
        items[i] = items[child];
        i = child;
      }
      items[i] = last;
    }
    return top;
  }
}

const pathOf = (node) => {
  const moves = [];
  for (let current = node; current.move; current = current.parent) moves.push(current.move);
  return moves.reverse();
};

/**
 * @param {string[][]} start 試管陣列，索引 0 是最上面的球
 * @param {{ maxNodes?: number, weight?: number }} [options] weight 越大越快但解越長
 */
export const solve = (start, { maxNodes = 200000, weight = 2 } = {}) => {
  if (isSolved(start)) return { status: 'solved', moves: [], explored: 0 };
  const heap = new MinHeap();
  const seen = new Set([keyOf(start)]);
  let order = 0;
  heap.push({ tubes: start, g: 0, f: weight * estimate(start), parent: null, move: null, order });
  while (heap.size > 0) {
    const node = heap.pop();
    for (const move of candidateMoves(node.tubes)) {
      const tubes = applyMove(node.tubes, move);
      const key = keyOf(tubes);
      if (seen.has(key)) continue;
      seen.add(key);
      const child = { tubes, g: node.g + 1, parent: node, move };
      if (isSolved(tubes)) return { status: 'solved', moves: pathOf(child), explored: seen.size };
      if (seen.size > maxNodes) return { status: 'unknown', explored: seen.size };
      order += 1;
      heap.push({ ...child, f: child.g + weight * estimate(tubes) + order * 1e-9 });
    }
  }
  return { status: 'unsolvable', explored: seen.size };
};

const HINT_BUDGET = { maxNodes: 50000, weight: 2 };

/** 沒完成、也沒有任何一步能倒。 */
export const isDeadEnd = (tubes) =>
  !isSolved(tubes) && !tubes.some((_, from) => tubes.some((__, to) => from !== to && canMove(tubes, from, to)));

/**
 * 提示下一步。完成的管不會被拆（candidateMoves 不從完成的管倒出）。
 * @returns {{ status: 'move', move: {from:number,to:number}, remaining: number }
 *   | { status: 'stuck' } | { status: 'solved' }
 *   | { status: 'guess', move: {from:number,to:number} }}
 *   guess：預算內求不出完整解，給一步讓估計值最小的走法。
 */
export const getHint = (tubes) => {
  if (isSolved(tubes)) return { status: 'solved' };
  const result = solve(tubes, HINT_BUDGET);
  if (result.status === 'solved') return { status: 'move', move: result.moves[0], remaining: result.moves.length };
  if (result.status === 'unsolvable') return { status: 'stuck' };
  const ranked = candidateMoves(tubes)
    .map((move) => ({ move, score: estimate(applyMove(tubes, move)) }))
    .sort((a, b) => a.score - b.score);
  return ranked.length > 0 ? { status: 'guess', move: ranked[0].move } : { status: 'stuck' };
};
