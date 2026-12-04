import { fireEvent, render, screen } from '@testing-library/react';
import BallSortGame from '../components/BallSortGame';
import { G, R } from '../testSupport/puzzles';

const NEAR_WIN = [[R], [R, R, R], [G, G, G, G], [], []];
const saved = () => JSON.parse(localStorage.getItem('ballSortGame'));
const tube = (index) => document.querySelectorAll('.tube')[index];
const moveBall = (from, to) => {
  fireEvent.click(tube(from));
  fireEvent.click(tube(to));
};
const resume = (overrides = {}) => {
  localStorage.setItem('ballSortGame', JSON.stringify({
    tubes: NEAR_WIN, moveCount: 0, difficulty: 'EASY', moves: [], gameTime: 0, ...overrides,
  }));
  return render(<BallSortGame />);
};

beforeEach(() => {
  jest.useFakeTimers();
  localStorage.clear();
  jest.spyOn(window, 'confirm').mockReturnValue(true);
  jest.spyOn(window, 'alert').mockImplementation(() => {});
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test('PLAY-1 首次進入是簡單難度、九支管、零步', () => {
  render(<BallSortGame />);
  expect(screen.getByText('難度: 簡單')).toBeInTheDocument();
  expect(document.querySelectorAll('.tube')).toHaveLength(9);
  expect(screen.getByText('步數: 0')).toBeInTheDocument();
});

test('PLAY-2 點來源再點目標，一次移動一顆球', () => {
  resume({ tubes: [[R, R, G], [], [G, G, G], [R, R]] });
  moveBall(0, 1);
  expect(saved().tubes.slice(0, 2)).toEqual([[R, G], [R]]);
  expect(screen.getByText('步數: 1')).toBeInTheDocument();
});

test('PLAY-3 不合法移動不改盤面，並取消選取', () => {
  resume();
  moveBall(0, 2);
  expect(saved().tubes).toEqual(NEAR_WIN);
  expect(document.querySelector('.tube.selected')).toBeNull();
  expect(screen.getByText('步數: 0')).toBeInTheDocument();
});

test('PLAY-4 撤銷會還原盤面並減一步', () => {
  resume();
  moveBall(0, 3);
  fireEvent.click(screen.getByText('撤銷'));
  expect(saved().tubes).toEqual(NEAR_WIN);
  expect(screen.getByText('步數: 0')).toBeInTheDocument();
});

test('PLAY-5 完成後顯示結算並保存最佳成績', () => {
  resume();
  moveBall(0, 1);
  expect(screen.getByText(/恭喜！你完成了遊戲/)).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem('ballSortHighScores'))).toEqual({ EASY: { moves: 1, time: 0 } });
});

test('PLAY-6 已走步時換難度要確認，取消就保留原局', () => {
  resume();
  moveBall(0, 3);
  window.confirm.mockReturnValue(false);
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'HARD' } });
  expect(screen.getByText('難度: 簡單')).toBeInTheDocument();
  expect(screen.getByText('步數: 1')).toBeInTheDocument();
});

test('PLAY-7 簡單難度可以接續存檔', () => {
  resume({ moveCount: 7, gameTime: 30 });
  expect(screen.getByText('步數: 7')).toBeInTheDocument();
  expect(saved().tubes).toEqual(NEAR_WIN);
});

test('PLAY-8 沒有合法移動時按提示會跳出說明', () => {
  resume({ tubes: [[R, G, R, G], [G, R, G, R]] });
  fireEvent.click(screen.getByText('提示'));
  expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('死局'));
});

test('PLAY-G1 缺口：非簡單難度選擇繼續，進度仍被新局取代', () => {
  resume({ difficulty: 'MEDIUM', moveCount: 7 });
  expect(screen.getByText('難度: 中等')).toBeInTheDocument();
  expect(screen.getByText('步數: 0')).toBeInTheDocument();
  expect(saved().tubes).not.toEqual(NEAR_WIN);
});

test('PLAY-G2 缺口：存檔損壞時無法開啟遊戲', () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  localStorage.setItem('ballSortGame', '{bad');
  expect(() => render(<BallSortGame />)).toThrow(SyntaxError);
});

test('PLAY-G3 缺口：完成後重新進入，仍詢問是否繼續並再次顯示結算', () => {
  const { unmount } = resume();
  moveBall(0, 1);
  unmount();
  window.confirm.mockClear();
  render(<BallSortGame />);
  expect(window.confirm).toHaveBeenCalledWith('發現保存的遊戲進度，是否繼續？');
  expect(screen.getByText(/恭喜！你完成了遊戲/)).toBeInTheDocument();
});

test('PLAY-G4 缺口：平紀錄也顯示新記錄', () => {
  localStorage.setItem('ballSortHighScores', JSON.stringify({ EASY: { moves: 1, time: 0 } }));
  resume();
  moveBall(0, 1);
  expect(screen.getByText(/新記錄/)).toBeInTheDocument();
});

test('PLAY-G5 缺口：撤銷後提示仍停在舊盤面', () => {
  resume();
  moveBall(0, 3);
  fireEvent.click(screen.getByText('提示'));
  const hinted = () => [...document.querySelectorAll('.tube')].map((item) => item.classList.contains('hinted'));
  const before = hinted();
  fireEvent.click(screen.getByText('撤銷'));
  expect(before).toContain(true);
  expect(hinted()).toEqual(before);
});
