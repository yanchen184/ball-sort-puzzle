/**
 * 錄影共用：頁面疊層（示意游標、點擊漣漪）、帳號欄位遮蓋、遮蓋檢查、字幕時間軸。
 * 字幕不畫在頁面上，只記進 events，剪輯時燒在畫面下方的字幕帶，避免蓋住遊戲按鈕與狀態列。
 */
import { readFileSync } from 'node:fs';

export const LOBBY = 'https://game.yanchen.app';
export const GAME = 'https://ballsort.yanchen.app/';

export function loadAccount(path, key = 'a') {
  const account = JSON.parse(readFileSync(path, 'utf8'))[key];
  if (!account?.email || !account?.password) throw new Error(`帳號檔缺 ${key}`);
  return account;
}

const MASKED = [
  '#account-name',
  '#account-button',
  'input[name=email]',
  'input[name=name]',
  'input[name=password]',
  '[data-testid=lobby-player-name]',
];

const overlayScript = (masked) => {
  const css = `
    ${masked.join(',')} { color: transparent !important; text-shadow: none !important;
      -webkit-text-fill-color: transparent !important; caret-color: transparent !important;
      background-image: repeating-linear-gradient(135deg,#8b8f98 0 6px,#a4a8b0 6px 12px) !important; }
    #vdd-cursor { position: fixed; left: 0; top: 0; width: 26px; height: 26px; margin: -4px 0 0 -4px;
      z-index: 2147483647; pointer-events: none; transition: transform .55s cubic-bezier(.3,.7,.3,1); }
    .vdd-ripple { position: fixed; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%;
      border: 3px solid #ff3b30; z-index: 2147483647; pointer-events: none; animation: vdd-r .6s ease-out forwards; }
    @keyframes vdd-r { from { transform: scale(.3); opacity: 1 } to { transform: scale(1.4); opacity: 0 } }`;
  const install = () => {
    if (document.getElementById('vdd-style')) return;
    const style = document.createElement('style');
    style.id = 'vdd-style';
    style.textContent = css;
    document.head.appendChild(style);
    const cursor = document.createElement('div');
    cursor.id = 'vdd-cursor';
    cursor.innerHTML = '<svg viewBox="0 0 26 26" width="26" height="26"><path d="M3 2l18 10-8 2-4 8z" fill="#ff3b30" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>';
    const last = window.sessionStorage.getItem('vdd-cursor') || '640,360';
    cursor.style.transform = `translate(${last.split(',')[0]}px,${last.split(',')[1]}px)`;
    document.body.appendChild(cursor);
  };
  window.__vddMove = (x, y) => {
    install();
    document.getElementById('vdd-cursor').style.transform = `translate(${x}px,${y}px)`;
    try { window.sessionStorage.setItem('vdd-cursor', `${x},${y}`); } catch { /* 無痕或停用時略過 */ }
  };
  window.__vddRipple = (x, y) => {
    const ring = document.createElement('div');
    ring.className = 'vdd-ripple';
    ring.style.left = `${x}px`;
    ring.style.top = `${y}px`;
    document.body.appendChild(ring);
    setTimeout(() => ring.remove(), 700);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
};

export async function prepareContext(context) {
  await context.addInitScript(overlayScript, MASKED);
}

/** 建立帶時間軸的操作器；t 以該頁錄影開始（建立頁面）為 0。 */
export function director(page, events, label) {
  const t0 = Date.now();
  const at = () => (Date.now() - t0) / 1000;
  const log = (type, detail = {}) => events.push({ page: label, t: Number(at().toFixed(3)), type, ...detail });
  return {
    page,
    at,
    log,
    caption(text, sub) {
      log('caption', { text: text ?? '', sub: sub ?? '' });
    },
    async click(locator, name, { dwell = 650 } = {}) {
      await locator.scrollIntoViewIfNeeded();
      const box = await locator.boundingBox();
      if (!box) throw new Error(`${name} 不在畫面上`);
      const inView = await locator.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return r.top >= 0 && r.left >= 0 && r.bottom <= window.innerHeight && r.right <= window.innerWidth;
      });
      const x = Math.round(box.x + box.width / 2);
      const y = Math.round(box.y + box.height / 2);
      await page.evaluate(([px, py]) => window.__vddMove?.(px, py), [x, y]);
      await page.waitForTimeout(dwell);
      await page.evaluate(([px, py]) => window.__vddRipple?.(px, py), [x, y]);
      log('click', { name, inView, x, y });
      await locator.click();
    },
    pause: (ms) => page.waitForTimeout(ms),
  };
}

/** 回傳畫面上仍看得到帳號字串的元素（遮蓋失效）。 */
export async function findLeaks(page, secrets) {
  return page.evaluate((needles) => {
    const leaks = [];
    const visible = (el) => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return s.visibility !== 'hidden' && s.display !== 'none' && r.width > 0 && r.height > 0
        && s.color !== 'rgba(0, 0, 0, 0)' && s.webkitTextFillColor !== 'rgba(0, 0, 0, 0)';
    };
    for (const el of document.querySelectorAll('body *')) {
      const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('');
      const value = el.value ?? '';
      const hit = needles.find((needle) => own.includes(needle) || String(value).includes(needle));
      if (hit && visible(el)) leaks.push(el.tagName + (el.id ? `#${el.id}` : '') + (el.dataset.testid ? `[${el.dataset.testid}]` : ''));
    }
    return leaks;
  }, secrets);
}
