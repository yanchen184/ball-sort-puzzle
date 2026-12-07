/**
 * 大廳帳號實測的固定位置：測試大廳（fakeLobby.mjs）、本機服務端（server/dev/localServer.mjs）、遊戲頁。
 * 大廳 cookie 不帶 Domain，遊戲頁也要開在 localhost 才會送出。
 * 三個 port 可用 LOBBY_UI_LOBBY_PORT、LOBBY_UI_API_PORT、LOBBY_UI_GAME_PORT 覆寫。
 * 登入頁與 SDK 預設讀 lobby-ad2d1fa/public（game-lobby main ad2d1fa 的檔案），可用 LOBBY_PUBLIC 換成別的目錄。
 */
export const LOBBY_PORT = Number(process.env.LOBBY_UI_LOBBY_PORT || 8849);
export const LOBBY_ORIGIN = `http://localhost:${LOBBY_PORT}`;
export const LOBBY_PUBLIC = process.env.LOBBY_PUBLIC || 'tests/lobby/lobby-ad2d1fa/public';
export const FAKE_LOBBY_DB = 'node_modules/.cache/lobby-ui/fake-lobby.sqlite';
export const API_PORT = Number(process.env.LOBBY_UI_API_PORT || 8843);
export const API_ORIGIN = `http://localhost:${API_PORT}`;
export const GAME_PORT = Number(process.env.LOBBY_UI_GAME_PORT || 3184);
export const GAME_ORIGIN = `http://localhost:${GAME_PORT}`;
export const GAME_BASE = `${GAME_ORIGIN}/ball-sort-puzzle/`;
export const SCREENSHOT_DIR = 'docs/screenshots/lobby-sso';
