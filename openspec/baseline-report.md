# 倒球遊戲現況基線

程式基準 `26b9d89`（v1.11.0），驗證日期 2026-12-05。產品程式碼沒有修改。

**查過的位置都沒有可用的線上版。目前程式可以建置並玩到結算，但簡單以外的難度無法接續進度。最後部署的 v2 一開就是空白頁，而且 main 沒有它的原始碼。**

## 2026-12-06 修正

已修正：非簡單難度接續（PLAY-G1）、存檔損壞時空白頁（PLAY-G2）、完成的局仍留在存檔（PLAY-G3）、Windows 預設 shell 無法建置、ESLint 警告、缺少圖示檔。內容見 `changes/archive/2026-12-06-fix-resume-save-and-build/`。

| 檢查 | 結果 |
|---|---|
| 自動測試 | ✅ 38 條通過；新增的 13 條中有 11 條在修正前的程式上失敗 |
| `CI=true npm run build`（Git Bash、Windows PowerShell） | ✅ `Compiled successfully.` |
| 瀏覽器：桌面 1280px，中等難度玩到一半、重新整理接續、完成 | ✅ 接續後難度、步數、盤面一致；完成後存檔已清除，重新整理不再詢問 |
| 瀏覽器：手機 375px 觸控，同上 | ✅ 同上，沒有橫向捲動 |
| 瀏覽器：存檔改成 `{bad` 後重新整理 | ✅ 不詢問接續，開簡單難度新局，沒有頁面錯誤 |

第二批修正：平紀錄顯示新記錄（PLAY-G4）、撤銷後提示過期（PLAY-G5）、窄螢幕高難度超出畫面。內容見 `changes/archive/2026-12-06-fix-narrow-layout-record-hint/`。

| 檢查 | 結果 |
|---|---|
| 單元測試 | ✅ 43 條通過；PLAY-17 的平手情形與 PLAY-18 在修正前的程式上失敗 |
| Playwright（`npm run test:e2e`，Chromium） | ✅ 4 條通過，修正前的程式上 4 條都失敗 |
| 瀏覽器：320、375、414px 寬，所有難度 | ✅ 頁寬等於畫面寬，管子都在畫面內；修正前 375px 寬時大師、瘋狂頁寬 413px，噩夢 459px |
| 瀏覽器：768、1280px 寬 | ✅ 管寬 46px、62px，與修正前相同 |
| 瀏覽器：375px 觸控，噩夢難度提示、撤銷、完成 | ✅ 撤銷後提示清除，結算完整顯示在畫面內 |

第三批修正：320px 噩夢難度觸控目標過小、結算遮罩只蓋訊息框。內容見 `changes/archive/2026-12-06-fix-touch-target-win-overlay/`。

| 檢查 | 結果 |
|---|---|
| 單元測試 | ✅ 46 條通過（新增 PLAY-21 三條） |
| Playwright（`npm run test:e2e`，Chromium） | ✅ 6 條通過；修正前的建置上 PLAY-19 三條與 PLAY-23 失敗 |
| 瀏覽器觸控：320～1280px 寬，所有難度 | ✅ 管寬不小於 44px、頁寬等於畫面寬；修正前 320px 寬噩夢難度管寬 22.4px，大師、瘋狂 25.9px |
| 瀏覽器：768px 以上 | ✅ 各難度兩行，管寬、面板寬與修正前相同；換難度來回行數不變 |
| 瀏覽器：完成噩夢難度（320px 觸控淺色、深色，1280px） | ✅ 遮罩蓋滿畫面四角；修正前四角都看得到遊戲畫面、未變暗 |

第四批修正：按鈕列要捲動才看得到、桌面 Firefox 點不到主題按鈕、開發伺服器重新整理後深色主題變回淺色、合併到 main 會自動覆蓋 v2、320px 寬時主題按鈕蓋住版本號。內容見 `changes/archive/2026-12-06-fix-controls-theme-deploy-guard/`。

| 檢查 | 結果 |
|---|---|
| 單元測試 | ✅ 49 條通過；DELIVERY-1 在原本的 `deploy.yml` 上失敗，PLAY-25 在修正前的程式上失敗 |
| Playwright（`npm run test:e2e`，六個專案：桌面 Chromium、Firefox、WebKit，手機 Pixel 7、iPhone 13、Firefox 375×667 觸控） | ✅ 33 條通過；PLAY-24 與桌面 Firefox 的 FLOW-1 在修正前的 CSS 上失敗 |
| 按鈕列 | ✅ 320×568 噩夢難度不捲動就看得到三個按鈕；修正前按鈕列下緣在 895px |
| 標題 | ✅ 320px 寬版本號與主題按鈕間隔 5px；修正前版本號右緣 276.9px 超過按鈕左緣 262.5px |
| 部署 | ✅ `deploy.yml` 只能手動觸發並需輸入 `overwrite-gh-pages`；合併到 main 不會覆蓋 v2 |

v2.0.3 的白屏沒有在 v2 程式上修；v2 的原始碼不在 repo。改用 v1 或修 v2 仍待決（見下方「待決」）。

保全：以下 annotated tag 已推上 origin，推送時沒有觸發 workflow。

| tag | commit |
|---|---|
| `backup/20261206/gh-pages` | `22a1f8d`（v2.0.3 部署檔） |
| `backup/20261206/main` | `26b9d89` |
| `backup/20261206/v1.9.0-update` | `ec05a24` |
| `backup/20261206/v1.10.0-update` | `4e6a286` |
| `backup/20261206/v1.11.0-update` | `ddbae3f` |

以下為 2026-12-05 的基線紀錄。

## 來源與部署

| 項目 | 結果 |
|---|---|
| 歸屬 | `yanchen184/ball-sort-puzzle`，尊上帳號下的私有 repo，非 fork |
| 線上網址 | `https://yanchen184.github.io/ball-sort-puzzle/` 回 404，GitHub Pages 未啟用 |
| 最後部署紀錄 | 2025-11-17，`gh-pages` 的 `22a1f8d`，內容是 v2.0.3 |
| 最後由 main 自動部署 | 2025-04-09，`b650f53`，內容是 v1.11.0 |
| 後端與資料庫 | 沒有，進度存在瀏覽器 |

其他查過的位置：

- 404：`html.yanchen.app` 的 `/ball-sort-puzzle/`、`/ball-sort/`，以及遊戲入口站 `yanchen184.github.io/game-portal/`。
- 連不上：`ball-sort-puzzle.pages.dev`、`ball-sort.yanchen.app`、`ball-sort-puzzle.yanchen.app`。
- `ball-sort-puzzle.vercel.app` 與 `ball-sort-puzzle.netlify.app` 是別的遊戲，看不出與本專案有關。

無法確認：

- v2 的原始碼是否在其他電腦；查過的 main 與遠端分支都沒有，但可從部署檔的 source map 還原。
- 是否另有未列出的部署位置。

## 規則與版本差異

找不到單一官方規則。[App Store 的 Ball Sort Puzzle](https://apps.apple.com/us/app/ball-sort-puzzle/id1494648714) 說明只能放到同色球上，且目標管要有空間；本專案相符，並可放到空管。

2026-12-20 再對照同類作品的說明（[Microsoft Store Ball Sort Puzzle](https://apps.microsoft.com/detail/9nl07k33fksh)、[Ball Sort Master](https://apps.apple.com/hn/app/ball-sort-master/id1583721059?l=en-GB)、[SayGames Ball Sort Puzzle](https://say.games/en/puzzle/ball-sort-puzzle-color-sort)、[Puzzle Madness BallSort](https://puzzlemadness.co.uk/ballsort/medium)、[Ball Sorting In Tubes](https://apps.apple.com/ee/app/ball-sorting-in-tubes/id6447139347)）：

| 規則 | 通行做法 | 本專案 | 結論 |
|---|---|---|---|
| 移動對象 | 點來源管拿最上面一顆，再點目標管 | 同（`game-rules` 合法移動） | 相符 |
| 放置條件 | 頂端同色，或空管；目標管要有空間 | 同 | 相符 |
| 容量 | 固定容量，益智型多為 4 顆 | 每管 4 顆、每色 4 顆 | 相符 |
| 完成 | 每管只剩單一顏色 | 每管為空或 4 顆同色；每色剛好 4 顆，兩者等價 | 相符 |
| 輔助 | 多數有復原、重來 | 有撤銷、提示、重玩本題（大廳模式） | 相符 |
| 一次移動同色整段 | 部分作品（如 Ball Sorting In Tubes）一次移動頂端同色整段 | 一次只移一顆 | 差異，待尊上決定 |
| 加一支空管 | 部分作品付費或看廣告加管 | 沒有 | 差異，待尊上決定 |

| 版本 | 內容 | 狀態 |
|---|---|---|
| v1.11.0（main） | 八種難度、12 色 | 本機可玩到結算 |
| v2.0.3（`gh-pages`） | TypeScript 改寫、16 色、出題時檢查是否有解、完成的管不能移到空管 | 開啟即空白；差異由還原碼得出 |
| `ball-sort-puzzle-game` v1.1.0 | 另一個私有 repo；四種難度，每色 3～4 球，只要每管同色就算完成 | 網址 404，未執行 |

文件與現況不符：

- README 寫四種難度與音效；程式是八種難度，沒有音效。
- README 的線上網址是 404。
- README 寫 MIT，但沒有 LICENSE 檔。
- `package.json` 的版本是 1.0.0；畫面顯示 v1.11.0。
- `index.html` 引用的 `favicon.ico` 與 `logo192.png` 不在 repo。

## 驗證結果

| 檢查 | 結果 |
|---|---|
| OpenSpec 嚴格驗證 | ✅ 3 份通過 |
| 自動測試 | ✅ 28 條通過，其中 9 條重現缺口 |
| 建置（Git Bash） | ✅ 成功，有 ESLint 警告 |
| 建置（Windows 預設 shell） | ❌ 無法辨識 `CI=false` |
| 瀏覽器：v1.11.0 簡單難度 | ✅ 19 步玩到結算 |
| 瀏覽器：v1.11.0 接續中等難度 | ❌ 進度被新局取代（PLAY-G1） |
| 瀏覽器：v1.11.0 存檔損壞 | ❌ 空白頁（PLAY-G2） |
| 瀏覽器：v1.11.0 噩夢難度，375px 寬 | ❌ 管子超出畫面（2026-12-06 已修正） |
| 瀏覽器：v2.0.3 部署檔 | ❌ 空白頁，React error #185 |
| 隨機 2,400 題是否有解 | ✅ 都有解 |
| `npm audit --omit=dev` | ❌ 30 個弱點（1 嚴重、17 高、3 中、9 低），含建置工具 `react-scripts` 的依賴 |

名稱含「缺口」的測試斷言目前的錯誤行為；通過代表錯誤仍在，修正後要改寫。完整缺口在各份 spec。

## 重跑

在 Git Bash 執行（2026-12-06 起）：

```bash
npm ci
CI=true npm test -- --watchAll=false
CI=true npm run build
npx -y @fission-ai/openspec@2.3.0 validate --specs --strict --no-interactive
```

## 安全操作

- 遊戲不連後端，測試與本機遊玩都不會寫入正式資料。
- `npm run deploy` 會發佈到 `gh-pages`。
- push 到 `main` 不會部署（2026-12-06 起）。手動執行 `deploy.yml` 並輸入 `overwrite-gh-pages` 會覆蓋 `gh-pages` 的 v2。`22a1f8d` 已保存在 tag `backup/20261206/gh-pages`。

本次未附資料庫截圖，原因：本專案沒有資料庫。

## 跨遊戲教訓

| 原則 | 本專案證據 | 其他遊戲 |
|---|---|---|
| 有部署紀錄不等於網站可用，要打開看 | 網址 404，部署檔一開就是空白頁 | 永恆山谷、情書、記憶翻牌、詐賭巫師、西洋棋、黑白棋、自走棋 |
| 部署前先提交原始碼 | v2 只剩部署檔與 source map | 未比對 |
| 從玩家入口測到終局，也要測重新進入 | 能正常結算，接續進度才出錯 | 記憶翻牌、西洋棋、黑白棋、自走棋（測到終局） |
| 用預設值以外的設定測存檔 | 簡單難度能接續，中等難度不能 | 未比對 |
| 隨機出題要用求解程式抽驗 | 程式不檢查是否有解，抽樣 2,400 題都有解 | 未比對 |

## 未驗

- GitHub Actions 上的 Node 16 安裝、建置與部署；本機使用 Node 24。
- 實體手機與 Safari；2026-12-06 起以 Playwright 的 Chromium、Firefox、WebKit 與裝置模擬驗證。
- `gh-pages` 上較早的 v2 部署能否開啟。
- 各份 spec 列為「讀碼得出、未實測」的項目。

## 待決

1. ~~正式版要用 v1.11.0，還是修復 v2。~~ 已定：以 v1.11.0 為基礎修正，2026-12-08 起部署在 `https://ballsort.yanchen.app/`（Cloudflare Worker）。
2. ~~是否重新上線。~~ 已上線，見上。
3. 一次移動頂端同色整段（2026-12-20 規則對照）。建議：維持一次一顆。題庫參考步數、PLAY-M4 難度曲線與求解器都以一次一顆計算，改了要重建題庫與指標。
4. 加一支空管的輔助（2026-12-20 規則對照）。建議：不加。每題已證明有解，且有提示與撤銷；加管會讓三星步數失去意義。
