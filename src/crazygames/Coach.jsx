import React from 'react';

/**
 * In-play tips: the level-1 tutorial (three steps, skippable) and the first frost-vial tip.
 * Neither blocks the board.
 */
export default function Coach({ save, setSave, game, isDaily, t }) {
  if (game.won || isDaily) return null;
  const level = game.level;

  if (!save.tutorialDone && level.id === 1) {
    let text = t('tutorial1');
    if (game.moves >= 1) text = t('tutorial3');
    else if (game.selected !== null) text = t('tutorial2');
    const done = () => setSave((s) => ({ ...s, tutorialDone: true }));
    return (
      <div className="vt-coach" data-testid="coach">
        <span>{text}</span>
        <button type="button" className="vt-btn vt-btn-small" onClick={done} data-testid="coach-skip">
          {game.moves >= 1 ? t('gotIt') : t('skip')}
        </button>
      </div>
    );
  }

  if (!save.frostTipDone && level.ice.length > 0) {
    return (
      <div className="vt-coach" data-testid="coach-frost">
        <span>{t('frostTip')}</span>
        <button type="button" className="vt-btn vt-btn-small" onClick={() => setSave((s) => ({ ...s, frostTipDone: true }))}>
          {t('gotIt')}
        </button>
      </div>
    );
  }
  return null;
}
