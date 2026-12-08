# lobby-account

## Purpose

用遊戲王大廳帳號玩倒球：盤面、步數與戰績由 `ball-sort-api` 服務端決定並保存，名稱固定為大廳暱稱。本機模式不受影響。設定與部署缺口見 `docs/lobby-sso.md`。

## Requirements

### Requirement: 只在設定服務端時出現
前端 SHALL 只在建置時設定 `REACT_APP_BALLSORT_API` 時顯示「本機遊戲／大廳帳號」切換，且預設為大廳帳號；網址是 `#local` 時顯示本機遊戲。大廳卡片連到 `https://ballsort.yanchen.app/`，進來就是大廳帳號模式。

#### Scenario: 未設定服務端
- **WHEN** 建置時沒有 `REACT_APP_BALLSORT_API`
- **THEN** 只有本機遊戲，沒有模式切換

#### Scenario: 預設大廳帳號模式（LOBBY-1）
- **WHEN** 有設定服務端，開啟遊戲頁且網址不是 `#local`
- **THEN** 顯示大廳帳號模式；按「本機遊戲」後網址變成 `#local`，顯示本機遊戲

### Requirement: 登入與名稱
大廳帳號模式 SHALL 透過大廳 SDK 取得登入狀態；未登入時導向大廳登入。登入後玩家名稱 SHALL 唯讀且來自大廳。

#### Scenario: 未登入（LOBBY-2）
- **WHEN** 未登入大廳時切到大廳帳號
- **THEN** 顯示「登入遊戲王大廳」按鈕，不呼叫倒球 API

#### Scenario: 登入後（LOBBY-3）
- **WHEN** 在大廳註冊或登入後回到倒球
- **THEN** 名稱欄顯示大廳暱稱且唯讀，並顯示局數、完成局數與目前難度最佳紀錄

### Requirement: 服務端驗票
服務端 SHALL 對每個請求驗證大廳票證的 ES256 簽章、簽發者、`aud=ball-sort`、期限與 `jti`，帳號只取自票證。同一帳號用過的 `jti` SHALL 記到該票 `exp` 加 30 秒為止，期間重送一律拒絕。帶了不在白名單的瀏覽器來源 SHALL 回 403。

#### Scenario: 錯票（LOBBY-7）
- **WHEN** 沒帶票、亂碼、竄改簽章、過期、其他遊戲（`aud=reversi`）或簽發者不符
- **THEN** 回 401，不讀寫任何帳號資料

#### Scenario: 畫面上的錯票（LOBBY-8）
- **WHEN** 前端送出的票被竄改
- **THEN** 顯示「連不上大廳」卡片，原因「票證簽章無效」在「重新連線」按鈕上方；重新連線後恢復登入

#### Scenario: 票證只能用一次（LOBBY-10）
- **WHEN** 同一張有效票證第二次送到服務端，或票證缺少 `jti`
- **THEN** 回 401「票證已使用過」或「票證缺少一次性編號」，不讀寫任何帳號資料；第一次使用時就算請求回 4xx，這張票也已用掉

#### Scenario: 冒名
- **WHEN** 請求另外帶了 `x-lobby-account` 標頭冒用別的帳號
- **THEN** 服務端忽略它，只用票證的帳號

### Requirement: 帳號隔離
每個大廳帳號 SHALL 有自己的盤面與戰績；拿別人的 `puzzleId` 操作 SHALL 回 409，且不影響對方。

#### Scenario: 用別人的盤面（LOBBY-4）
- **WHEN** 帳號 B 用帳號 A 目前盤面的 `puzzleId` 倒球或復原
- **THEN** 回 409「這局已不存在或已被取代」，A 的盤面與步數不變

### Requirement: 盤面與戰績
服務端 SHALL 決定開局、每一步、復原與完成判定。完成時局數與完成局數各加一並更新該難度最佳紀錄；前一局未完成就開新局時局數加一。重新整理或重新登入 SHALL 回到同一盤面，難度選單跟著目前盤面的難度。

#### Scenario: 重新整理（LOBBY-5）
- **WHEN** 開入門局走一步後重新整理
- **THEN** 回到同一盤面與步數，難度選單顯示入門

#### Scenario: 復原
- **WHEN** 走一步後按「復原一步」
- **THEN** 盤面回到上一步，步數減一

#### Scenario: 完成（LOBBY-6）
- **WHEN** 在畫面上把入門局倒完
- **THEN** 顯示「完成！」與步數、時間，戰績加一局完成一局並記入門最佳；之後再倒回 409「這局已經完成」

#### Scenario: 放棄
- **WHEN** 局還在玩時按「放棄並開新局」
- **THEN** 局數加一、完成局數不變，換成新盤面

#### Scenario: 不合法的一步
- **WHEN** 倒到已滿或顏色不同的管子
- **THEN** 回 400「這一步不能倒」，畫面顯示原因，盤面不變

### Requirement: 登出
登出 SHALL 清除大廳登入狀態並回到未登入畫面；重新登入後戰績與盤面仍在。登出前用過的票證 SHALL 不能再用。

#### Scenario: 登出（LOBBY-9）
- **WHEN** 按「登出大廳」
- **THEN** 回到未登入畫面，大廳不再簽新票；登出前用過的票重送回 401「票證已使用過」

#### Scenario: 重新登入
- **WHEN** 登出後再用同帳號登入
- **THEN** 戰績與目前盤面和登出前相同

### Requirement: 手機寬度
大廳帳號模式 SHALL 在 390px 寬的畫面不出現橫向捲動。

#### Scenario: 390px（LOBBY-11）
- **WHEN** 以 390×844 開啟未登入畫面與登入後的盤面
- **THEN** `scrollWidth` 不超過視窗寬度，可以從畫面倒球

### Requirement: 請求限制
服務端 SHALL 拒絕超過 1024 bytes 的請求內容（413）與不是 JSON 的內容（400）。

#### Scenario: 請求太大
- **WHEN** 開局請求的內容超過 1024 bytes
- **THEN** 回 413

## Evidence and limits

| 項目 | 證據 |
|---|---|
| 驗票、`jti` 一次性、隔離、戰績、CORS、請求限制 | `server/test/*.test.js`，`npm run test:server` 35 項通過 |
| 畫面行為（登入、名稱唯讀、難度跟隨盤面、選管、錯誤、登出） | `src/__tests__/LobbyPuzzle.test.js`；前端 jest 共 94 項通過（2026-12-08） |
| LOBBY-1 到 LOBBY-11 端對端 | `tests/lobby/roundtrip.ui.mjs`，`npm run test:lobby` 通過，CI 每個 PR 都跑；測試大廳的來源規則、遊戲清單、登入頁與 SDK 取自 game-lobby main ad2d1fa（`tests/lobby/lobby-ad2d1fa/`）；截圖與 `roundtrip.json` 在 `docs/screenshots/lobby-sso/` |
| 本機模式不受影響 | `npx playwright test` 33 項通過 |
| Worker 可打包 | `wrangler deploy --dry-run` 成功，綁定 `PLAYERS` Durable Object |
| 正式環境 | `tests/prod/acceptance.mjs`（2026-12-08）：從 `game.yanchen.app` 卡片「開始遊戲」進 `ballsort.yanchen.app`，大廳簽票送進 Cloudflare Worker／Durable Object，桌機 1440、手機 390 都通過登入、暱稱唯讀、完整一局入門、登出；截圖與 `acceptance.json` 在 `docs/screenshots/lobby-sso-prod/card/`（直接開遊戲網址的那輪在 `direct/`） |
| 未驗 | 過期票證只有單元測試；登出前領到但還沒用過的票，在 `exp` 前仍可用一次（大廳沒有撤銷清單） |
