/**
 * 大廳帳號實測的固定位置：測試大廳（fakeLobby.mjs）、本機服務端（server/dev/localServer.mjs）、遊戲頁。
 * 大廳 cookie 不帶 Domain，遊戲頁也要開在 localhost 才會送出。
 * 登入頁與 SDK 讀 game-lobby 的 public/，位置由 LOBBY_PUBLIC 指定。
 */
export const LOBBY_PORT = 8799;
export const LOBBY_ORIGIN = `http://localhost:${LOBBY_PORT}`;
export const LOBBY_PUBLIC = process.env.LOBBY_PUBLIC || 'C:/Users/user/workspace/game-lobby/public';
export const FAKE_LOBBY_DB = 'node_modules/.cache/lobby-ui/fake-lobby.sqlite';
export const API_PORT = 8793;
export const API_ORIGIN = `http://localhost:${API_PORT}`;
export const GAME_PORT = 3174;
export const GAME_ORIGIN = `http://localhost:${GAME_PORT}`;
export const GAME_BASE = `${GAME_ORIGIN}/ball-sort-puzzle/`;
export const SCREENSHOT_DIR = 'docs/screenshots/lobby-sso';
