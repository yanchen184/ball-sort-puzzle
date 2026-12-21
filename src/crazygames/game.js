/**
 * Play-session state for one level attempt: board, orb identities for animation, undo
 * history, selection and keyboard cursor. Pure reducer, no React.
 */
import { initialState, canMove, applyMove, isSolved, isDeadEnd, completedCount } from './engine';
import { FREE_UNDOS } from './progress';

const orbIds = (tubes) => {
  let next = 0;
  return tubes.map((t) => t.split('').map(() => { next += 1; return next; }));
};

/** @param {import('./engine').Level & { id: number|string, par: number }} level */
export const startGame = (level, { undos = FREE_UNDOS } = {}) => {
  const state = initialState(level);
  return {
    level,
    state,
    ids: orbIds(state.tubes),
    history: [],
    moves: 0,
    undosLeft: undos,
    extraTube: false,
    selected: null,
    cursor: 0,
    hint: null,
    won: false,
    stuck: false,
    lastEvent: null,
  };
};

const moveIds = (ids, from, to) => {
  const orb = ids[from][ids[from].length - 1];
  return ids.map((t, i) => {
    if (i === from) return t.slice(0, -1);
    if (i === to) return [...t, orb];
    return t;
  });
};

const doMove = (game, from, to) => {
  const state = applyMove(game.level, game.state, { from, to });
  const won = isSolved(state);
  const completedBefore = completedCount(game.state.tubes);
  const thawed = state.frozen.length < game.state.frozen.length;
  const completed = completedCount(state.tubes) > completedBefore;
  let lastEvent = 'drop';
  if (won) lastEvent = 'win';
  else if (thawed) lastEvent = 'thaw';
  else if (completed) lastEvent = 'vial';
  return {
    ...game,
    history: [...game.history, { state: game.state, ids: game.ids, moves: game.moves }],
    state,
    ids: moveIds(game.ids, from, to),
    moves: game.moves + 1,
    selected: null,
    hint: null,
    won,
    stuck: !won && isDeadEnd(state),
    lastEvent,
  };
};

export const tapTube = (game, index) => {
  if (game.won || index < 0 || index >= game.state.tubes.length) return game;
  const base = { ...game, cursor: index };
  if (game.selected === null) {
    const tube = game.state.tubes[index];
    if (!tube.length || game.state.frozen.includes(index)) return { ...base, lastEvent: 'bad' };
    return { ...base, selected: index, lastEvent: 'pick' };
  }
  if (game.selected === index) return { ...base, selected: null, lastEvent: null };
  if (canMove(game.state, game.selected, index)) return doMove(base, game.selected, index);
  const tube = game.state.tubes[index];
  if (tube.length && !game.state.frozen.includes(index)) return { ...base, selected: index, lastEvent: 'pick' };
  return { ...base, lastEvent: 'bad' };
};

export const canUndo = (game) => game.history.length > 0 && game.undosLeft > 0 && !game.won;

export const undo = (game) => {
  if (!canUndo(game)) return game;
  const prev = game.history[game.history.length - 1];
  return {
    ...game,
    ...prev,
    history: game.history.slice(0, -1),
    undosLeft: game.undosLeft - 1,
    selected: null,
    hint: null,
    stuck: false,
    lastEvent: 'drop',
  };
};

export const addUndos = (game, n) => ({ ...game, undosLeft: game.undosLeft + n });

/** Adds one empty vial (rewarded ad). Only once per attempt. */
export const addVial = (game) => {
  if (game.extraTube || game.won) return game;
  const level = { ...game.level, tubes: [...game.level.tubes, ''] };
  return {
    ...game,
    level,
    state: { ...game.state, tubes: [...game.state.tubes, ''] },
    ids: [...game.ids, []],
    history: game.history.map((h) => ({ ...h, state: { ...h.state, tubes: [...h.state.tubes, ''] }, ids: [...h.ids, []] })),
    extraTube: true,
    stuck: false,
    selected: null,
    hint: null,
  };
};

export const showHint = (game, move) => ({ ...game, hint: move, selected: null });

export const moveCursor = (game, delta) => {
  const n = game.state.tubes.length;
  return { ...game, cursor: (game.cursor + delta + n) % n };
};
