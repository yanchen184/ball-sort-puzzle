/**
 * A* search over Vialtide states.
 * weight 1 → optimal (the heuristic `estimate` never overestimates; the goal is tested when a
 * node is popped and cheaper paths reopen a state), used by the level builder for par.
 * weight > 1 → fast, not optimal, used for in-game hints.
 */
import { applyMove, estimate, isSolved, legalMoves, stateKey } from './engine.js';

class MinHeap {
  constructor() { this.items = []; }

  get size() { return this.items.length; }

  push(item) {
    const a = this.items;
    a.push(item);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p].f < item.f || (a[p].f === item.f && a[p].g >= item.g)) break;
      a[i] = a[p];
      i = p;
    }
    a[i] = item;
  }

  pop() {
    const a = this.items;
    const topItem = a[0];
    const last = a.pop();
    if (a.length) {
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        if (l >= a.length) break;
        const r = l + 1;
        const better = (x, y) => x.f < y.f || (x.f === y.f && x.g > y.g);
        const c = r < a.length && better(a[r], a[l]) ? r : l;
        if (!better(a[c], last)) break;
        a[i] = a[c];
        i = c;
      }
      a[i] = last;
    }
    return topItem;
  }
}

const pathOf = (node) => {
  const moves = [];
  for (let n = node; n.move; n = n.parent) moves.push(n.move);
  return moves.reverse();
};

/**
 * @param {import('./engine.js').Level} level
 * @param {import('./engine.js').State} start
 * @param {{ weight?: number, maxNodes?: number }} [options]
 * @returns {{ status: 'solved', moves: import('./engine.js').Move[], expanded: number }
 *   | { status: 'unsolvable' | 'unknown', expanded: number }}
 */
export const solve = (level, start, { weight = 1, maxNodes = 2_000_000 } = {}) => {
  const heap = new MinHeap();
  const best = new Map([[stateKey(level, start), 0]]);
  heap.push({ state: start, g: 0, f: weight * estimate(start.tubes), parent: null, move: null });
  let expanded = 0;
  while (heap.size) {
    const node = heap.pop();
    const key = stateKey(level, node.state);
    if (best.get(key) < node.g) continue;
    if (isSolved(node.state)) return { status: 'solved', moves: pathOf(node), expanded };
    expanded += 1;
    if (expanded > maxNodes) return { status: 'unknown', expanded };
    for (const move of legalMoves(node.state)) {
      const state = applyMove(level, node.state, move);
      const k = stateKey(level, state);
      const g = node.g + 1;
      const prev = best.get(k);
      if (prev !== undefined && prev <= g) continue;
      best.set(k, g);
      heap.push({ state, g, f: g + weight * estimate(state.tubes), parent: node, move });
    }
  }
  return { status: 'unsolvable', expanded };
};

const HINT = { weight: 3, maxNodes: 40_000 };

/**
 * Next move toward a solution from the current state.
 * @returns {{ status: 'move', move: import('./engine.js').Move } | { status: 'stuck' } | { status: 'solved' }}
 */
export const getHint = (level, state) => {
  if (isSolved(state)) return { status: 'solved' };
  const r = solve(level, state, HINT);
  if (r.status === 'solved') return { status: 'move', move: r.moves[0] };
  if (r.status === 'unsolvable') return { status: 'stuck' };
  const ranked = legalMoves(state)
    .map((move) => ({ move, score: estimate(applyMove(level, state, move).tubes) }))
    .sort((a, b) => a.score - b.score);
  return ranked.length ? { status: 'move', move: ranked[0].move } : { status: 'stuck' };
};
