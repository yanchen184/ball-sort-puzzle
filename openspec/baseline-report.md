# 倒球遊戲現況基線

程式基準 `26b9d89`（v1.11.0），驗證日期 2026-12-05。產品程式碼沒有修改。

**查過的位置都沒有可用的線上版。目前程式可以建置並玩到結算，但簡單以外的難度無法接續進度。最後部署的 v2 一開就是空白頁，而且 main 沒有它的原始碼。**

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
| 瀏覽器：v1.11.0 噩夢難度，375px 寬 | ❌ 管子超出畫面 |
| 瀏覽器：v2.0.3 部署檔 | ❌ 空白頁，React error #185 |
| 隨機 2,400 題是否有解 | ✅ 都有解 |
| `npm audit --omit=dev` | ❌ 30 個弱點（1 嚴重、17 高、3 中、9 低），含建置工具 `react-scripts` 的依賴 |

名稱含「缺口」的測試斷言目前的錯誤行為；通過代表錯誤仍在，修正後要改寫。完整缺口在各份 spec。

## 重跑

在 Git Bash 執行：

```bash
npm install --no-package-lock --no-save --no-audit --no-fund
CI=true npm test
npm run build --script-shell=bash
npx -y @fission-ai/openspec@2.3.0 validate --specs --strict --no-interactive
```

## 安全操作

- 遊戲不連後端，測試與本機遊玩都不會寫入正式資料。
- `npm run deploy` 會發佈到 `gh-pages`。
- push 到 `main` 且建置成功，會以 v1.11.0 覆蓋 `gh-pages` 的 v2。合併前先備份 `22a1f8d`。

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
- Chromium 以外的瀏覽器與實體手機。
- `gh-pages` 上較早的 v2 部署能否開啟。
- 各份 spec 列為「讀碼得出、未實測」的項目。

## 待決

1. 正式版要用 v1.11.0，還是修復 v2。
2. 是否重新上線；私有 repo 能否使用 GitHub Pages 需先確認。
