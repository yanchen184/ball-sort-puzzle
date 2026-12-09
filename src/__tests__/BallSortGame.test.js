import { StrictMode, act } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import BallSortGame from '../components/BallSortGame';
import ThemeToggle from '../components/ThemeToggle';
import { starsFor } from '../utils/scoring';
import { G, R } from '../testSupport/puzzles';

const NEAR_WIN = [[R], [R, R, R], [G, G, G, G], [], []];
const saved = () => JSON.parse(localStorage.getItem('ballSortGame'));
const highScores = () => JSON.parse(localStorage.getItem('ballSortHighScores'));
const tube = (index) => screen.getByTestId(`tube-${index}`);
const moves = () => screen.getByTestId('stat-moves');
const level = () => screen.getByTestId('difficulty');
const moveBall = (from, to) => {
  fireEvent.click(tube(from));
  fireEvent.click(tube(to));
};
const button = (name) => screen.getByRole('button', { name });

/** 寫入存檔後進入遊戲；accept 為 true 時在接續對話框按「繼續」。 */
const resume = (overrides = {}, accept = true) => {
  localStorage.setItem('ballSortGame', JSON.stringify({
    tubes: NEAR_WIN, moveCount: 0, difficulty: 'EASY', moves: [], gameTime: 0, ...overrides,
  }));
  const view = render(<BallSortGame />);
  if (accept && screen.queryByTestId('resume-yes')) fireEvent.click(screen.getByTestId('resume-yes'));
  return view;
};

beforeEach(() => {
  jest.useFakeTimers();
  localStorage.clear();
  jest.spyOn(window, 'confirm');
  jest.spyOn(window, 'alert');
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test('PLAY-1 首次進入是簡單難度、九支管、零步，附參考步數', () => {
  render(<BallSortGame />);
  expect(level()).toHaveValue('EASY');
  expect(document.querySelectorAll('.tube')).toHaveLength(9);
  expect(moves()).toHaveTextContent('0');
  expect(Number(screen.getByTestId('stat-par').textContent)).toBeGreaterThan(0);
});

test('PLAY-2 點來源再點目標，一次移動一顆球', () => {
  resume({ tubes: [[R, R, G], [], [G, G, G], [R, R]] });
  moveBall(0, 1);
  expect(saved().tubes.slice(0, 2)).toEqual([[R, G], [R]]);
  expect(moves()).toHaveTextContent('1');
});

test('PLAY-3 不合法移動不改盤面、取消選取，狀態列說明原因並搖動目標管', () => {
  resume();
  moveBall(0, 2);
  expect(saved().tubes).toEqual(NEAR_WIN);
  expect(document.querySelector('.tube.selected')).toBeNull();
  expect(moves()).toHaveTextContent('0');
  expect(screen.getByRole('status')).toHaveTextContent('那管已經滿了');
  expect(tube(2)).toHaveClass('shake');
});

test('PLAY-3b 先點空管會提示要先點有球的管，不進入選取', () => {
  resume();
  fireEvent.click(tube(3));
  expect(document.querySelector('.tube.selected')).toBeNull();
  expect(screen.getByRole('status')).toHaveTextContent('空管沒有球');
});

test('PLAY-4 復原一步會還原盤面並減一步', () => {
  resume();
  moveBall(0, 3);
  fireEvent.click(button('復原一步'));
  expect(saved().tubes).toEqual(NEAR_WIN);
  expect(moves()).toHaveTextContent('0');
});

test('PLAY-5 完成後跳出結算框並保存最佳成績，不用瀏覽器 alert', () => {
  resume();
  moveBall(0, 1);
  expect(screen.getByTestId('result-dialog')).toBeInTheDocument();
  expect(screen.getByTestId('result-moves')).toHaveTextContent('1');
  expect(highScores()).toEqual({ EASY: { moves: 1, time: 0 } });
  expect(window.alert).not.toHaveBeenCalled();
});

test('PLAY-6 已走步時換難度要確認，取消就保留原局', () => {
  resume();
  moveBall(0, 3);
  fireEvent.change(level(), { target: { value: 'HARD' } });
  expect(screen.getByTestId('difficulty-dialog')).toBeInTheDocument();
  fireEvent.click(screen.getByTestId('difficulty-cancel'));
  expect(screen.queryByTestId('difficulty-dialog')).toBeNull();
  expect(level()).toHaveValue('EASY');
  expect(moves()).toHaveTextContent('1');
  expect(window.confirm).not.toHaveBeenCalled();
});

test('PLAY-6b 確認換難度就開新局', () => {
  resume();
  moveBall(0, 3);
  fireEvent.change(level(), { target: { value: 'HARD' } });
  fireEvent.click(screen.getByTestId('difficulty-confirm'));
  expect(level()).toHaveValue('HARD');
  expect(moves()).toHaveTextContent('0');
  expect(document.querySelectorAll('.tube')).toHaveLength(13);
});

test('PLAY-7 接續對話框顯示存檔內容，按繼續後沿用步數與盤面', () => {
  resume({ moveCount: 7, gameTime: 30 }, false);
  expect(screen.getByTestId('resume-dialog')).toHaveTextContent('已走 7 步');
  fireEvent.click(screen.getByTestId('resume-yes'));
  expect(moves()).toHaveTextContent('7');
  expect(saved().tubes).toEqual(NEAR_WIN);
});

test('PLAY-7b 接續對話框開著時不能點管', () => {
  resume({ moveCount: 3 }, false);
  fireEvent.click(tube(0));
  expect(document.querySelector('.tube.selected')).toBeNull();
});

test('PLAY-8 沒有合法移動時狀態列直接說明死局，按提示也不亂給一步', () => {
  resume({ tubes: [[R, G, R, G], [G, R, G, R]] });
  expect(screen.getByRole('status')).toHaveTextContent('沒有能走的步了');
  fireEvent.click(button('提示'));
  expect(document.querySelectorAll('.tube.hinted')).toHaveLength(0);
  expect(window.alert).not.toHaveBeenCalled();
});

test('PLAY-9 非簡單難度選擇繼續，保留難度、步數與時間', () => {
  resume({ difficulty: 'MEDIUM', moveCount: 7, gameTime: 42 });
  expect(level()).toHaveValue('MEDIUM');
  expect(moves()).toHaveTextContent('7');
  expect(screen.getByTestId('stat-time')).toHaveTextContent('0:42');
  expect(saved()).toMatchObject({ difficulty: 'MEDIUM', moveCount: 7, tubes: NEAR_WIN });
});

test('PLAY-10 接續非簡單難度後可以完成並記到該難度', () => {
  resume({ difficulty: 'HARD', moveCount: 7 });
  moveBall(0, 1);
  expect(screen.getByTestId('result-dialog')).toBeInTheDocument();
  expect(highScores()).toEqual({ HARD: { moves: 8, time: 0 } });
});

test('PLAY-11 拒絕接續時開始簡單難度新局', () => {
  resume({ difficulty: 'MEDIUM', moveCount: 7 }, false);
  fireEvent.click(screen.getByTestId('resume-no'));
  expect(level()).toHaveValue('EASY');
  expect(moves()).toHaveTextContent('0');
  expect(document.querySelectorAll('.tube')).toHaveLength(9);
});

test('PLAY-12 沒走步時換難度直接開新局，盤面符合新難度', () => {
  render(<BallSortGame />);
  fireEvent.change(level(), { target: { value: 'HARD' } });
  expect(screen.queryByTestId('difficulty-dialog')).toBeNull();
  expect(level()).toHaveValue('HARD');
  expect(document.querySelectorAll('.tube')).toHaveLength(13);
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
  expect(screen.queryByTestId('resume-dialog')).toBeNull();
  expect(level()).toHaveValue('EASY');
  expect(document.querySelectorAll('.tube')).toHaveLength(9);
  expect(saved().moveCount).toBe(0);
});

test('PLAY-14 最佳成績損壞時忽略並可重新記錄', () => {
  localStorage.setItem('ballSortHighScores', '{bad');
  resume();
  moveBall(0, 1);
  expect(highScores()).toEqual({ EASY: { moves: 1, time: 0 } });
});

test('PLAY-15 完成後清除進度，重新進入不再詢問接續', () => {
  const { unmount } = resume();
  moveBall(0, 1);
  expect(localStorage.getItem('ballSortGame')).toBeNull();
  unmount();
  render(<BallSortGame />);
  expect(screen.queryByTestId('resume-dialog')).toBeNull();
  expect(screen.queryByTestId('result-dialog')).toBeNull();
  expect(moves()).toHaveTextContent('0');
});

test('PLAY-16 舊版留下已完成的存檔時直接開新局', () => {
  resume({ tubes: [[R, R, R, R], [G, G, G, G], []], moveCount: 5 }, false);
  expect(screen.queryByTestId('resume-dialog')).toBeNull();
  expect(screen.queryByTestId('result-dialog')).toBeNull();
  expect(moves()).toHaveTextContent('0');
});

test.each([
  ['沒有紀錄', true, undefined],
  ['步數較少', true, { moves: 2, time: 0 }],
  ['步數相同、時間較短', true, { moves: 1, time: 5 }],
  ['步數與時間都相同', false, { moves: 1, time: 3 }],
  ['步數相同、時間較長', false, { moves: 1, time: 1 }],
  ['步數較多', false, { moves: 0, time: 9 }],
])('PLAY-17 以 3 秒 1 步完成，最佳成績%s時，新紀錄=%s，與存檔是否更新一致', (_label, isRecord, best) => {
  if (best) localStorage.setItem('ballSortHighScores', JSON.stringify({ EASY: best }));
  resume({ gameTime: 3 });
  moveBall(0, 1);
  expect(screen.getByTestId('result-dialog')).toBeInTheDocument();
  expect(screen.queryByText('新紀錄！') !== null).toBe(isRecord);
  expect(highScores().EASY).toEqual(isRecord ? { moves: 1, time: 3 } : best);
});

test('PLAY-18 按提示後復原一步，清除舊盤面的提示', () => {
  resume();
  moveBall(0, 3);
  fireEvent.click(button('提示'));
  expect(document.querySelectorAll('.tube.hinted').length).toBeGreaterThan(0);
  fireEvent.click(button('復原一步'));
  expect(document.querySelectorAll('.tube.hinted')).toHaveLength(0);
});

test('LOG-8 重玩本題回到開局盤面、步數歸零', () => {
  resume({ tubes: [[R, R, G], [], [G, G, G], [R, R]] });
  moveBall(0, 1);
  moveBall(0, 1);
  fireEvent.click(button('重玩本題'));
  expect(saved().tubes).toEqual([[R, R, G], [], [G, G, G], [R, R]]);
  expect(moves()).toHaveTextContent('0');
});

test('LOG-8b 結算框的重玩本題回到開局盤面', () => {
  resume({ tubes: [[R], [R, R, R], [G, G, G, G], []] });
  moveBall(0, 3);
  moveBall(3, 1);
  fireEvent.click(screen.getByTestId('result-replay'));
  expect(screen.queryByTestId('result-dialog')).toBeNull();
  expect(saved().tubes).toEqual([[R], [R, R, R], [G, G, G, G], []]);
});

test('PLAY-25 重新進入時沿用上次的深色主題（含 StrictMode 重複執行 effect）', () => {
  localStorage.setItem('ballSortTheme', 'dark');
  render(<StrictMode><ThemeToggle /></StrictMode>);
  expect(document.body).toHaveClass('dark');
  expect(localStorage.getItem('ballSortTheme')).toBe('dark');
  fireEvent.click(button('切換到淺色模式'));
  expect(document.body).toHaveClass('light');
  expect(localStorage.getItem('ballSortTheme')).toBe('light');
});

test.each([
  [10, 10, 3],
  [9, 10, 3],
  [15, 10, 2],
  [16, 10, 1],
  [8, 5, 2],
  [9, 5, 1],
  [4, null, null],
  [4, 0, null],
])('PLAY-26 星等：%i 步、參考 %s → %s', (moveCount, par, expected) => {
  expect(starsFor(moveCount, par)).toBe(expected);
});

test('PLAY-27 沒走步就重新整理，不詢問接續，直接回到同一題', () => {
  const { unmount } = render(<BallSortGame />);
  const opening = saved().tubes;
  unmount();
  render(<BallSortGame />);
  expect(screen.queryByTestId('resume-dialog')).toBeNull();
  expect(saved().tubes).toEqual(opening);
  expect(moves()).toHaveTextContent('0');
});

test('PLAY-28 走第一步之前不計時，走第一步後開始計時', () => {
  resume({ tubes: [[R, R, G], [], [G, G, G], [R, R]] });
  act(() => { jest.advanceTimersByTime(5000); });
  expect(screen.getByTestId('stat-time')).toHaveTextContent('0:00');
  moveBall(0, 1);
  act(() => { jest.advanceTimersByTime(3000); });
  expect(screen.getByTestId('stat-time')).toHaveTextContent('0:03');
});
