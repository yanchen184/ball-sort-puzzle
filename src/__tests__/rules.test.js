import { canMove, generatePuzzle, getHint, isSolved } from '../utils/gameUtils';
import { G, R, isSolvable, seededRandom } from '../testSupport/puzzles';

const LEVELS = [
  ['BEGINNER', 7, 3, 4],
  ['EASY', 9, 4, 5],
  ['MEDIUM', 9, 6, 3],
  ['HARD', 11, 8, 3],
  ['EXPERT', 13, 10, 3],
  ['MASTER', 15, 12, 3],
  ['INSANE', 16, 14, 2],
  ['NIGHTMARE', 17, 16, 1],
];

beforeEach(() => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.spyOn(Math, 'random').mockImplementation(seededRandom(20261205));
});

afterEach(() => jest.restoreAllMocks());

test('RULE-1 只能放到同色球上或空管', () => {
  const tubes = [[R, G], [R], [G], []];
  expect(canMove(tubes, 0, 1)).toBe(true);
  expect(canMove(tubes, 0, 2)).toBe(false);
  expect(canMove(tubes, 0, 3)).toBe(true);
});

test('RULE-2 空管不能當來源，滿管不能當目標', () => {
  const tubes = [[], [R], [R, R, R, R]];
  expect(canMove(tubes, 0, 1)).toBe(false);
  expect(canMove(tubes, 1, 2)).toBe(false);
});

test('RULE-3 每管都是空的或裝滿四顆同色球才算完成', () => {
  expect(isSolved([[R, R, R, R], []])).toBe(true);
  expect(isSolved([[R, R], [R, R]])).toBe(false);
  expect(isSolved([[R, R, R, G], [G, G, G, R]])).toBe(false);
});

test.each(LEVELS)('RULE-4 %s 抽樣 50 題都有解，每色四顆球', (_, tubeCount, colors, empty) => {
  for (let i = 0; i < 50; i += 1) {
    const tubes = generatePuzzle(tubeCount, colors, empty, 4);
    const balls = tubes.flat();
    expect(tubes).toHaveLength(tubeCount);
    new Set(balls).forEach((color) => expect(balls.filter((ball) => ball === color)).toHaveLength(4));
    expect(isSolvable(tubes)).toBe(true);
  }
});

test.each(LEVELS.slice(-2))('RULE-G1 缺口：%s 只有 12 色，管子沒有裝滿', (_, tubeCount, colors, empty) => {
  const tubes = generatePuzzle(tubeCount, colors, empty, 4);
  expect(new Set(tubes.flat()).size).toBe(12);
  expect(tubes.some((tube) => tube.length > 0 && tube.length < 4)).toBe(true);
});

test('RULE-G2 缺口：打散同色管時可能與空管交換出不存在的球', () => {
  const noShuffle = Array(47).fill(0.9999);
  const firstColorInLastTube = Array(4).fill(0.9999);
  const queue = [...noShuffle, ...firstColorInLastTube];
  Math.random.mockImplementation(() => (queue.length > 0 ? queue.shift() : 0));
  expect(generatePuzzle(16, 14, 2, 4).flat()).toContain(undefined);
});

test('RULE-G3 缺口：提示會拆掉已完成的管', () => {
  expect(getHint([[R, R, R, R], [], [G, G, G], [G]])).toEqual({ fromIndex: 0, toIndex: 1 });
});
