import React, { useCallback, useEffect, useRef, useState } from 'react';
import Tube from './Tube';
import ResultDialog from './ResultDialog';
import { splitIntoRows } from '../utils/tubeLayout';
import useTubesPerRow from '../hooks/useTubesPerRow';
import { getHint, isDeadEnd } from '../utils/solver';
import { describeHint, rejectReason } from '../utils/feedback';
import { canMove } from '../utils/gameUtils';
import { DEFAULT_DIFFICULTY, DIFFICULTY_NAMES, formatTime } from '../utils/difficulty';
import {
  LOBBY_ORIGIN,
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

const NO_MESSAGE = { text: '', tone: 'info' };
const bestText = (best) => (best ? `${best.moves} 步／${formatTime(best.time)}` : '尚無紀錄');

/** 以遊戲王大廳帳號玩倒球：盤面、步數與戰績都由服務端決定，名稱固定為大廳暱稱。 */
const LobbyPuzzle = () => {
  const [status, setStatus] = useState('loading');
  const [data, setData] = useState(null);
  const [difficulty, setDifficulty] = useState(DEFAULT_DIFFICULTY);
  const [selected, setSelected] = useState(null);
  const [hintMove, setHintMove] = useState(null);
  const [message, setMessage] = useState(NO_MESSAGE);
  const [shakeIndex, setShakeIndex] = useState(null);
  const [landed, setLanded] = useState(null);
  const [resultOpen, setResultOpen] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const frameRef = useRef(null);

  const load = useCallback(async () => {
    setError(null);
    setStatus('loading');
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

  const run = async (action, after) => {
    setBusy(true);
    setError(null);
    setSelected(null);
    setHintMove(null);
    setMessage(NO_MESSAGE);
    try {
      const view = await action();
      setData(view);
      if (after) after(view);
    } catch (err) {
      setError(describeError(err));
    } finally {
      setBusy(false);
    }
  };

  const newPuzzle = (level, seed) => {
    setResultOpen(false);
    setLanded(null);
    run(() => startPuzzle(level, seed));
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

  const reject = (index, text) => {
    setShakeIndex(index);
    setMessage({ text, tone: 'warn' });
  };

  const clickTube = (index) => {
    if (!playing || busy) return;
    setHintMove(null);
    if (selected === null) {
      if (puzzle.tubes[index].length === 0) {
        reject(index, '空管沒有球可以拿，先點有球的管');
        return;
      }
      setSelected(index);
      setMessage(NO_MESSAGE);
      return;
    }
    if (selected === index) {
      setSelected(null);
      return;
    }
    const from = selected;
    if (!canMove(puzzle.tubes, from, index)) {
      setSelected(null);
      reject(index, rejectReason(puzzle.tubes, index));
      return;
    }
    run(() => sendMove(puzzle.id, from, index), (view) => {
      setLanded({ index, key: view.puzzle.moveCount });
      if (view.puzzle.status === 'solved') setResultOpen(true);
    });
  };

  const showHint = () => {
    const result = describeHint(getHint(puzzle.tubes));
    setSelected(null);
    setHintMove(result.move);
    setMessage({ text: result.text, tone: result.tone });
  };

  const renderStatus = () => {
    if (puzzle.result) {
      return (
        <div className="status-bar" role="status" data-tone="success" data-testid="lobby-result">
          完成！{puzzle.result.moves} 步、{formatTime(puzzle.result.seconds)}
        </div>
      );
    }
    const deadEnd = playing && isDeadEnd(puzzle.tubes);
    return (
      <div className="status-bar" role="status" aria-live="polite" data-tone={deadEnd ? 'warn' : message.tone}>
        {deadEnd ? '沒有能走的步了：復原一步，或放棄並開新局' : message.text}
      </div>
    );
  };

  const renderBoard = () => (
    <div className="tubes-container">
      {splitIntoRows(puzzle.tubes.length, maxTubesPerRow).map((row) => (
        <div className="tubes-row" key={row[0]}>
          {row.map((index) => (
            <Tube
              key={index}
              index={index}
              testId={`lobby-tube-${index}`}
              balls={puzzle.tubes[index]}
              isSelected={index === selected}
              isHinted={hintMove !== null && (index === hintMove.from || index === hintMove.to)}
              isSource={hintMove !== null && index === hintMove.from}
              isShaking={index === shakeIndex}
              landKey={landed && landed.index === index ? landed.key : null}
              onShakeEnd={() => setShakeIndex(null)}
              onClick={() => clickTube(index)}
            />
          ))}
        </div>
      ))}
    </div>
  );

  const best = data?.stats.best[difficulty];

  return (
    <section className="lobby-puzzle" data-testid="lobby-puzzle" data-status={status}>
      {status === 'loading' && <p className="lobby-note" role="status">正在確認大廳登入狀態…</p>}

      {status === 'signed-out' && (
        <div className="lobby-card lobby-welcome">
          <h2 className="lobby-title">用大廳帳號玩</h2>
          <p className="lobby-note">盤面和戰績存在伺服器，換裝置也能接著玩。</p>
          <button type="button" className="btn btn-primary" data-testid="lobby-login-button" onClick={login}>
            登入遊戲王大廳
          </button>
        </div>
      )}

      {status === 'unavailable' && (
        <div className="lobby-card lobby-welcome">
          <h2 className="lobby-title">連不上大廳</h2>
          {error && <p className="lobby-note lobby-error-text" role="alert" data-testid="lobby-error">{error}</p>}
          <button type="button" className="btn btn-primary" data-testid="lobby-retry" onClick={load}>重新連線</button>
        </div>
      )}

      {error && status !== 'unavailable' && <p className="lobby-error" role="alert" data-testid="lobby-error">{error}</p>}

      {status === 'signed-in' && data && (
        <div className="ball-sort-frame" ref={frameRef}>
          <div className="ball-sort-game lobby-board" data-testid="lobby-board" data-puzzle-status={puzzle?.status ?? 'none'} data-puzzle-id={puzzle?.id ?? ''}>
            <div className="lobby-account">
              <label className="lobby-player">
                <span className="lobby-player-label">大廳暱稱</span>
                <input data-testid="lobby-player-name" value={data.player.name} readOnly aria-readonly="true" aria-label="玩家名稱（來自大廳）" />
              </label>
              <p className="lobby-stats" data-testid="lobby-stats">
                戰績：{data.stats.played} 局 完成 {data.stats.solved} 局｜{DIFFICULTY_NAMES[difficulty]}最佳：{bestText(best)}
              </p>
              <button type="button" className="btn btn-quiet" data-testid="lobby-logout-button" onClick={logout} disabled={busy}>
                登出
              </button>
            </div>

            <div className="game-info">
              <dl className="game-stats">
                <div className="stat"><dt>步數</dt><dd data-testid="lobby-moves">{puzzle ? puzzle.moveCount : '—'}</dd></div>
                <div className="stat"><dt>參考</dt><dd data-testid="lobby-par">{puzzle?.par ?? '—'}</dd></div>
                <div className="stat"><dt>完成</dt><dd>{data.stats.solved}</dd></div>
                <div className="stat"><dt>最佳</dt><dd>{best ? best.moves : '—'}</dd></div>
              </dl>
              <label className="difficulty-selector">
                <span className="sr-only">難度</span>
                <select data-testid="lobby-difficulty" aria-label="選擇難度" value={difficulty} onChange={(event) => setDifficulty(event.target.value)} disabled={busy}>
                  {Object.entries(DIFFICULTY_NAMES).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
            </div>

            {puzzle ? (
              <>
                {renderBoard()}
                {renderStatus()}
              </>
            ) : (
              <p className="lobby-empty">選好難度，按「開新局」開始。</p>
            )}

            <div className="game-controls lobby-controls">
              {playing && (
                <>
                  <button type="button" className="btn" data-testid="lobby-undo" onClick={() => run(() => undoMove(puzzle.id))} disabled={busy || !puzzle.canUndo}>
                    復原一步
                  </button>
                  <button type="button" className="btn" data-testid="lobby-hint" onClick={showHint} disabled={busy}>提示</button>
                </>
              )}
              <button type="button" className="btn btn-primary" data-testid="lobby-new-game" onClick={() => newPuzzle(difficulty)} disabled={busy}>
                {playing ? '放棄並開新局' : '開新局'}
              </button>
            </div>

            {puzzle?.result && (
              <ResultDialog
                open={resultOpen}
                difficultyName={DIFFICULTY_NAMES[puzzle.difficulty]}
                moves={puzzle.result.moves}
                par={puzzle.par ?? null}
                seconds={puzzle.result.seconds}
                actions={[
                  { label: '新題目', primary: true, testId: 'result-next', onClick: () => newPuzzle(difficulty) },
                  ...(Number.isInteger(puzzle.seed)
                    ? [{ label: '重玩本題', testId: 'result-replay', onClick: () => newPuzzle(puzzle.difficulty, puzzle.seed) }]
                    : []),
                  { label: '回大廳', testId: 'result-lobby', onClick: () => { window.location.href = LOBBY_ORIGIN; } },
                ]}
              />
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default LobbyPuzzle;
