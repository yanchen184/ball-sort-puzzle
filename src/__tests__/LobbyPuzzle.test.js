import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import LobbyPuzzle from '../components/LobbyPuzzle';
import * as client from '../lobby/lobbyClient';

jest.mock('../lobby/lobbyClient', () => {
  const actual = jest.requireActual('../lobby/lobbyClient');
  return {
    ...actual,
    lobbySession: jest.fn(),
    fetchMe: jest.fn(),
    startPuzzle: jest.fn(),
    sendMove: jest.fn(),
    undoMove: jest.fn(),
    lobbyLogout: jest.fn(),
    goToLobbyLogin: jest.fn(),
  };
});

const R = 'red';
const B = 'blue';
const view = (puzzle, stats = { played: 0, solved: 0, best: {} }) => ({ player: { id: 'user-a', name: '阿明' }, stats, puzzle });
const puzzle = (overrides = {}) => ({
  id: 'p1',
  difficulty: 'EASY',
  tubes: [[B, R, R, R], [R, B, B, B], [], []],
  moveCount: 0,
  canUndo: false,
  status: 'playing',
  startedAt: 0,
  result: null,
  ...overrides,
});

beforeEach(() => {
  jest.clearAllMocks();
});

describe('LobbyPuzzle 大廳帳號模式', () => {
  test('未登入時顯示登入按鈕，按下導向大廳登入', async () => {
    client.lobbySession.mockResolvedValue(null);
    client.goToLobbyLogin.mockResolvedValue();
    render(<LobbyPuzzle />);
    fireEvent.click(await screen.findByTestId('lobby-login-button'));
    expect(client.goToLobbyLogin).toHaveBeenCalledTimes(1);
    expect(client.fetchMe).not.toHaveBeenCalled();
  });

  test('登入後名稱唯讀且來自大廳，戰績顯示該難度最佳', async () => {
    client.lobbySession.mockResolvedValue({ id: 'user-a' });
    client.fetchMe.mockResolvedValue(view(null, { played: 3, solved: 2, best: { EASY: { moves: 12, time: 65 } } }));
    render(<LobbyPuzzle />);
    const name = await screen.findByTestId('lobby-player-name');
    expect(name).toHaveValue('阿明');
    expect(name).toHaveAttribute('readonly');
    expect(screen.getByTestId('lobby-stats')).toHaveTextContent('3 局 完成 2 局｜簡單最佳：12 步／1:05');
  });

  test('載入進行中的盤面時，難度選單與戰績跟著該局難度', async () => {
    client.lobbySession.mockResolvedValue({ id: 'user-a' });
    client.fetchMe.mockResolvedValue(view(puzzle({ difficulty: 'BEGINNER' }), { played: 1, solved: 1, best: { BEGINNER: { moves: 9, time: 20 } } }));
    render(<LobbyPuzzle />);
    expect(await screen.findByTestId('lobby-difficulty')).toHaveValue('BEGINNER');
    expect(screen.getByTestId('lobby-stats')).toHaveTextContent('入門最佳：9 步／0:20');
  });

  test('先點來源再點目標送出一步；點同一支取消選取', async () => {
    client.lobbySession.mockResolvedValue({ id: 'user-a' });
    client.fetchMe.mockResolvedValue(view(puzzle()));
    client.sendMove.mockResolvedValue(view(puzzle({ tubes: [[R, R, R], [R, B, B, B], [B], []], moveCount: 1, canUndo: true })));
    render(<LobbyPuzzle />);

    fireEvent.click(await screen.findByTestId('lobby-tube-2'));
    expect(screen.getByTestId('lobby-tube-2')).not.toHaveClass('selected');
    fireEvent.click(screen.getByTestId('lobby-tube-0'));
    expect(screen.getByTestId('lobby-tube-0')).toHaveClass('selected');
    fireEvent.click(screen.getByTestId('lobby-tube-0'));
    expect(screen.getByTestId('lobby-tube-0')).not.toHaveClass('selected');

    fireEvent.click(screen.getByTestId('lobby-tube-0'));
    fireEvent.click(screen.getByTestId('lobby-tube-2'));
    await waitFor(() => expect(screen.getByTestId('lobby-moves')).toHaveTextContent('步數 1'));
    expect(client.sendMove).toHaveBeenCalledWith('p1', 0, 2);
    expect(screen.getByTestId('lobby-undo')).toBeEnabled();
  });

  test('完成時顯示結果，不再能點試管', async () => {
    client.lobbySession.mockResolvedValue({ id: 'user-a' });
    client.fetchMe.mockResolvedValue(view(puzzle({ status: 'solved', result: { moves: 5, seconds: 30 }, moveCount: 5 })));
    render(<LobbyPuzzle />);
    expect(await screen.findByTestId('lobby-result')).toHaveTextContent('完成！5 步、0:30');
    fireEvent.click(screen.getByTestId('lobby-tube-0'));
    expect(screen.getByTestId('lobby-tube-0')).not.toHaveClass('selected');
    expect(screen.queryByTestId('lobby-undo')).toBeNull();
  });

  test('伺服器拒絕時顯示原因，盤面不變', async () => {
    client.lobbySession.mockResolvedValue({ id: 'user-a' });
    client.fetchMe.mockResolvedValue(view(puzzle()));
    client.sendMove.mockRejectedValue(new client.LobbyApiError(400, '這一步不能倒'));
    render(<LobbyPuzzle />);
    fireEvent.click(await screen.findByTestId('lobby-tube-0'));
    fireEvent.click(screen.getByTestId('lobby-tube-1'));
    expect(await screen.findByTestId('lobby-error')).toHaveTextContent('這一步不能倒');
    expect(screen.getByTestId('lobby-moves')).toHaveTextContent('步數 0');
  });

  test('連不到大廳時可重新連線', async () => {
    client.lobbySession.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(null);
    render(<LobbyPuzzle />);
    expect(await screen.findByTestId('lobby-error')).toHaveTextContent('無法連線到大廳或倒球伺服器');
    fireEvent.click(screen.getByTestId('lobby-retry'));
    expect(await screen.findByTestId('lobby-login-button')).toBeInTheDocument();
  });

  test('登出後回到未登入畫面', async () => {
    client.lobbySession.mockResolvedValue({ id: 'user-a' });
    client.fetchMe.mockResolvedValue(view(null));
    client.lobbyLogout.mockResolvedValue();
    render(<LobbyPuzzle />);
    fireEvent.click(await screen.findByTestId('lobby-logout-button'));
    expect(await screen.findByTestId('lobby-login-button')).toBeInTheDocument();
    expect(client.lobbyLogout).toHaveBeenCalledTimes(1);
  });
});
