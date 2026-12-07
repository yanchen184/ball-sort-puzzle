# 倒球接遊戲王大廳帳號

用遊戲王大廳帳號玩倒球：盤面、步數與戰績存在服務端，名稱固定為大廳暱稱。原本不登入的本機模式保留，網址 `#local`；正式版預設是大廳帳號模式。

```
倒球頁 ──(大廳 SDK)──> 大廳 /api/ticket?aud=ball-sort ──> 5 分鐘 ES256 票證
倒球頁 ──Bearer 票證──> ball-sort-api Worker（同一支 Worker 也放前端，ballsort.yanchen.app） ──(JWKS 驗票)──> PlayerStore（每帳號一個 Durable Object）
```

## 東西放哪

| 位置 | 內容 |
|---|---|
| `src/lobby/lobbyClient.js` | 載入大廳 SDK、取票、呼叫倒球 API、錯誤訊息 |
| `src/components/LobbyPuzzle.js` | 大廳帳號模式的畫面：登入、戰績、難度、盤面、復原、登出 |
| `server/src/lobbyTicket.js` | 驗票：簽章、`aud`、`iss`、期限、帳號格式、`jti` |
| `server/src/puzzle.js` | 開局、倒球、復原、完成判定、戰績 |
| `server/src/api.js` | 路由、來源白名單、CORS、請求大小上限、用過的 `jti` |
| `server/src/worker.js` | Cloudflare Worker 入口與 `PlayerStore` |
| `server/dev/localServer.mjs` | 本機跑同一份程式，資料放記憶體 |
| `server/test/` | 服務端單元測試（`npm run test:server`） |
| `tests/lobby/` | 測試用大廳、三台伺服器的 Playwright 設定、端對端實測 |
| `tests/lobby/lobby-ad2d1fa/` | game-lobby main ad2d1fa 的 `public/` 與 `src/cors.js`、`src/validate.js`、`src/games.json`，測試大廳直接載入 |

## API

全部要帶 `Authorization: Bearer <票證>`；回應都是 `{ player, stats, puzzle }`。每張票只能用一次，前端每個請求都向大廳取新票。

| 方法與路徑 | 內容 | 說明 |
|---|---|---|
| `GET /api/me` | — | 讀帳號、戰績、目前盤面 |
| `POST /api/puzzles` | `{ difficulty }` | 開新局；前一局還在玩時算一局未完成 |
| `POST /api/puzzles/current/moves` | `{ puzzleId, from, to }` | 倒一顆球；完成時記入戰績 |
| `POST /api/puzzles/current/undo` | `{ puzzleId }` | 復原一步 |

| 狀態碼 | 何時 |
|---|---|
| 401 | 沒帶票、票證格式不符、簽章無效、過期、`aud` 不是 `ball-sort`、`iss` 不符、缺 `jti`、票證已使用過 |
| 403 | 瀏覽器來源不在 `ALLOWED_ORIGINS` |
| 409 | `puzzleId` 不是自己目前這局（「這局已不存在或已被取代」），或這局已完成（「這局已經完成」） |
| 400 | 不合法的一步、難度不存在、JSON 錯誤 |
| 413 | 請求內容超過 1024 bytes |

## 設定對照

| 名稱 | 位置 | 本機實測 | 正式 |
|---|---|---|---|
| `REACT_APP_LOBBY_ORIGIN` | 前端建置環境變數，正式值在 `.env.production` | `http://localhost:8849` | `https://game.yanchen.app` |
| `REACT_APP_BALLSORT_API` | 前端建置環境變數，正式值在 `.env.production` | `http://localhost:8843` | `https://ballsort.yanchen.app` |
| `LOBBY_ORIGIN` | `server/wrangler.toml` `[vars]` | `http://localhost:8849` | `https://game.yanchen.app` |
| `ALLOWED_ORIGINS` | `server/wrangler.toml` `[vars]`，逗號分隔 | `http://localhost:3184` | `https://ballsort.yanchen.app` |

沒設 `REACT_APP_BALLSORT_API` 時不顯示模式切換，只有本機遊戲；設了之後頁首有「本機遊戲」（`#local`）與「大廳帳號」（`#lobby`）分頁，預設大廳帳號。`REACT_APP_LOBBY_ORIGIN` 沒設時用 `https://game.yanchen.app`。

## 本機實測

1. `npm ci`
2. `npx playwright install chromium`
3. `npm run test:lobby`

會同時開三台：測試大廳 8849（登入頁與 SDK 讀 `tests/lobby/lobby-ad2d1fa/public`，可用 `LOBBY_PUBLIC` 改）、倒球 API 8843、倒球頁 3184；port 可用 `LOBBY_UI_LOBBY_PORT`、`LOBBY_UI_API_PORT`、`LOBBY_UI_GAME_PORT` 改。截圖與 `roundtrip.json` 寫到 `docs/screenshots/lobby-sso/`。CI 每個 PR 都跑，截圖上傳成 `lobby-sso-evidence` artifact。

## 部署

| 項目 | 內容 |
|---|---|
| 網址 | `https://ballsort.yanchen.app`，大廳卡片連到 `https://ballsort.yanchen.app/`（預設即大廳帳號模式） |
| Worker | `ball-sort-api`：`/api/*` 走 Worker，其餘由 `build/` 靜態檔提供（`server/wrangler.toml` 的 `[assets]`） |
| 自動部署 | 推上 main 觸發 `.github/workflows/deploy.yml`：測試、建置、`wrangler deploy`，再確認 `/version.txt` 是這次的 commit、`/api/me` 不帶票回 401 |
| 祕密 | GitHub repo secrets `CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_ACCOUNT_ID` |
| 大廳登記 | game-lobby `src/games.json` 的 `ball-sort`：`url`、`origins: ["https://ballsort.yanchen.app"]` |

## 已知限制

- 登出前領到但還沒用過的票，在 `exp` 前仍可用一次；用過的票重送一律 401。完整撤銷要大廳提供撤銷清單。
- 瘋狂、噩夢難度設定為 14、16 色，實際產生的盤面只有 12 色（沿用本機模式的既有行為）。

## 正式環境驗收

`ENTRY=card PROD_EMAIL=<大廳帳號> PROD_NAME=<暱稱> node tests/prod/acceptance.mjs <截圖目錄>`：從 game.yanchen.app 卡片進遊戲，桌機 1440 與手機 390 各跑一次登入、暱稱唯讀、完整一局入門、登出。不給 `PROD_EMAIL` 就註冊新帳號（大廳每個 IP 每小時限 10 次註冊）；`ENTRY` 不給就直接開 `https://ballsort.yanchen.app/`。

2026-12-08 結果在 `docs/screenshots/lobby-sso-prod/card/`，全部通過；驗收帳號 `ballsort-prod-mxdignu2@example.test`（大廳沒有刪帳號 API，帳號保留）。

## 未驗

- 過期票證只有單元測試，端對端沒有等 5 分鐘。
