// 產生 src/utils/puzzleBank.js：每個難度從種子 1 起依序出題，經 proveSolvable 證明有解且有參考解的前 PER_LEVEL 題收錄為 [seed, par]；
// 無解、未判定或沒有參考解的種子略過，改用下一個種子。
// 執行：node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/build-puzzle-bank.mjs
// 加 --verify 則不寫檔，改為重新證明題庫每一題有解，並重放參考解、檢查步數與 par 相同。
import { writeFileSync } from 'node:fs';
import { BALLS_PER_TUBE, DIFFICULTY_LEVELS } from '../src/utils/difficulty.js';
import { createRng, generatePuzzle, canMove, isSolved } from '../src/utils/gameUtils.js';
import { applyMove, proveSolvable } from '../src/utils/solver.js';

const PER_LEVEL = 120;
const OUT = new URL('../src/utils/puzzleBank.js', import.meta.url);

const tubesOf = (difficulty, seed) => {
  const level = DIFFICULTY_LEVELS[difficulty];
  return generatePuzzle(level.tubes, level.colors, level.emptyTubes, BALLS_PER_TUBE, createRng(seed));
};

const replays = (tubes, moves) => {
  let current = tubes;
  for (const move of moves) {
    if (!canMove(current, move.from, move.to)) return false;
    current = applyMove(current, move);
  }
  return isSolved(current);
};

const build = () => {
  const bank = {};
  for (const difficulty of Object.keys(DIFFICULTY_LEVELS)) {
    const entries = [];
    const skipped = { unsolvable: 0, unknown: 0, noPar: 0 };
    for (let seed = 1; entries.length < PER_LEVEL; seed += 1) {
      const tubes = tubesOf(difficulty, seed);
      const result = proveSolvable(tubes);
      if (result.status !== 'solved') {
        skipped[result.status] += 1;
        continue;
      }
      if (!replays(tubes, result.moves)) throw new Error(`${difficulty} seed ${seed} 解法重放失敗`);
      if (result.par === null) {
        skipped.noPar += 1;
        continue;
      }
      entries.push([seed, result.par]);
    }
    bank[difficulty] = entries;
    console.log(difficulty, `收錄 ${entries.length}`, `略過 無解 ${skipped.unsolvable} 未判定 ${skipped.unknown} 無參考解 ${skipped.noPar}`);
  }
  const body = Object.entries(bank)
    .map(([difficulty, entries]) => `  ${difficulty}: [${entries.map(([s, p]) => `[${s},${p}]`).join(',')}],`)
    .join('\n');
  writeFileSync(OUT, `// 由 scripts/build-puzzle-bank.mjs 產生，請勿手改。每筆是 [種子, 參考步數]。\nexport const PUZZLE_BANK = {\n${body}\n};\n`);
};

const verify = async () => {
  const { PUZZLE_BANK } = await import(OUT);
  let failures = 0;
  for (const [difficulty, entries] of Object.entries(PUZZLE_BANK)) {
    for (const [seed, par] of entries) {
      const tubes = tubesOf(difficulty, seed);
      const result = proveSolvable(tubes);
      if (result.status !== 'solved' || result.par !== par || !replays(tubes, result.moves)) {
        failures += 1;
        console.error(`失敗 ${difficulty} seed ${seed}`);
      }
    }
    console.log(difficulty, `驗證 ${entries.length} 題`);
  }
  if (failures > 0) process.exit(1);
};

if (process.argv.includes('--verify')) await verify();
else build();
