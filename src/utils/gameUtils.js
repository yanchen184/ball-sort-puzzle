/**
 * 試管倒球遊戲邏輯工具
 */

// 顏色列表；前 12 色與既有存檔相同，順序不可改
export const COLORS = [
  '#FF5252', // 紅色
  '#4CAF50', // 綠色
  '#2196F3', // 藍色
  '#FFC107', // 黃色
  '#9C27B0', // 紫色
  '#FF9800', // 橙色
  '#795548', // 棕色
  '#607D8B', // 藍灰色
  '#E91E63', // 粉紅色
  '#00BCD4', // 青色
  '#673AB7', // 深紫色
  '#3F51B5', // 靛藍色
  '#212121', // 黑色
  '#F5F5F5', // 白色
  '#CDDC39', // 萊姆色
  '#880E4F'  // 酒紅色
];

/**
 * 帶種子的亂數（mulberry32），同一個種子產生同一串數字
 * @param {number} seed
 * @returns {() => number} 回傳 [0, 1) 的函式
 */
export const createRng = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const shuffle = (array, rng) => {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

const isSortedTube = (tube, ballsPerTube) =>
  tube.length === ballsPerTube && tube.every((ball) => ball === tube[0]);

/**
 * 生成遊戲難題：每色 ballsPerTube 顆，洗牌後依序裝進前面的試管，後面 emptyTubes 支留空；
 * 開局有任何一支已經同色裝滿就重洗。
 * @param {number} tubeCount - 試管總數
 * @param {number} colorCount - 顏色種類數（最多 COLORS.length）
 * @param {number} emptyTubes - 空試管數量
 * @param {number} ballsPerTube - 每個試管的球數
 * @param {() => number} [rng] - 亂數來源，預設 Math.random
 * @returns {string[][]} - 試管陣列，索引 0 是最上面的球
 */
export const generatePuzzle = (tubeCount, colorCount, emptyTubes, ballsPerTube, rng = Math.random) => {
  if (colorCount > COLORS.length) throw new RangeError(`顏色最多 ${COLORS.length} 種`);
  const filledTubes = tubeCount - emptyTubes;
  if (filledTubes < colorCount) throw new RangeError('試管不夠裝下所有球');
  const balls = COLORS.slice(0, colorCount).flatMap((color) => Array(ballsPerTube).fill(color));
  for (;;) {
    const shuffled = shuffle(balls, rng);
    const tubes = Array.from({ length: tubeCount }, (_, index) =>
      shuffled.slice(index * ballsPerTube, (index + 1) * ballsPerTube));
    if (!tubes.some((tube) => isSortedTube(tube, ballsPerTube))) return tubes;
  }
};

/**
 * 檢查遊戲是否已解決
 * @param {Array} tubes - 當前試管狀態
 * @returns {boolean} - 是否已解決
 */
export const isSolved = (tubes) => {
  for (const tube of tubes) {
    // 空試管是合法的
    if (tube.length === 0) continue;
    
    // 檢查試管是否完全填滿（4個球）或是否為空
    if (tube.length !== 4 && tube.length !== 0) return false;
    
    // 檢查試管中的所有球是否為同一顏色
    const firstColor = tube[0];
    for (let i = 1; i < tube.length; i++) {
      if (tube[i] !== firstColor) return false;
    }
  }
  
  return true;
};

/**
 * 檢查是否可以從一個試管移動到另一個試管
 * @param {Array} tubes - 當前試管狀態
 * @param {number} fromIndex - 源試管索引
 * @param {number} toIndex - 目標試管索引
 * @returns {boolean} - 是否可以移動
 */
export const canMove = (tubes, fromIndex, toIndex) => {
  const sourceTube = tubes[fromIndex];
  const targetTube = tubes[toIndex];
  
  // 源試管必須有球
  if (sourceTube.length === 0) return false;
  
  // 目標試管必須有空間
  if (targetTube.length >= 4) return false;
  
  // 獲取源試管頂部的球 (現在是第一個元素，對應視覺上的最上面球)
  const topBall = sourceTube[0];
  
  // 如果目標試管為空，可以移動
  if (targetTube.length === 0) return true;
  
  // 目標試管頂部的球 (也是第一個元素)
  const targetTopBall = targetTube[0];
  
  // 顏色必須匹配
  return topBall === targetTopBall;
};

const SAVE_KEY = 'ballSortGame';
const HIGH_SCORES_KEY = 'ballSortHighScores';
const MAX_BALLS_PER_TUBE = 4;

const isNonNegativeInteger = (value) => Number.isInteger(value) && value >= 0;

const isValidTubes = (tubes) =>
  Array.isArray(tubes) &&
  tubes.length > 0 &&
  tubes.every((tube) =>
    Array.isArray(tube) &&
    tube.length <= MAX_BALLS_PER_TUBE &&
    tube.every((ball) => typeof ball === 'string')
  );

const isValidMove = (move, tubeCount) =>
  move !== null &&
  typeof move === 'object' &&
  isNonNegativeInteger(move.from) && move.from < tubeCount &&
  isNonNegativeInteger(move.to) && move.to < tubeCount;

const isValidGameState = (state) =>
  state !== null &&
  typeof state === 'object' &&
  isValidTubes(state.tubes) &&
  isNonNegativeInteger(state.moveCount) &&
  typeof state.difficulty === 'string' &&
  (state.moves === undefined ||
    (Array.isArray(state.moves) && state.moves.every((move) => isValidMove(move, state.tubes.length)))) &&
  (state.gameTime === undefined || isNonNegativeInteger(state.gameTime)) &&
  (state.seed === undefined || Number.isInteger(state.seed)) &&
  (state.par === undefined || state.par === null || isNonNegativeInteger(state.par));

const readJson = (key) => {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return undefined;
  }
};

const removeKey = (key) => {
  try {
    localStorage.removeItem(key);
  } catch {
    // 存儲不可用時沒有可清除的內容
  }
};

/**
 * 保存遊戲狀態到本地存儲
 * @param {Object} gameState - 遊戲狀態
 */
export const saveGame = (gameState) => {
  localStorage.setItem(SAVE_KEY, JSON.stringify(gameState));
};

/**
 * 清除本地存儲中的遊戲進度
 */
export const clearSavedGame = () => {
  removeKey(SAVE_KEY);
};

/**
 * 從本地存儲加載遊戲狀態；內容無法解析或格式不符時清除存檔並回傳 null
 * @returns {Object|null}
 */
export const loadGame = () => {
  const state = readJson(SAVE_KEY);
  if (state === null) return null;
  if (!isValidGameState(state)) {
    clearSavedGame();
    return null;
  }
  return state;
};

/**
 * 從本地存儲加載最佳成績；內容無法解析或格式不符時清除並回傳空物件
 * @returns {Object<string, {moves: number, time: number}>}
 */
export const loadHighScores = () => {
  const scores = readJson(HIGH_SCORES_KEY);
  if (scores === null) return {};
  const valid =
    scores !== null &&
    typeof scores === 'object' &&
    !Array.isArray(scores) &&
    Object.values(scores).every((score) =>
      score !== null &&
      typeof score === 'object' &&
      isNonNegativeInteger(score.moves) &&
      isNonNegativeInteger(score.time)
    );
  if (!valid) {
    removeKey(HIGH_SCORES_KEY);
    return {};
  }
  return scores;
};

/**
 * 保存最佳成績
 * @param {Object<string, {moves: number, time: number}>} scores
 */
export const saveHighScores = (scores) => {
  localStorage.setItem(HIGH_SCORES_KEY, JSON.stringify(scores));
};
