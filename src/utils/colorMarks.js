import { COLORS } from './gameUtils';

/** 與 COLORS 同序：每色一個中文名與一個圖形記號（SVG path，viewBox 0 0 20 20）。 */
const MARKS = [
  { name: '紅', path: 'M10 3a7 7 0 1 0 0 14a7 7 0 1 0 0-14z' },
  { name: '綠', path: 'M10 3L17.5 16H2.5z' },
  { name: '藍', path: 'M3.5 3.5h13v13h-13z' },
  { name: '黃', path: 'M10 2l8 8l-8 8l-8-8z' },
  { name: '紫', path: 'M10 2l2.4 5.2l5.6.6l-4.2 3.8l1.2 5.6L10 14.4l-5 2.8l1.2-5.6L2 7.8l5.6-.6z' },
  { name: '橙', path: 'M7.5 2.5h5v5h5v5h-5v5h-5v-5h-5v-5h5z' },
  { name: '棕', path: 'M3 10a7 7 0 0 1 14 0z' },
  { name: '灰藍', path: 'M10 17L2.5 4h15z' },
  { name: '粉', path: 'M10 17.5L3 10.5a4 4 0 0 1 7-4a4 4 0 0 1 7 4z' },
  { name: '青', path: 'M2.5 8h15v4h-15z' },
  { name: '深紫', path: 'M8 2.5h4v15h-4z' },
  { name: '靛', path: 'M10 2l7 4v8l-7 4l-7-4V6z' },
  { name: '黑', path: 'M3 3h5v5H3zM12 3h5v5h-5zM3 12h5v5H3zM12 12h5v5h-5z' },
  { name: '白', path: 'M4 4l12 12M16 4L4 16' },
  { name: '萊姆', path: 'M2.5 16l7.5-12l7.5 12h-4l-3.5-6l-3.5 6z' },
  { name: '酒紅', path: 'M10 3a7 7 0 1 0 0 14a7 7 0 1 0 0-14zm0 4a3 3 0 1 1 0 6a3 3 0 1 1 0-6z' },
];

/** 淺色球用深色記號，其餘用白色記號。 */
const LIGHT_BALLS = new Set(['#FFC107', '#F5F5F5', '#CDDC39', '#00BCD4', '#FF9800']);

/**
 * @param {string} color
 * @returns {{ name: string, path: string, ink: string } | null}
 */
export const markFor = (color) => {
  const index = COLORS.indexOf(color);
  if (index < 0) return null;
  const mark = MARKS[index];
  return { ...mark, ink: LIGHT_BALLS.has(color) ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.9)' };
};

export const MARK_COUNT = MARKS.length;
