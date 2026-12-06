import { useLayoutEffect, useState } from 'react';
import { fitTubesPerRow } from '../utils/tubeLayout';

const horizontalPadding = (style) => parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);

const measure = (frame) => {
  const panel = frame.querySelector('.ball-sort-game');
  const container = frame.querySelector('.tubes-container');
  const row = frame.querySelector('.tubes-row');
  const tube = frame.querySelector('.tube');
  if (!panel || !container || !row || !tube) return Infinity;
  const tubeStyle = getComputedStyle(tube);
  return fitTubesPerRow({
    rowWidth: frame.clientWidth - horizontalPadding(getComputedStyle(panel)) - horizontalPadding(getComputedStyle(container)),
    gap: parseFloat(getComputedStyle(row).columnGap) || 0,
    tubeMargin: parseFloat(tubeStyle.marginLeft) + parseFloat(tubeStyle.marginRight),
    minTubeWidth: parseFloat(tubeStyle.minWidth) || 0,
  });
};

/**
 * 依外框可用寬度，回傳一行最多能放幾支不窄於 .tube min-width 的管子；無法量測時回傳 Infinity。
 * 量外框而非面板，因為面板寬度會隨管子排法改變。
 */
const useTubesPerRow = (frameRef, tubeCount) => {
  const [maxPerRow, setMaxPerRow] = useState(Infinity);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame || tubeCount === 0 || typeof ResizeObserver === 'undefined') return undefined;
    const update = () => setMaxPerRow(measure(frame));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [frameRef, tubeCount]);

  return maxPerRow;
};

export default useTubesPerRow;
