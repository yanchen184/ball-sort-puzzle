/**
 * 出題：盤面一律來自題庫的種子，本機與大廳服務端共用。
 * 題庫由 scripts/build-puzzle-bank.mjs 產生，每題都經求解器解出，par 是該解法的步數。
 */
import { BALLS_PER_TUBE, DIFFICULTY_LEVELS } from './difficulty.js';
import { createRng, generatePuzzle } from './gameUtils.js';
import { PUZZLE_BANK } from './puzzleBank.js';

/**
 * @param {string} difficulty
 * @param {number} seed
 * @returns {string[][]}
 */
export const puzzleFromSeed = (difficulty, seed) => {
  const level = DIFFICULTY_LEVELS[difficulty];
  if (!level) throw new RangeError(`沒有這個難度：${difficulty}`);
  return generatePuzzle(level.tubes, level.colors, level.emptyTubes, BALLS_PER_TUBE, createRng(seed));
};

/** 題庫中該種子的參考步數；不在題庫回傳 null。 */
export const parOf = (difficulty, seed) => {
  const entry = (PUZZLE_BANK[difficulty] || []).find(([bankSeed]) => bankSeed === seed);
  return entry ? entry[1] : null;
};

/**
 * 從題庫隨機抽一題。
 * @param {string} difficulty
 * @param {() => number} [rng]
 * @returns {{ seed: number, par: number, tubes: string[][] }}
 */
export const pickPuzzle = (difficulty, rng = Math.random) => {
  const bank = PUZZLE_BANK[difficulty];
  if (!bank || bank.length === 0) throw new RangeError(`沒有這個難度：${difficulty}`);
  const [seed, par] = bank[Math.floor(rng() * bank.length)];
  return { seed, par, tubes: puzzleFromSeed(difficulty, seed) };
};
