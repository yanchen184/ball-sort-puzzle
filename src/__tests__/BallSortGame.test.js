import { StrictMode } from 'react';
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

test('PLAY-9 非簡單難度選擇繼續，保留難度、步數與盤面', () => {
  resume({ difficulty: 'MEDIUM', moveCount: 7, gameTime: 42 });
  expect(screen.getByText('難度: 中等')).toBeInTheDocument();
  expect(screen.getByText('步數: 7')).toBeInTheDocument();
  expect(screen.getByText('時間: 0:42')).toBeInTheDocument();
  expect(saved()).toMatchObject({ difficulty: 'MEDIUM', moveCount: 7, tubes: NEAR_WIN });
});

test('PLAY-10 接續非簡單難度後可以完成並記到該難度', () => {
  resume({ difficulty: 'HARD', moveCount: 7 });
  moveBall(0, 1);
  expect(screen.getByText(/恭喜！你完成了遊戲/)).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem('ballSortHighScores'))).toEqual({ HARD: { moves: 8, time: 0 } });
});

test('PLAY-11 拒絕接續時開始簡單難度新局', () => {
  window.confirm.mockReturnValue(false);
  resume({ difficulty: 'MEDIUM', moveCount: 7 });
  expect(screen.getByText('難度: 簡單')).toBeInTheDocument();
  expect(screen.getByText('步數: 0')).toBeInTheDocument();
  expect(document.querySelectorAll('.tube')).toHaveLength(9);
});

test('PLAY-12 換難度直接開新局，盤面符合新難度', () => {
  render(<BallSortGame />);
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'HARD' } });
  expect(screen.getByText('難度: 困難')).toBeInTheDocument();
  expect(document.querySelectorAll('.tube')).toHaveLength(11);
  expect(saved().difficulty).toBe('HARD');
});

test.each([
  ['無法解析的 JSON', '{bad'],
  ['不是物件', '42'],
  ['tubes 不是陣列', JSON.stringify({ tubes: 'x', moveCount: 0, difficulty: 'EASY' })],
  ['步數為負', JSON.stringify({ tubes: NEAR_WIN, moveCount: -1, difficulty: 'EASY' })],
  ['未知難度', JSON.stringify({ tubes: NEAR_WIN, moveCount: 0, difficulty: 'LEGEND' })],
  ['撤銷紀錄指向不存在的管', JSON.stringify({ tubes: NEAR_WIN, moveCount: 1, difficulty: 'EASY', moves: [{ from: 0, to: 9 }] })],
])('PLAY-13 存檔損壞（%s）時清除存檔並開新局，不詢問接續', (_label, raw) => {
  localStorage.setItem('ballSortGame', raw);
  render(<BallSortGame />);
  expect(window.confirm).not.toHaveBeenCalled();
  expect(screen.getByText('難度: 簡單')).toBeInTheDocument();
  expect(document.querySelectorAll('.tube')).toHaveLength(9);
  expect(saved().moveCount).toBe(0);
});

test('PLAY-14 最佳成績損壞時忽略並可重新記錄', () => {
  localStorage.setItem('ballSortHighScores', '{bad');
  resume();
  moveBall(0, 1);
  expect(JSON.parse(localStorage.getItem('ballSortHighScores'))).toEqual({ EASY: { moves: 1, time: 0 } });
});

test('PLAY-15 完成後清除進度，重新進入不再詢問接續', () => {
  const { unmount } = resume();
  moveBall(0, 1);
  expect(localStorage.getItem('ballSortGame')).toBeNull();
  unmount();
  window.confirm.mockClear();
  render(<BallSortGame />);
  expect(window.confirm).not.toHaveBeenCalled();
  expect(screen.queryByText(/恭喜！你完成了遊戲/)).toBeNull();
  expect(screen.getByText('步數: 0')).toBeInTheDocument();
});

test('PLAY-16 舊版留下已完成的存檔時直接開新局', () => {
  resume({ tubes: [[R, R, R, R], [G, G, G, G], []], moveCount: 5 });
  expect(window.confirm).not.toHaveBeenCalled();
  expect(screen.queryByText(/恭喜！你完成了遊戲/)).toBeNull();
  expect(screen.getByText('步數: 0')).toBeInTheDocument();
});

test.each([
  ['沒有紀錄', true, undefined],
  ['步數較少', true, { moves: 2, time: 0 }],
  ['步數相同、時間較短', true, { moves: 1, time: 5 }],
  ['步數與時間都相同', false, { moves: 1, time: 3 }],
  ['步數相同、時間較長', false, { moves: 1, time: 1 }],
  ['步數較多', false, { moves: 0, time: 9 }],
])('PLAY-17 以 3 秒 1 步完成，最佳成績%s時，新記錄=%s，與存檔是否更新一致', (_label, isRecord, best) => {
  if (best) localStorage.setItem('ballSortHighScores', JSON.stringify({ EASY: best }));
  resume({ gameTime: 3 });
  moveBall(0, 1);
  expect(screen.getByText(/恭喜！你完成了遊戲/)).toBeInTheDocument();
  expect(screen.queryByText(/新記錄/) !== null).toBe(isRecord);
  const stored = JSON.parse(localStorage.getItem('ballSortHighScores')).EASY;
  expect(stored).toEqual(isRecord ? { moves: 1, time: 3 } : best);
});

test('PLAY-18 按提示後撤銷，清除舊盤面的提示', () => {
  resume();
  moveBall(0, 3);
  fireEvent.click(screen.getByText('提示'));
  expect(document.querySelectorAll('.tube.hinted').length).toBeGreaterThan(0);
  fireEvent.click(screen.getByText('撤銷'));
  expect(document.querySelectorAll('.tube.hinted')).toHaveLength(0);
});

test('PLAY-25 重新進入時沿用上次的深色主題（含 StrictMode 重複執行 effect）', () => {
  localStorage.setItem('ballSortTheme', 'dark');
  render(<StrictMode><BallSortGame /></StrictMode>);
  expect(document.body).toHaveClass('dark');
  expect(localStorage.getItem('ballSortTheme')).toBe('dark');
  expect(screen.getByRole('button', { name: '切換到淺色模式' })).toBeInTheDocument();
});
