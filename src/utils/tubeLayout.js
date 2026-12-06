const MIN_ROWS = 2;

/**
 * 依可用寬度計算一行最多放幾支管，每支管至少保留 minTubeWidth 的點擊寬度
 * @returns {number} 至少為 1
 */
export const fitTubesPerRow = ({ rowWidth, gap, tubeMargin, minTubeWidth }) =>
  Math.max(1, Math.floor((rowWidth + gap) / (minTubeWidth + tubeMargin + gap)));

/**
 * 把管子索引依序分成多行；至少兩行，一行放不下時增加行數，各行支數相差不超過一，多的放前面
 * @returns {number[][]} 每行的管子索引
 */
export const splitIntoRows = (tubeCount, maxPerRow = Infinity) => {
  if (tubeCount <= 0) return [];
  const rowCount = Math.min(tubeCount, Math.max(MIN_ROWS, Math.ceil(tubeCount / maxPerRow)));
  const base = Math.floor(tubeCount / rowCount);
  const extra = tubeCount % rowCount;
  const starts = Array.from({ length: rowCount + 1 }, (_, row) => row * base + Math.min(row, extra));
  return starts.slice(0, -1).map((start, row) =>
    Array.from({ length: starts[row + 1] - start }, (_, i) => start + i));
};
