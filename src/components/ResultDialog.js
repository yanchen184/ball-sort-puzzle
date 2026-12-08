import React from 'react';
import Dialog from './Dialog';
import { starsFor } from '../utils/scoring';
import { formatTime } from '../utils/difficulty';

/**
 * 結算對話框：本機與大廳共用。
 * @param {{
 *   open: boolean, difficultyName: string, moves: number, par: number|null,
 *   seconds: number|null, isNewRecord?: boolean,
 *   actions: { label: string, onClick: () => void, primary?: boolean, testId?: string }[],
 * }} props
 */
const ResultDialog = ({ open, difficultyName, moves, par, seconds, isNewRecord, actions }) => {
  const stars = starsFor(moves, par);
  return (
    <Dialog open={open} title="完成！" actions={actions} testId="result-dialog">
      {stars !== null && (
        <div className="result-stars" role="img" aria-label={`${stars} 星（滿分 3 星）`} data-stars={stars}>
          {[1, 2, 3].map((n) => (
            <span key={n} className={n <= stars ? 'star on' : 'star'} aria-hidden="true">★</span>
          ))}
        </div>
      )}
      <dl className="result-stats">
        <div><dt>難度</dt><dd>{difficultyName}</dd></div>
        <div><dt>步數</dt><dd data-testid="result-moves">{moves}</dd></div>
        {par !== null && <div><dt>參考</dt><dd data-testid="result-par">{par}</dd></div>}
        {seconds !== null && <div><dt>用時</dt><dd>{formatTime(seconds)}</dd></div>}
      </dl>
      {stars !== null && stars < 3 && (
        <p className="result-note">參考解法 {par} 步；步數不超過參考就能拿 3 星。</p>
      )}
      {isNewRecord && <p className="new-record">新紀錄！</p>}
    </Dialog>
  );
};

export default ResultDialog;
