/**
 * 結算星等：以題庫參考步數（求解器解法步數）為基準。
 * 3 星：步數 ≤ 參考；2 星：≤ 參考 × 1.5（無條件進位）；其餘 1 星。沒有參考步數回傳 null。
 * @param {number} moves
 * @param {number|null|undefined} par
 * @returns {1|2|3|null}
 */
export const starsFor = (moves, par) => {
  if (!Number.isInteger(par) || par <= 0) return null;
  if (moves <= par) return 3;
  if (moves <= Math.ceil(par * 1.5)) return 2;
  return 1;
};
