import React from 'react';
import {
  THEMES, totalStars, isThemeUnlocked, goalById, claimableGoals, nextStarTheme,
} from './progress';
import { THEME_STYLE, ORB_COLORS } from './themes';

export const Stars = ({ n, size = 16 }) => (
  <span className="vt-stars" aria-label={`${n} stars`} style={{ fontSize: size }}>
    {[1, 2, 3].map((i) => <span key={i} className={i <= n ? 'on' : 'off'}>★</span>)}
  </span>
);

export const Bar = ({ value, max, label }) => (
  <div className="vt-bar" role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
    <div className="vt-bar-fill" style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
    {label && <span className="vt-bar-label">{label}</span>}
  </div>
);

/** Campaign progress and the next star-theme unlock: shown in the win dialog and level list. */
export const ProgressSummary = ({ save, levelCount, t }) => {
  const stars = totalStars(save);
  const next = nextStarTheme(save);
  const cleared = Math.min(levelCount, Object.keys(save.stars).length);
  return (
    <div className="vt-progress">
      <Bar value={cleared} max={levelCount} label={t('progress', { n: cleared, t: levelCount })} />
      <Bar
        value={next ? stars : 1}
        max={next ? next.stars : 1}
        label={next ? t('nextTheme', { n: next.stars - stars, name: t(`theme_${next.id}`) }) : t('allThemes')}
      />
    </div>
  );
};

const Sheet = ({ title, onClose, t, children, testId }) => (
  <div className="vt-scrim" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
    <section className="vt-sheet" role="dialog" aria-modal="true" aria-label={title} data-testid={testId}>
      <header className="vt-sheet-head">
        <h2>{title}</h2>
        <button type="button" className="vt-btn vt-btn-ghost" onClick={onClose} data-testid="sheet-close">{t('close')}</button>
      </header>
      <div className="vt-sheet-body">{children}</div>
    </section>
  </div>
);

export const LevelsPanel = ({ save, levels, current, onPick, onClose, t }) => (
  <Sheet title={t('levels')} onClose={onClose} t={t} testId="levels-panel">
    <p className="vt-muted">{t('starsTotal', { n: totalStars(save) })}</p>
    <ProgressSummary save={save} levelCount={levels.length} t={t} />
    <div className="vt-level-grid">
      {levels.map((lv) => {
        const locked = lv.id > save.unlocked;
        return (
          <button
            type="button"
            key={lv.id}
            className={`vt-level${lv.id === current ? ' is-current' : ''}${lv.ice.length ? ' has-ice' : ''}`}
            disabled={locked}
            title={locked ? t('levelLocked') : t('level', { n: lv.id })}
            onClick={() => onPick(lv.id)}
            data-testid={`level-${lv.id}`}
          >
            <span className="vt-level-n">{lv.id}</span>
            {!locked && <Stars n={save.stars[lv.id] || 0} size={11} />}
          </button>
        );
      })}
    </div>
  </Sheet>
);

export const ThemesPanel = ({ save, onUse, onClose, t }) => (
  <Sheet title={t('themes')} onClose={onClose} t={t} testId="themes-panel">
    <div className="vt-theme-grid">
      {THEMES.map((theme) => {
        const unlocked = isThemeUnlocked(save, theme);
        const style = THEME_STYLE[theme.id];
        const req = theme.streak ? t('unlockStreak', { n: theme.streak }) : t('unlockStars', { n: theme.stars });
        return (
          <div key={theme.id} className={`vt-theme${unlocked ? '' : ' is-locked'}`} data-testid={`theme-${theme.id}`}>
            <div className="vt-theme-swatch" style={{ background: style.bg }}>
              {[0, 4, 6, 9].map((c) => <span key={c} style={{ background: ORB_COLORS[c] }} />)}
            </div>
            <strong>{t(`theme_${theme.id}`)}</strong>
            {save.theme === theme.id ? (
              <span className="vt-chip">{t('equipped')}</span>
            ) : unlocked ? (
              <button type="button" className="vt-btn vt-btn-small" onClick={() => onUse(theme.id)}>{t('use')}</button>
            ) : (
              <span className="vt-muted">{t('locked')} · {req}</span>
            )}
          </div>
        );
      })}
    </div>
  </Sheet>
);

export const GoalsPanel = ({ save, today, onClaim, onDaily, onClose, t }) => {
  const claimable = claimableGoals(save);
  const dailyDone = save.daily.date === today;
  return (
    <Sheet title={t('goals')} onClose={onClose} t={t} testId="goals-panel">
      <p className="vt-streak">{t('streak', { n: save.streak.count })}</p>
      {dailyDone ? (
        <p className="vt-muted">{t('dailyDone', { s: save.daily.stars })}</p>
      ) : (
        <button type="button" className="vt-btn vt-btn-primary vt-wide" onClick={onDaily} data-testid="daily-play">{t('dailyPlay')}</button>
      )}
      <h3>{t('goalsTitle')}</h3>
      <ul className="vt-goals">
        {save.goals.ids.map((id) => {
          const goal = goalById(id);
          const value = save.goals.progress[id] || 0;
          const claimed = save.goals.claimed.includes(id);
          return (
            <li key={id} data-testid={`goal-${id}`}>
              <span>{t(`goal_${id}`)}</span>
              <Bar value={value} max={goal.target} label={`${value} / ${goal.target}`} />
              {claimed ? (
                <span className="vt-chip">{t('claimed')}</span>
              ) : (
                <button type="button" className="vt-btn vt-btn-small" disabled={!claimable.includes(id)} onClick={() => onClaim(id)}>{t('claim')}</button>
              )}
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
};
