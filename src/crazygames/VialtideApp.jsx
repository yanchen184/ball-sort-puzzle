import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import data from './levels.json';
import Board from './Board';
import { LevelsPanel, ThemesPanel, GoalsPanel, Stars, ProgressSummary } from './Panels';
import Coach from './Coach';
import { bridge } from './bridge';
import { makeT } from './i18n';
import { createAudio } from './audio';
import { createAdPacer } from './ads';
import { THEME_STYLE } from './themes';
import { SCENES, chapterOf, sceneIndexFor } from './scenes';
import SceneBackdrop from './SceneBackdrop';
import Fireworks from './Fireworks';
import {
  startGame, tapTube, undo, canUndo, addUndos, addVial, showHint, moveCursor,
} from './game';
import { getHint } from './solver';
import {
  SAVE_KEY, REWARD_HINTS, REWARD_UNDOS, recordLevel, recordDaily, claimGoal, claimableGoals,
  dailyIndex, newThemes, markThemesSeen, unlockedThemes, starsFor,
} from './progress';

const LEVELS = data.levels;
const levelById = (id) => LEVELS[Math.min(LEVELS.length, Math.max(1, id)) - 1];

const IconBtn = ({ label, onClick, disabled, badge, testId, ad, primary }) => (
  <button
    type="button"
    className={`vt-btn${primary ? ' vt-btn-primary' : ''}`}
    onClick={onClick}
    disabled={disabled}
    data-testid={testId}
  >
    {ad && <span className="vt-ad-tag" aria-hidden="true">AD</span>}
    {label}
    {badge !== undefined && <span className="vt-badge">{badge}</span>}
  </button>
);

export default function VialtideApp({ initialSave, today, streakGift }) {
  const cg = bridge();
  const t = useMemo(() => makeT(cg.lang), [cg.lang]);
  const audio = useMemo(() => createAudio(), []);
  const pacer = useMemo(() => createAdPacer(), []);

  const [save, setSave] = useState(initialSave);
  const [mode, setMode] = useState({ kind: 'campaign', id: initialSave.current });
  const [game, setGame] = useState(() => startGame(levelById(initialSave.current)));
  const [panel, setPanel] = useState(null);
  const [result, setResult] = useState(null);
  const [adBusy, setAdBusy] = useState(false);
  const [toast, setToast] = useState(streakGift ? t('streakGift', { n: initialSave.streak.count, h: streakGift }) : null);
  const [offer, setOffer] = useState(null);
  const [usedKeys, setUsedKeys] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [stuckOffered, setStuckOffered] = useState(false);
  const [, setTick] = useState(0);
  const themeBefore = useRef(unlockedThemes(initialSave));

  // persist
  useEffect(() => { cg.storage.setItem(SAVE_KEY, JSON.stringify(save)); }, [cg, save]);

  // mute: CrazyGames setting / ads, plus the in-game toggle
  useEffect(() => cg.onMuteChange((m) => audio.setMuted(m || !soundOn)), [cg, audio, soundOn]);

  // gameplay start/stop around real play time
  const playing = !panel && !result && !adBusy && !game.won;
  useEffect(() => {
    if (playing) cg.gameplayStart();
    else cg.gameplayStop();
  }, [cg, playing]);

  // toast timeout
  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(id);
  }, [toast]);

  // countdown re-render while a rewarded cooldown is visible
  useEffect(() => {
    if (!offer) return undefined;
    const id = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [offer]);

  const loadLevel = useCallback((nextMode) => {
    const lv = nextMode.kind === 'daily'
      ? { ...data.daily[dailyIndex(today, data.daily.length)], id: 'daily' }
      : levelById(nextMode.id);
    setMode(nextMode);
    setGame(startGame(lv));
    setResult(null);
    setOffer(null);
    setStuckOffered(false);
    setPanel(null);
    if (nextMode.kind === 'campaign') setSave((s) => ({ ...s, current: lv.id }));
  }, [today]);

  const finish = useCallback((g) => {
    cg.happytime();
    audio.play('win');
    pacer.noteClear();
    if (mode.kind === 'daily') {
      const r = recordDaily(save, today, g.moves, g.level.par, { extraTube: g.extraTube });
      setSave(r.save);
      setResult({ stars: r.stars, moves: g.moves, par: g.level.par, daily: true });
      return;
    }
    const r = recordLevel(save, g.level, g.moves, {
      extraTube: g.extraTube, frost: g.level.ice.length > 0, levelCount: LEVELS.length,
    });
    const next = { ...r.save, tutorialDone: true, frostTipDone: r.save.frostTipDone || g.level.ice.length > 0 };
    const fresh = unlockedThemes(next).filter((id) => !themeBefore.current.includes(id));
    themeBefore.current = unlockedThemes(next);
    setSave(next);
    setResult({ stars: r.stars, moves: g.moves, par: g.level.par, newBest: r.newBest, unlocked: fresh });
  }, [cg, audio, pacer, mode.kind, save, today]);

  const apply = useCallback((g) => {
    setGame(g);
    if (g.lastEvent) audio.play(g.lastEvent);
    if (g.won) finish(g);
  }, [audio, finish]);

  const onTap = useCallback((i) => {
    audio.unlock();
    if (adBusy || result) return;
    setOffer(null);
    apply(tapTube(game, i));
  }, [audio, adBusy, result, game, apply]);

  const runRewarded = useCallback(async (grant) => {
    if (pacer.rewardedWaitMs() > 0) return;
    setAdBusy(true);
    const ok = await cg.rewarded({ onPause: () => setAdBusy(true) });
    pacer.noteRewarded();
    setAdBusy(false);
    setOffer(null);
    if (ok) { grant(); setToast(t('rewardGot')); } else setToast(t('adUnavailable'));
  }, [cg, pacer, t]);

  const doUndo = useCallback(() => {
    if (game.won) return;
    if (game.undosLeft <= 0 && game.history.length) { setOffer('undo'); return; }
    if (canUndo(game)) apply(undo(game));
  }, [game, apply]);

  const doHint = useCallback(() => {
    if (game.won) return;
    if (save.hints <= 0) { setOffer('hint'); return; }
    const h = getHint(game.level, game.state);
    if (h.status === 'move') {
      setSave((s) => ({ ...s, hints: s.hints - 1 }));
      setGame(showHint(game, h.move));
    } else if (h.status === 'stuck') {
      setGame({ ...game, stuck: true });
    }
  }, [game, save.hints]);

  const doRestart = useCallback(() => loadLevel(mode), [loadLevel, mode]);

  const doVial = useCallback(() => {
    if (game.extraTube || game.won) return;
    runRewarded(() => setGame((g) => addVial(g)));
  }, [game, runRewarded]);

  const onNext = useCallback(async () => {
    const nextMode = result && result.daily ? { kind: 'campaign', id: save.current } : { kind: 'campaign', id: Math.min(LEVELS.length, game.level.id + 1) };
    if (pacer.midgameDue()) {
      pacer.noteMidgame();
      setAdBusy(true);
      await cg.midgame({ onPause: () => setAdBusy(true) });
      setAdBusy(false);
    }
    loadLevel(nextMode);
  }, [result, save, game.level.id, pacer, cg, loadLevel]);

  // keyboard
  useEffect(() => {
    const onKey = (e) => {
      if (adBusy) return;
      const k = e.key;
      if (k === 'Escape') { if (panel) setPanel(null); else setGame((g) => ({ ...g, selected: null })); return; }
      if (panel) return;
      if (result) { if (k === 'Enter' || k === ' ') { e.preventDefault(); onNext(); } return; }
      setUsedKeys(true);
      if (k === 'ArrowRight' || k === 'ArrowLeft') { e.preventDefault(); setGame((g) => moveCursor(g, k === 'ArrowRight' ? 1 : -1)); return; }
      if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); return; }
      if (k === 'Enter' || k === ' ') { e.preventDefault(); onTap(game.cursor); return; }
      if (/^[0-9]$/.test(k)) { onTap(k === '0' ? 9 : Number(k) - 1); return; }
      const lower = k.toLowerCase();
      if (lower === 'u' || lower === 'z') doUndo();
      else if (lower === 'h') doHint();
      else if (lower === 'r') doRestart();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [adBusy, panel, result, game.cursor, onTap, onNext, doUndo, doHint, doRestart]);

  const style = THEME_STYLE[save.theme] || THEME_STYLE.tide;
  const cssVars = { '--bg': style.bg, '--glass': style.glass, '--rim': style.rim, '--accent': style.accent, '--text': style.text, '--panel': style.panel };
  const isDaily = mode.kind === 'daily';
  const sceneIndex = sceneIndexFor(mode.kind, game.level.id, dailyIndex(today, data.daily.length));
  const chapter = isDaily ? null : chapterOf(game.level.id);
  const best = isDaily ? null : save.best[game.level.id];
  const goalsReady = claimableGoals(save).length + (save.daily.date === today ? 0 : 1);
  const fresh = newThemes(save).length;
  const wait = Math.ceil(pacer.rewardedWaitMs() / 1000);
  const liveStars = starsFor(Math.max(game.moves, 1), game.level.par, { extraTube: game.extraTube });
  const showStuck = game.stuck && !result;
  const offerVialOnStuck = showStuck && !game.extraTube && !stuckOffered;
  const coaching = !save.tutorialDone && !isDaily && game.level.id === 1 && game.moves === 0 && game.level.solution;
  const [solFrom, solTo] = coaching ? game.level.solution[0] : [];
  const coachHighlight = coaching ? [game.selected === solFrom ? solTo : solFrom] : [];

  return (
    <div className={`vt-app theme-${save.theme}`} style={cssVars} data-paused={adBusy ? 'true' : 'false'} data-testid="vialtide">
      <SceneBackdrop index={sceneIndex} preloadNext={!isDaily} />
      <header className="vt-top">
        <div className="vt-title">
          <div className="vt-title-row">
            <h1 data-testid="level-title">{isDaily ? t('daily') : t('level', { n: game.level.id })}</h1>
            <span className="vt-chapter" data-testid="chapter">
              {isDaily ? t(`scene_${SCENES[sceneIndex].id}`) : t('chapter', { n: chapter, name: t(`scene_${SCENES[sceneIndex].id}`) })}
            </span>
          </div>
          <span className="vt-sub" data-testid="moves">
            {t('moves', { n: game.moves })} · {t('par', { n: game.level.par })}{best !== undefined && best !== null ? ` · ${t('best', { n: best })}` : ''}
          </span>
        </div>
        <Stars n={game.moves ? liveStars : 3} size={15} />
        <nav className="vt-nav">
          <IconBtn label={t('goals')} badge={goalsReady || undefined} onClick={() => setPanel('goals')} testId="open-goals" />
          <IconBtn label={t('levels')} onClick={() => setPanel('levels')} testId="open-levels" />
          <IconBtn label={t('themes')} badge={fresh || undefined} onClick={() => { setPanel('themes'); setSave(markThemesSeen); }} testId="open-themes" />
          <IconBtn label={`${t('sound')}: ${soundOn ? t('on') : t('off')}`} onClick={() => setSoundOn((v) => !v)} testId="toggle-sound" />
        </nav>
      </header>

      <main className="vt-stage">
        <Coach save={save} setSave={setSave} game={game} isDaily={isDaily} t={t} />
        <div className="vt-board-area">
          <Board game={game} onTap={onTap} showCursor={usedKeys} highlight={coachHighlight} />
        </div>
        {showStuck && (
          <div className="vt-banner" role="status" data-testid="stuck">
            <strong>{t('stuck')}</strong>
            <span>{t('stuckBody')}</span>
            <div className="vt-row">
              <IconBtn label={t('undo')} onClick={doUndo} disabled={!game.history.length} />
              <IconBtn label={t('restart')} onClick={doRestart} />
              {offerVialOnStuck && (
                <IconBtn ad label={wait ? t('adCooldown', { n: wait }) : t('addVial')} disabled={wait > 0} onClick={() => { setStuckOffered(true); doVial(); }} />
              )}
            </div>
          </div>
        )}
        {offer && (
          <div className="vt-banner" role="status" data-testid="offer">
            <strong>{offer === 'hint' ? t('outOfHints') : t('outOfUndos')}</strong>
            <div className="vt-row">
              <IconBtn
                ad
                primary
                testId="offer-watch"
                disabled={wait > 0}
                label={wait ? t('adCooldown', { n: wait }) : `${t('watchAd')}: ${offer === 'hint' ? t('adHint', { n: REWARD_HINTS }) : t('adUndo', { n: REWARD_UNDOS })}`}
                onClick={() => runRewarded(offer === 'hint'
                  ? () => setSave((s) => ({ ...s, hints: s.hints + REWARD_HINTS }))
                  : () => setGame((g) => addUndos(g, REWARD_UNDOS)))}
              />
              <IconBtn label={t('close')} onClick={() => setOffer(null)} />
            </div>
          </div>
        )}
        {toast && <div className="vt-toast" role="status" data-testid="toast">{toast}</div>}
      </main>

      <footer className="vt-bottom">
        <IconBtn label={t('undo')} badge={game.undosLeft} onClick={doUndo} disabled={!game.history.length || game.won} testId="undo" />
        <IconBtn label={t('hint')} badge={save.hints} onClick={doHint} disabled={game.won} testId="hint" />
        <IconBtn ad label={game.extraTube ? t('addVial') : (wait ? t('adCooldown', { n: wait }) : t('addVial'))} onClick={doVial} disabled={game.extraTube || game.won || wait > 0} testId="add-vial" />
        <IconBtn label={t('restart')} onClick={doRestart} testId="restart" />
        <span className="vt-keys">{t('keys')}</span>
      </footer>

      {result && <Fireworks key={`fw-${game.level.id}-${result.moves}`} />}
      {result && (
        <div className="vt-scrim">
          <section className="vt-sheet vt-win" role="dialog" aria-modal="true" data-testid="win">
            <h2>{result.daily ? t('dailyCleared') : t('cleared')}</h2>
            <Stars n={result.stars} size={40} />
            <p>{t('moves', { n: result.moves })} · {t('par', { n: result.par })}{result.newBest ? ` · ${t('newBest')}` : ''}</p>
            {result.unlocked && result.unlocked.map((id) => (
              <p key={id} className="vt-unlock">{t('themeUnlocked', { name: t(`theme_${id}`) })}</p>
            ))}
            <ProgressSummary save={save} levelCount={LEVELS.length} t={t} />
            <div className="vt-row">
              <IconBtn primary label={t('next')} onClick={onNext} testId="next" disabled={!result.daily && game.level.id >= LEVELS.length} />
              <IconBtn label={t('replay')} onClick={doRestart} testId="replay" />
              <IconBtn label={t('levels')} onClick={() => { setResult(null); setPanel('levels'); }} />
            </div>
          </section>
        </div>
      )}

      {panel === 'levels' && (
        <LevelsPanel save={save} levels={LEVELS} current={isDaily ? null : game.level.id} t={t}
          onPick={(id) => loadLevel({ kind: 'campaign', id })} onClose={() => setPanel(null)} />
      )}
      {panel === 'themes' && (
        <ThemesPanel save={save} t={t} onUse={(id) => setSave((s) => ({ ...s, theme: id }))} onClose={() => setPanel(null)} />
      )}
      {panel === 'goals' && (
        <GoalsPanel save={save} today={today} t={t}
          onClaim={(id) => setSave((s) => claimGoal(s, id))}
          onDaily={() => loadLevel({ kind: 'daily' })}
          onClose={() => setPanel(null)} />
      )}
    </div>
  );
}
