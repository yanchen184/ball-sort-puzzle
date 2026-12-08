import React from 'react';
import './Tube.css';
import { BALLS_PER_TUBE } from '../utils/difficulty';
import { markFor } from '../utils/colorMarks';

const Ball = ({ color, landed }) => {
  const mark = markFor(color);
  return (
    <div className={landed ? 'ball landed' : 'ball'} style={{ backgroundColor: color }}>
      {mark && (
        <svg className="ball-mark" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
          <path d={mark.path} fill={mark.ink} stroke={mark.ink} strokeWidth={mark.name === '白' ? 2.5 : 0} />
        </svg>
      )}
    </div>
  );
};

const describe = (index, balls) => {
  if (balls.length === 0) return `第 ${index + 1} 管，空管`;
  const names = balls.map((color) => markFor(color)?.name || '未知色');
  return `第 ${index + 1} 管，由上到下：${names.join('、')}`;
};

/**
 * 一支試管。balls[0] 是最上面的球；畫面由上而下先畫空位再畫球。
 */
const Tube = ({ index, balls, isSelected, isHinted, isSource, isShaking, landKey, onClick, onShakeEnd, testId }) => {
  const emptySpaces = BALLS_PER_TUBE - balls.length;
  const className = ['tube', isSelected && 'selected', isHinted && 'hinted', isSource && 'source', isShaking && 'shake']
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type="button"
      className={className}
      data-testid={testId}
      aria-label={describe(index, balls)}
      aria-pressed={isSelected}
      onClick={onClick}
      onAnimationEnd={(event) => {
        if (event.animationName === 'tube-shake' && onShakeEnd) onShakeEnd();
      }}
    >
      <div className="tube-content">
        {Array.from({ length: emptySpaces }).map((_, i) => (
          <div key={`empty-${i}`} className="empty-space" />
        ))}
        {balls.map((color, i) => (
          <Ball
            key={i === 0 && landKey != null ? `land-${landKey}` : `ball-${i}`}
            color={color}
            landed={i === 0 && landKey != null}
          />
        ))}
      </div>
      <div className="tube-bottom" />
    </button>
  );
};

export default Tube;
