/**
 * 難度設定：本機遊戲與大廳帳號服務端共用，盤面大小只由這裡決定。
 */
export const DIFFICULTY_LEVELS = {
  BEGINNER: { tubes: 7, colors: 4, emptyTubes: 3 },
  EASY: { tubes: 9, colors: 6, emptyTubes: 3 },
  MEDIUM: { tubes: 11, colors: 8, emptyTubes: 3 },
  HARD: { tubes: 13, colors: 10, emptyTubes: 3 },
  EXPERT: { tubes: 14, colors: 11, emptyTubes: 3 },
  MASTER: { tubes: 15, colors: 12, emptyTubes: 3 },
  INSANE: { tubes: 16, colors: 13, emptyTubes: 3 },
  NIGHTMARE: { tubes: 18, colors: 15, emptyTubes: 3 },
};

export const DIFFICULTY_NAMES = {
  BEGINNER: '入門',
  EASY: '簡單',
  MEDIUM: '中等',
  HARD: '困難',
  EXPERT: '專家',
  MASTER: '大師',
  INSANE: '瘋狂',
  NIGHTMARE: '噩夢',
};

export const DEFAULT_DIFFICULTY = 'EASY';
export const BALLS_PER_TUBE = 4;

export const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
};
