/**
 * 測試用：以廣度優先搜尋找出倒球的解法，回傳 [{ from, to }]。試管頂端是索引 0，每管最多 4 顆。
 * 只用在入門難度的小盤面。
 */
const CAPACITY = 4;

const key = (tubes) => tubes.map((tube) => tube.join(',')).join('|');

const solved = (tubes) => tubes.every((tube) => tube.length === 0 || (tube.length === CAPACITY && tube.every((ball) => ball === tube[0])));

const legal = (tubes, from, to) =>
  from !== to && tubes[from].length > 0 && tubes[to].length < CAPACITY && (tubes[to].length === 0 || tubes[to][0] === tubes[from][0]);

const pour = (tubes, from, to) => tubes.map((tube, index) => {
  if (index === from) return tube.slice(1);
  if (index === to) return [tubes[from][0], ...tube];
  return tube;
});

export function solve(start, maxStates = 200_000) {
  const queue = [{ tubes: start, path: [] }];
  const seen = new Set([key(start)]);
  for (let head = 0; head < queue.length && seen.size <= maxStates; head += 1) {
    const { tubes, path } = queue[head];
    if (solved(tubes)) return path;
    for (let from = 0; from < tubes.length; from += 1) {
      for (let to = 0; to < tubes.length; to += 1) {
        if (!legal(tubes, from, to)) continue;
        const next = pour(tubes, from, to);
        const id = key(next);
        if (seen.has(id)) continue;
        seen.add(id);
        queue.push({ tubes: next, path: [...path, { from, to }] });
      }
    }
  }
  throw new Error('找不到解法');
}
