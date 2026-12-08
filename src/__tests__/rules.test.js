import { COLORS, canMove, createRng, generatePuzzle, isSolved } from '../utils/gameUtils';
import { DIFFICULTY_LEVELS } from '../utils/difficulty';
import { PUZZLE_BANK } from '../utils/puzzleBank';
import { parOf, pickPuzzle, puzzleFromSeed } from '../utils/puzzles';
import { applyMove, solve } from '../utils/solver';
import { G, R } from '../testSupport/puzzles';

const B = '#2196F3';
const LEVELS = Object.entries(DIFFICULTY_LEVELS);
const SAMPLES = 15;

const sampleSeeds = (difficulty) => {
  const bank = PUZZLE_BANK[difficulty];
  const step = Math.max(1, Math.floor(bank.length / SAMPLES));
  return bank.filter((_, index) => index % step === 0).slice(0, SAMPLES);
};

describe('LOG-4 canMove 規則矩陣', () => {
  test.each([
    ['來源空管', [[], [R]], 0, 1, false],
    ['目標已滿', [[R], [R, R, R, R]], 0, 1, false],
    ['目標頂端同色', [[R, G], [R]], 0, 1, true],
    ['目標頂端異色', [[R], [G, G]], 0, 1, false],
    ['目標空管', [[R, G], []], 0, 1, true],
    ['目標有三顆同色、還能放一顆', [[R], [R, R, R]], 0, 1, true],
  ])('%s', (_, tubes, from, to, expected) => {
    expect(canMove(tubes, from, to)).toBe(expected);
  });
});

describe('LOG-4 isSolved 規則矩陣', () => {
  test.each([
    ['全部同色裝滿加空管', [[R, R, R, R], [G, G, G, G], []], true],
    ['全部空管', [[], []], true],
    ['同色但未滿', [[R, R], [R, R]], false],
    ['裝滿但混色', [[R, R, R, G], [G, G, G, R]], false],
  ])('%s', (_, tubes, expected) => {
    expect(isSolved(tubes)).toBe(expected);
  });
});

describe('LOG-1 題庫盤面不變量', () => {
  test.each(LEVELS)('%s', (difficulty, level) => {
    expect(PUZZLE_BANK[difficulty].length).toBeGreaterThanOrEqual(100);
    sampleSeeds(difficulty).forEach(([seed]) => {
      const tubes = puzzleFromSeed(difficulty, seed);
      const balls = tubes.flat();
      expect(tubes).toHaveLength(level.tubes);
      expect(tubes.filter((tube) => tube.length === 0)).toHaveLength(level.emptyTubes);
      expect(balls).not.toContain(undefined);
      expect(new Set(balls).size).toBe(level.colors);
      new Set(balls).forEach((color) => expect(balls.filter((ball) => ball === color)).toHaveLength(4));
      tubes.forEach((tube) => expect(tube.length === 4 && tube.every((ball) => ball === tube[0])).toBe(false));
    });
  });
});

test('LOG-2 同一個種子產生同一盤；不同種子大多不同', () => {
  expect(generatePuzzle(9, 6, 3, 4, createRng(42))).toEqual(generatePuzzle(9, 6, 3, 4, createRng(42)));
  expect(puzzleFromSeed('HARD', 7)).toEqual(puzzleFromSeed('HARD', 7));
  expect(puzzleFromSeed('HARD', 7)).not.toEqual(puzzleFromSeed('HARD', 8));
});

describe('LOG-3 題庫抽樣：求解步數等於參考步數，逐步重放都合法且終局完成', () => {
  test.each(LEVELS)('%s', (difficulty) => {
    sampleSeeds(difficulty).slice(0, 5).forEach(([seed, par]) => {
      const result = solve(puzzleFromSeed(difficulty, seed));
      expect(result.status).toBe('solved');
      expect(result.moves).toHaveLength(par);
      const end = result.moves.reduce((tubes, move) => {
        expect(canMove(tubes, move.from, move.to)).toBe(true);
        return applyMove(tubes, move);
      }, puzzleFromSeed(difficulty, seed));
      expect(isSolved(end)).toBe(true);
    });
  });
});

test('LOG-8 pickPuzzle 只會抽題庫裡的題，parOf 對得上', () => {
  const rng = createRng(1);
  for (let i = 0; i < 20; i += 1) {
    const { seed, par, tubes } = pickPuzzle('MEDIUM', rng);
    expect(parOf('MEDIUM', seed)).toBe(par);
    expect(tubes).toEqual(puzzleFromSeed('MEDIUM', seed));
  }
  expect(parOf('MEDIUM', -1)).toBeNull();
  expect(() => puzzleFromSeed('GOD', 1)).toThrow(RangeError);
});

test('高難度用到 12 色以上，管子都裝滿（原 G1 缺口已修）', () => {
  const tubes = puzzleFromSeed('NIGHTMARE', PUZZLE_BANK.NIGHTMARE[0][0]);
  expect(new Set(tubes.flat()).size).toBe(16);
  expect(tubes.every((tube) => tube.length === 0 || tube.length === 4)).toBe(true);
});

test('顏色超過色表或試管不夠時拋 RangeError，不會產生 undefined 球（原 G2 缺口已修）', () => {
  expect(() => generatePuzzle(20, COLORS.length + 1, 2, 4)).toThrow(RangeError);
  expect(() => generatePuzzle(5, 4, 2, 4)).toThrow(RangeError);
  const rng = createRng(3);
  for (let i = 0; i < 200; i += 1) expect(generatePuzzle(16, 14, 2, 4, rng).flat()).not.toContain(undefined);
});

test('B 色常數與色表一致', () => {
  expect(COLORS.slice(0, 3)).toEqual([R, G, B]);
});
