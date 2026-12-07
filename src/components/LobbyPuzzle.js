import React, { useCallback, useEffect, useRef, useState } from 'react';
import Tube from './Tube';
import { splitIntoRows } from '../utils/tubeLayout';
import useTubesPerRow from '../hooks/useTubesPerRow';
import { DEFAULT_DIFFICULTY, DIFFICULTY_NAMES, formatTime } from '../utils/difficulty';
import {
  describeError,
  fetchMe,
  goToLobbyLogin,
  lobbyLogout,
  lobbySession,
  sendMove,
  startPuzzle,
  undoMove,
} from '../lobby/lobbyClient';
import './BallSortGame.css';
import './LobbyPuzzle.css';

const bestText = (best) => (best ? `${best.moves} 步／${formatTime(best.time)}` : '尚無紀錄');

/** 以遊戲王大廳帳號玩倒球：盤面、步數與戰績都由服務端決定，名稱固定為大廳暱稱。 */
const LobbyPuzzle = () => {
  const [status, setStatus] = useState('loading');
  const [data, setData] = useState(null);
  const [difficulty, setDifficulty] = useState(DEFAULT_DIFFICULTY);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const frameRef = useRef(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const user = await lobbySession();
      if (!user) {
        setData(null);
        setStatus('signed-out');
        return;
      }
      const view = await fetchMe();
      setData(view);
      if (view.puzzle) setDifficulty(view.puzzle.difficulty);
      setStatus('signed-in');
    } catch (err) {
      setError(describeError(err));
      setStatus('unavailable');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const puzzle = data?.puzzle;
  const playing = puzzle?.status === 'playing';
  const maxTubesPerRow = useTubesPerRow(frameRef, puzzle?.tubes.length ?? 0);

  const run = async (action) => {
    setBusy(true);
    setError(null);
    setSelected(null);
    try {
      setData(await action());
    } catch (err) {
      setError(describeError(err));
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    setBusy(true);
    try {
      await lobbyLogout();
      setData(null);
      setSelected(null);
      setStatus('signed-out');
    } catch (err) {
      setError(describeError(err));
    } finally {
      setBusy(false);
    }
  };

  const login = () => goToLobbyLogin().catch((err) => setError(describeError(err)));

  const clickTube = (index) => {
    if (!playing || busy) return;
    if (selected === null) {
      if (puzzle.tubes[index].length > 0) setSelected(index);
      return;
    }
    if (selected === index) {
      setSelected(null);
      return;
    }
    const from = selected;
    run(() => sendMove(puzzle.id, from, index));
  };

  return (
    <section className="lobby-puzzle" data-testid="lobby-puzzle" data-status={status}>
      {status === 'loading' && <p className="lobby-note">正在確認大廳登入狀態…</p>}

      {status === 'signed-out' && (
        <div className="lobby-card">
          <p>用遊戲王大廳帳號登入後，盤面和戰績會存在伺服器，換裝置也能接著玩。</p>
          <button type="button" className="lobby-primary" data-testid="lobby-login-button" onClick={login}>
            登入遊戲王大廳
          </button>
        </div>
      )}

      {status === 'unavailable' && (
        <div className="lobby-card">
          <button type="button" className="lobby-primary" data-testid="lobby-retry" onClick={load}>重新連線</button>
        </div>
      )}

      {status === 'signed-in' && data && (
        <>
          <div className="lobby-card">
            <label className="lobby-field">
              玩家名稱
              <input data-testid="lobby-player-name" value={data.player.name} readOnly aria-readonly="true" />
            </label>
            <p className="lobby-stats" data-testid="lobby-stats">
              戰績：{data.stats.played} 局 完成 {data.stats.solved} 局｜{DIFFICULTY_NAMES[difficulty]}最佳：{bestText(data.stats.best[difficulty])}
            </p>
            <button type="button" className="lobby-secondary" data-testid="lobby-logout-button" onClick={logout} disabled={busy}>
              登出大廳
            </button>
          </div>

          <div className="lobby-card">
            <label className="lobby-field">
              難度
              <select data-testid="lobby-difficulty" value={difficulty} onChange={(event) => setDifficulty(event.target.value)} disabled={busy}>
                {Object.entries(DIFFICULTY_NAMES).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
            <button type="button" className="lobby-primary" data-testid="lobby-new-game" onClick={() => run(() => startPuzzle(difficulty))} disabled={busy}>
              {playing ? '放棄並開新局' : '開新局'}
            </button>
            {playing && (
              <button type="button" className="lobby-secondary" data-testid="lobby-undo" onClick={() => run(() => undoMove(puzzle.id))} disabled={busy || !puzzle.canUndo}>
                復原一步
              </button>
            )}
          </div>

          {puzzle && (
            <div className="ball-sort-frame" ref={frameRef}>
              <div className="ball-sort-game light lobby-board" data-testid="lobby-board" data-puzzle-status={puzzle.status} data-puzzle-id={puzzle.id}>
                <p className="lobby-score" data-testid="lobby-moves">
                  難度 {DIFFICULTY_NAMES[puzzle.difficulty] ?? puzzle.difficulty}｜步數 {puzzle.moveCount}
                </p>
                {puzzle.result && (
                  <p className="lobby-result" data-testid="lobby-result">
                    完成！{puzzle.result.moves} 步、{formatTime(puzzle.result.seconds)}
                  </p>
                )}
                <div className="tubes-container">
                  {splitIntoRows(puzzle.tubes.length, maxTubesPerRow).map((row) => (
                    <div className="tubes-row" key={row[0]}>
                      {row.map((index) => (
                        <Tube
                          key={index}
                          testId={`lobby-tube-${index}`}
                          balls={puzzle.tubes[index]}
                          isSelected={index === selected}
                          onClick={() => clickTube(index)}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {error && <p className="lobby-error" role="alert" data-testid="lobby-error">{error}</p>}
    </section>
  );
};

export default LobbyPuzzle;
