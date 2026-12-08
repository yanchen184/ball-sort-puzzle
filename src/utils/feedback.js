import { BALLS_PER_TUBE } from './difficulty';

/** 不合法移動的原因（呼叫前已確認 canMove 為 false 且來源非空）。 */
export const rejectReason = (tubes, to) =>
  tubes[to].length >= BALLS_PER_TUBE
    ? '那管已經滿了'
    : '顏色不同：只能疊在同色球上，或倒進空管';

/**
 * 把 getHint 的結果轉成狀態列文字與要標示的管。
 * @param {ReturnType<import('./solver').getHint>} hint
 * @returns {{ text: string, tone: 'hint'|'warn', move: {from:number,to:number}|null }}
 */
export const describeHint = (hint) => {
  if (hint.status === 'move') {
    return {
      text: `提示：把第 ${hint.move.from + 1} 管倒到第 ${hint.move.to + 1} 管（照提示還要 ${hint.remaining} 步）`,
      tone: 'hint',
      move: hint.move,
    };
  }
  if (hint.status === 'guess') {
    return {
      text: `提示：試試把第 ${hint.move.from + 1} 管倒到第 ${hint.move.to + 1} 管`,
      tone: 'hint',
      move: hint.move,
    };
  }
  if (hint.status === 'solved') return { text: '已經完成了', tone: 'hint', move: null };
  return { text: '這盤已經解不開了：請復原幾步，或重玩本題', tone: 'warn', move: null };
};
