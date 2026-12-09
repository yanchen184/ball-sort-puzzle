import React, { useState, useEffect, useCallback, useRef } from 'react';
import './BallSortGame.css';
import Tube from './Tube';
import Dialog from './Dialog';
import ResultDialog from './ResultDialog';
import {
  isSolved,
  canMove,
  saveGame,
  loadGame,
  clearSavedGame,
  loadHighScores,
  saveHighScores,
} from '../utils/gameUtils';
import { pickPuzzle, parOf } from '../utils/puzzles';
import { getHint, isDeadEnd } from '../utils/solver';
import { describeHint, rejectReason } from '../utils/feedback';
import { splitIntoRows } from '../utils/tubeLayout';
import useTubesPerRow from '../hooks/useTubesPerRow';
import {
  DEFAULT_DIFFICULTY,
  DIFFICULTY_LEVELS,
  DIFFICULTY_NAMES,
  formatTime,
} from '../utils/difficulty';

const GAME_VERSION = 'v2.0.0';

const pour = (tubes, from, to) =>
  tubes.map((tube, index) => {
    if (index === from) return tube.slice(1);
    if (index === to) return [tubes[from][0], ...tube];
    return tube;
  });

/** 依撤銷紀錄由後往前倒回，得到開局盤面。 */
const unwind = (tubes, moves) =>
  moves.reduceRight((board, move) => pour(board, move.to, move.from), tubes);

const NO_MESSAGE = { text: '', tone: 'info' };

const BallSortGame = () => {
  const [tubes, setTubes] = useState([]);
  const [selectedTubeIndex, setSelectedTubeIndex] = useState(null);
  const [moveCount, setMoveCount] = useState(0);
  const [gameWon, setGameWon] = useState(false);
  const [difficulty, setDifficulty] = useState(DEFAULT_DIFFICULTY);
  const [seed, setSeed] = useState(undefined);
  const [par, setPar] = useState(null);
  const [moves, setMoves] = useState([]);
  const [hintMove, setHintMove] = useState(null);
  const [message, setMessage] = useState(NO_MESSAGE);
  const [shakeIndex, setShakeIndex] = useState(null);
  const [landed, setLanded] = useState(null);
  const [gameTime, setGameTime] = useState(0);
  const [isGameActive, setIsGameActive] = useState(false);
  const [highScores, setHighScores] = useState({});
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [resumeOffer, setResumeOffer] = useState(false);
  const [pendingDifficulty, setPendingDifficulty] = useState(null);
  const frameRef = useRef(null);
  const maxTubesPerRow = useTubesPerRow(frameRef, tubes.length);

  const resetRound = () => {
    setSelectedTubeIndex(null);
    setMoveCount(0);
    setGameWon(false);
    setIsNewRecord(false);
    setMoves([]);
    setHintMove(null);
    setMessage(NO_MESSAGE);
    setLanded(null);
    setGameTime(0);
    setIsGameActive(true);
  };

  const startNewGame = useCallback((level) => {
    const puzzle = pickPuzzle(level);
    setDifficulty(level);
    setTubes(puzzle.tubes);
    setSeed(puzzle.seed);
    setPar(puzzle.par);
    resetRound();
  }, []);

  const replayPuzzle = () => {
    setTubes(unwind(tubes, moves));
    resetRound();
  };

  useEffect(() => {
    setHighScores(loadHighScores());

    const savedGame = loadGame();
    const resumable = savedGame &&
      DIFFICULTY_LEVELS[savedGame.difficulty] &&
      !isSolved(savedGame.tubes);

    if (savedGame && !resumable) clearSavedGame();

    if (resumable) {
      setTubes(savedGame.tubes);
      setMoveCount(savedGame.moveCount);
      setDifficulty(savedGame.difficulty);
      setMoves(savedGame.moves || []);
      setGameTime(savedGame.gameTime || 0);
      setSeed(savedGame.seed);
      setPar(savedGame.par ?? (savedGame.seed === undefined ? null : parOf(savedGame.difficulty, savedGame.seed)));
      if (savedGame.moveCount > 0) setResumeOffer(true);
      else setIsGameActive(true);
      return;
    }

    startNewGame(DEFAULT_DIFFICULTY);
  }, [startNewGame]);

  const clockStarted = moveCount > 0 || gameTime > 0;

  useEffect(() => {
    if (!isGameActive || gameWon || !clockStarted) return undefined;
    const timer = setInterval(() => setGameTime((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, [isGameActive, gameWon, clockStarted]);

  useEffect(() => {
    if (tubes.length > 0 && isGameActive) {
      saveGame({ tubes, moveCount, difficulty, moves, gameTime, seed, par });
    }
  }, [tubes, moveCount, difficulty, moves, gameTime, seed, par, isGameActive]);

  const finishGame = (finalMoveCount) => {
    setGameWon(true);
    setIsGameActive(false);
    clearSavedGame();

    const best = highScores[difficulty];
    const isRecord = best === undefined ||
      finalMoveCount < best.moves ||
      (finalMoveCount === best.moves && gameTime < best.time);
    setIsNewRecord(isRecord);
    if (isRecord) {
      const newHighScores = { ...highScores, [difficulty]: { moves: finalMoveCount, time: gameTime } };
      setHighScores(newHighScores);
      saveHighScores(newHighScores);
    }
  };

  const reject = (index, text) => {
    setShakeIndex(index);
    setMessage({ text, tone: 'warn' });
  };

  const handleTubeClick = (index) => {
    if (gameWon || !isGameActive) return;
    setHintMove(null);

    if (selectedTubeIndex === null) {
      if (tubes[index].length === 0) {
        reject(index, '空管沒有球可以拿，先點有球的管');
        return;
      }
      setSelectedTubeIndex(index);
      setMessage(NO_MESSAGE);
      return;
    }

    if (selectedTubeIndex === index) {
      setSelectedTubeIndex(null);
      return;
    }

    const from = selectedTubeIndex;
    setSelectedTubeIndex(null);
    if (!canMove(tubes, from, index)) {
      reject(index, rejectReason(tubes, index));
      return;
    }

    const newTubes = pour(tubes, from, index);
    const nextCount = moveCount + 1;
    setMoves([...moves, { from, to: index, ball: tubes[from][0] }]);
    setTubes(newTubes);
    setMoveCount(nextCount);
    setLanded({ index, key: nextCount });
    setMessage(NO_MESSAGE);
    if (isSolved(newTubes)) finishGame(nextCount);
  };

  const undoMove = () => {
    if (moves.length === 0) return;
    const lastMove = moves[moves.length - 1];
    setTubes(pour(tubes, lastMove.to, lastMove.from));
    setMoves(moves.slice(0, -1));
    setMoveCount(moveCount - 1);
    setSelectedTubeIndex(null);
    setHintMove(null);
    setLanded(null);
    setMessage(NO_MESSAGE);
    setGameWon(false);
    setIsGameActive(true);
  };

  const changeDifficulty = (newDifficulty) => {
    if (moveCount > 0 && !gameWon) {
      setPendingDifficulty(newDifficulty);
      return;
    }
    startNewGame(newDifficulty);
  };

  const showGameHint = () => {
    const result = describeHint(getHint(tubes));
    setSelectedTubeIndex(null);
    setHintMove(result.move);
    setMessage({ text: result.text, tone: result.tone });
  };

  const highScore = highScores[difficulty];
  const deadEnd = isGameActive && !gameWon && tubes.length > 0 && isDeadEnd(tubes);

  const renderTubes = () => splitIntoRows(tubes.length, maxTubesPerRow).map((row) => (
    <div className="tubes-row" key={row[0]}>
      {row.map((index) => (
        <Tube
          key={index}
          index={index}
          balls={tubes[index]}
          isSelected={index === selectedTubeIndex}
          isHinted={hintMove !== null && (index === hintMove.from || index === hintMove.to)}
          isSource={hintMove !== null && index === hintMove.from}
          isShaking={index === shakeIndex}
          landKey={landed && landed.index === index ? landed.key : null}
          onShakeEnd={() => setShakeIndex(null)}
          onClick={() => handleTubeClick(index)}
          testId={`tube-${index}`}
        />
      ))}
    </div>
  ));

  return (
    <div className="ball-sort-frame" ref={frameRef}>
      <div className="ball-sort-game">
        <div className="game-info">
          <dl className="game-stats">
            <div className="stat"><dt>步數</dt><dd data-testid="stat-moves">{moveCount}</dd></div>
            <div className="stat"><dt>參考</dt><dd data-testid="stat-par">{par ?? '—'}</dd></div>
            <div className="stat"><dt>時間</dt><dd data-testid="stat-time">{formatTime(gameTime)}</dd></div>
            <div className="stat" title={highScore ? `${highScore.moves} 步・${formatTime(highScore.time)}` : undefined}>
              <dt>最佳</dt><dd data-testid="high-score">{highScore ? highScore.moves : '—'}</dd>
            </div>
          </dl>
          <label className="difficulty-selector">
            <span className="sr-only">難度</span>
            <select
              value={difficulty}
              onChange={(e) => changeDifficulty(e.target.value)}
              aria-label="選擇難度"
              data-testid="difficulty"
            >
              {Object.keys(DIFFICULTY_LEVELS).map((level) => (
                <option key={level} value={level}>{DIFFICULTY_NAMES[level]}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="tubes-container">
          {renderTubes()}
        </div>

        <div className="status-bar" role="status" aria-live="polite" data-tone={deadEnd ? 'warn' : message.tone}>
          {deadEnd ? '沒有能走的步了：復原一步，或重玩本題' : message.text}
        </div>

        <div className="game-controls">
          <button type="button" className="btn" onClick={undoMove} disabled={moves.length === 0}>復原一步</button>
          <button type="button" className="btn" onClick={showGameHint} disabled={gameWon || !isGameActive}>提示</button>
          <button type="button" className="btn" onClick={replayPuzzle} disabled={moves.length === 0}>重玩本題</button>
          <button type="button" className="btn btn-primary" onClick={() => startNewGame(difficulty)}>新題目</button>
        </div>
        <p className="game-version">{GAME_VERSION}</p>

        <Dialog
          open={resumeOffer}
          title="接續上次的進度？"
          testId="resume-dialog"
          actions={[
            { label: '繼續', primary: true, testId: 'resume-yes', onClick: () => { setResumeOffer(false); setIsGameActive(true); } },
            { label: '開新局', testId: 'resume-no', onClick: () => { setResumeOffer(false); clearSavedGame(); startNewGame(DEFAULT_DIFFICULTY); } },
          ]}
        >
          <p>{DIFFICULTY_NAMES[difficulty]}・已走 {moveCount} 步・{formatTime(gameTime)}</p>
        </Dialog>

        <Dialog
          open={pendingDifficulty !== null}
          title={`換成「${DIFFICULTY_NAMES[pendingDifficulty] || ''}」？`}
          testId="difficulty-dialog"
          onCancel={() => setPendingDifficulty(null)}
          actions={[
            { label: '取消', testId: 'difficulty-cancel', onClick: () => setPendingDifficulty(null) },
            { label: '放棄這局並換難度', primary: true, testId: 'difficulty-confirm', onClick: () => { const level = pendingDifficulty; setPendingDifficulty(null); startNewGame(level); } },
          ]}
        >
          <p>目前這局已走 {moveCount} 步，換難度會開新題目。</p>
        </Dialog>

        <ResultDialog
          open={gameWon}
          difficultyName={DIFFICULTY_NAMES[difficulty]}
          moves={moveCount}
          par={par}
          seconds={gameTime}
          isNewRecord={isNewRecord}
          actions={[
            { label: '新題目', primary: true, testId: 'result-next', onClick: () => startNewGame(difficulty) },
            { label: '重玩本題', testId: 'result-replay', onClick: replayPuzzle },
          ]}
        />
      </div>
    </div>
  );
};

export default BallSortGame;
