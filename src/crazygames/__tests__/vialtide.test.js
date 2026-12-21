import data from '../levels.json';
import { applyMove, canMove, initialState, isSolved, generateLevel, createRng } from '../engine';
import { solve, getHint } from '../solver';
import {
  starsFor, defaultSave, parseSave, touchStreak, recordLevel, unlockedThemes, totalStars,
  ensureGoals, dailyIndex, START_HINTS,
} from '../progress';
import { startGame, tapTube, undo, addVial, canUndo } from '../game';
import { createAdPacer, MIDGAME_GAP_MS, REWARDED_GAP_MS } from '../ads';
import { makeT, STRING_KEYS } from '../i18n';

const replay = (level) => level.solution.reduce((state, [from, to]) => {
  expect(canMove(state, from, to)).toBe(true);
  return applyMove(level, state, { from, to });
}, initialState(level));

describe('level set', () => {
  test('has 200 campaign levels and 60 daily levels', () => {
    expect(data.levels).toHaveLength(200);
    expect(data.daily).toHaveLength(60);
  });

  test.each([...data.levels, ...data.daily].map((l) => [l.id, l]))(
    'level %s: stored solution solves it in par moves',
    (_, level) => {
      expect(level.solution).toHaveLength(level.par);
      expect(isSolved(replay(level))).toBe(true);
    },
  );

  test('10-level average of par rises steadily (dips under 2 moves)', () => {
    const pars = data.levels.map((l) => l.par);
    const avg = pars.map((_, i) => {
      const w = pars.slice(Math.max(0, i - 9), i + 1);
      return w.reduce((a, b) => a + b, 0) / w.length;
    });
    avg.slice(1).forEach((a, i) => expect(avg[i] - a).toBeLessThanOrEqual(2));
    expect(pars[199]).toBeGreaterThan(pars[0] * 5);
  });

  test('frost appears in the campaign', () => {
    expect(data.levels.some((l) => l.ice.length > 0)).toBe(true);
  });
});

describe('engine: frost vials', () => {
  const level = { tubes: ['aaab', 'bbba', '', ''], ice: [{ tube: 3, need: 1 }] };

  test('a frozen vial can neither give nor take', () => {
    const state = initialState(level);
    expect(state.frozen).toEqual([3]);
    expect(canMove(state, 0, 3)).toBe(false);
    expect(canMove(state, 0, 2)).toBe(true);
  });

  test('a vial thaws once enough vials are complete', () => {
    let state = initialState(level);
    state = applyMove(level, state, { from: 0, to: 2 }); // aaa | bbba | b
    state = applyMove(level, state, { from: 1, to: 0 }); // aaaa complete
    expect(state.frozen).toEqual([]);
  });

  test('generated levels are deterministic for a seed', () => {
    const a = generateLevel({ colors: 4, empty: 2 }, createRng(42));
    const b = generateLevel({ colors: 4, empty: 2 }, createRng(42));
    expect(a).toEqual(b);
  });
});

describe('solver', () => {
  test('finds the optimal move count for level 1', () => {
    const level = data.levels[0];
    const result = solve(level, initialState(level));
    expect(result.status).toBe('solved');
    expect(result.moves).toHaveLength(level.par);
  });

  test('hint is a legal move from the current state', () => {
    const level = data.levels[4];
    const state = initialState(level);
    const hint = getHint(level, state);
    expect(hint.status).toBe('move');
    expect(canMove(state, hint.move.from, hint.move.to)).toBe(true);
  });
});

describe('progress', () => {
  test('star thresholds and extra-vial cap', () => {
    expect(starsFor(10, 10)).toBe(3);
    expect(starsFor(12, 10)).toBe(3);
    expect(starsFor(13, 10)).toBe(2);
    expect(starsFor(15, 10)).toBe(2);
    expect(starsFor(16, 10)).toBe(1);
    expect(starsFor(10, 10, { extraTube: true })).toBe(2);
  });

  test('corrupt saves fall back to defaults', () => {
    expect(parseSave('not json')).toEqual(defaultSave());
    expect(parseSave(null)).toEqual(defaultSave());
  });

  test('login streak continues, resets, and grants one hint per day', () => {
    const first = touchStreak(defaultSave(), '2026-12-20');
    expect(first.rewarded).toBe(1);
    expect(first.save.hints).toBe(START_HINTS + 1);
    const again = touchStreak(first.save, '2026-12-20');
    expect(again.rewarded).toBe(0);
    const next = touchStreak(first.save, '2026-12-21');
    expect(next.save.streak.count).toBe(2);
    const broken = touchStreak(next.save, '2026-12-25');
    expect(broken.save.streak.count).toBe(1);
    expect(broken.save.streak.best).toBe(2);
  });

  test('recording a level unlocks the next and keeps the best stars', () => {
    const level = data.levels[0];
    const { save, stars } = recordLevel(defaultSave(), level, level.par, { levelCount: 200 });
    expect(stars).toBe(3);
    expect(save.unlocked).toBe(2);
    expect(totalStars(save)).toBe(3);
    const { save: worse } = recordLevel(save, level, level.par * 3, { levelCount: 200 });
    expect(totalStars(worse)).toBe(3);
  });

  test('themes unlock by stars and by streak', () => {
    const base = defaultSave();
    expect(unlockedThemes(base)).toEqual(['tide']);
    const stars = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i + 1, 3]));
    expect(unlockedThemes({ ...base, stars })).toContain('ember');
    expect(unlockedThemes({ ...base, streak: { count: 3, best: 3, last: null } })).toContain('dusk');
  });

  test('three daily goals per day and a stable daily level index', () => {
    const save = ensureGoals(defaultSave(), '2026-12-22');
    expect(save.goals.ids).toHaveLength(3);
    const i = dailyIndex('2026-12-22', 60);
    expect(i).toBeGreaterThanOrEqual(0);
    expect(i).toBeLessThan(60);
    expect(dailyIndex('2026-12-22', 60)).toBe(i);
  });
});

describe('game', () => {
  test('tap to pick then tap to drop, undo restores', () => {
    const level = data.levels[0];
    const [from, to] = level.solution[0];
    let game = startGame(level);
    game = tapTube(game, from);
    expect(game.selected).toBe(from);
    game = tapTube(game, to);
    expect(game.moves).toBe(1);
    expect(canUndo(game)).toBe(true);
    const undone = undo(game);
    expect(undone.state.tubes).toEqual(level.tubes);
    expect(undone.undosLeft).toBe(game.undosLeft - 1);
  });

  test('extra vial is added once per attempt', () => {
    const game = addVial(startGame(data.levels[0]));
    expect(game.state.tubes).toHaveLength(data.levels[0].tubes.length + 1);
    expect(addVial(game)).toBe(game);
  });

  test('solving through taps wins the level', () => {
    const level = data.levels[1];
    const game = level.solution.reduce((g, [from, to]) => tapTube(tapTube(g, from), to), startGame(level));
    expect(game.won).toBe(true);
    expect(game.moves).toBe(level.par);
  });
});

describe('ad pacing', () => {
  test('midgame every 3 clears, at most once per 3 minutes', () => {
    let t = 0;
    const pacer = createAdPacer(() => t);
    pacer.noteClear(); pacer.noteClear();
    expect(pacer.midgameDue()).toBe(false);
    pacer.noteClear();
    expect(pacer.midgameDue()).toBe(true);
    pacer.noteMidgame();
    pacer.noteClear(); pacer.noteClear(); pacer.noteClear();
    t = MIDGAME_GAP_MS - 1;
    expect(pacer.midgameDue()).toBe(false);
    t = MIDGAME_GAP_MS;
    expect(pacer.midgameDue()).toBe(true);
  });

  test('rewarded ads are never back to back', () => {
    let t = 1_000_000;
    const pacer = createAdPacer(() => t);
    expect(pacer.rewardedWaitMs()).toBe(0);
    pacer.noteRewarded();
    expect(pacer.rewardedWaitMs()).toBe(REWARDED_GAP_MS);
    t += REWARDED_GAP_MS;
    expect(pacer.rewardedWaitMs()).toBe(0);
  });
});

describe('i18n', () => {
  test('every string has English and Chinese and falls back to English', () => {
    const en = makeT('en');
    const zh = makeT('zh');
    STRING_KEYS.forEach((k) => {
      expect(en(k)).not.toBe('');
      expect(zh(k)).not.toBe('');
    });
    expect(en('level', { n: 4 })).toBe('Level 4');
  });
});

describe('ocean scenes', () => {
  const { SCENES, chapterOf, sceneIndexFor } = require('../scenes');

  test('ten chapters of 20 levels each cover the 200-level campaign', () => {
    expect(SCENES).toHaveLength(10);
    expect(chapterOf(1)).toBe(1);
    expect(chapterOf(20)).toBe(1);
    expect(chapterOf(21)).toBe(2);
    expect(chapterOf(200)).toBe(10);
    expect(sceneIndexFor('campaign', 41, 0)).toBe(2);
  });

  test('daily mode picks a scene from the daily pool index', () => {
    expect(sceneIndexFor('daily', 1, 13)).toBe(3);
  });

  test('every scene has an English and Chinese name', () => {
    const en = makeT('en');
    const zh = makeT('zh');
    SCENES.forEach(({ id }) => {
      expect(en(`scene_${id}`)).not.toBe(`scene_${id}`);
      expect(zh(`scene_${id}`)).not.toBe(en(`scene_${id}`));
    });
  });
});

describe('pour feel', () => {
  const { arcKeyframes, arcDuration } = require('../Board');
  const { makeBurst, stepSparks } = require('../Fireworks');

  test('pour arc rises above both vials and lands on the target', () => {
    const frames = arcKeyframes({ x: 100, y: 200 }, { x: 300, y: 260 }, 40);
    expect(frames).toHaveLength(3);
    expect(frames[2].transform).toBe('translate3d(280px, 240px, 0)');
    const apexY = Number(frames[1].transform.match(/, (-?[\d.]+)px, 0\)/)[1]) + 20;
    expect(apexY).toBeLessThan(200);
  });

  test('arc duration is time based and capped', () => {
    expect(arcDuration(0)).toBe(240);
    expect(arcDuration(10000)).toBe(arcDuration(640));
  });

  test('fireworks advance by elapsed seconds, not frames', () => {
    const burst = makeBurst(0, 0, 0, '#fff', () => 0.5);
    const oneStep = stepSparks(burst, 0.02, 0.02);
    const twoSteps = stepSparks(stepSparks(burst, 0.01, 0.01), 0.01, 0.02);
    expect(oneStep[0].x).toBeCloseTo(twoSteps[0].x, 0);
    expect(stepSparks(burst, 0.01, 5)).toHaveLength(0);
  });
});
