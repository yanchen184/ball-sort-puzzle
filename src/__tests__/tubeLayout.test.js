import { fitTubesPerRow, splitIntoRows } from '../utils/tubeLayout';

const rowSizes = (rows) => rows.map((row) => row.length);

test('PLAY-21 空間足夠時維持兩行，前一行多放一支', () => {
  expect(splitIntoRows(17)).toEqual([
    [0, 1, 2, 3, 4, 5, 6, 7, 8],
    [9, 10, 11, 12, 13, 14, 15, 16],
  ]);
  expect(rowSizes(splitIntoRows(7))).toEqual([4, 3]);
});

test('PLAY-21 一行放不下時增加行數，每行平均且順序不變', () => {
  const rows = splitIntoRows(17, 6);
  expect(rowSizes(rows)).toEqual([6, 6, 5]);
  expect(rows.flat()).toEqual(Array.from({ length: 17 }, (_, i) => i));
  expect(rowSizes(splitIntoRows(9, 4))).toEqual([3, 3, 3]);
  expect(rowSizes(splitIntoRows(10, 3))).toEqual([3, 3, 2, 2]);
  expect(rowSizes(splitIntoRows(13, 4))).toEqual([4, 3, 3, 3]);
  expect(splitIntoRows(0)).toEqual([]);
});

test('PLAY-21 依可用寬度算出每行能放幾支不窄於最小寬度的管子', () => {
  expect(fitTubesPerRow({ rowWidth: 279, gap: 3, tubeMargin: 0, minTubeWidth: 44 })).toBe(6);
  expect(fitTubesPerRow({ rowWidth: 278, gap: 3, tubeMargin: 0, minTubeWidth: 44 })).toBe(5);
  expect(fitTubesPerRow({ rowWidth: 20, gap: 3, tubeMargin: 0, minTubeWidth: 44 })).toBe(1);
});
