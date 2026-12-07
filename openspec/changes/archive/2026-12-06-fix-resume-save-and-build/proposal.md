## Why

基線（`faff385`）重現了幾個問題：非簡單難度的存檔選「繼續」後會被新局取代；存檔損壞時整頁空白；完成的局仍留在存檔裡；`npm run build` 在 Windows 預設 shell 無法執行，而且建置有 ESLint 警告，`CI=true` 時會失敗。

## What Changes

- 換難度改由事件處理直接開新局，移除監聽 `difficulty` 開新局的 effect，接續任何難度都會保留進度。
- 讀取存檔與最佳成績時檢查格式，無效就清除。未知難度或已完成的盤面不詢問接續，直接開新局。
- 完成時清除進度。勝利判定改在移動後執行，最佳成績的寫入也一併移到這裡。
- 清除 ESLint 警告；`build` script 拿掉 `CI=false`；提交 `package-lock.json` 並新增 `.gitignore`；`typescript` 固定為 `^4.9.5`，符合 `react-scripts` 5 的 peer 範圍 `^3.2.1 || ^4`，否則 npm 11 會解析成 7.x，`npm ci` 失敗。
- 缺少的 `favicon.ico`、`logo192.png` 引用改為新增的 `favicon.svg`。
- `deploy.yml` 改用 Node 24、`npm ci`，部署前先跑測試和 `CI=true` 建置。新增 PR 用的 `ci.yml`，只檢查、不部署。

## Impact

- 程式：`src/components/BallSortGame.js`、`src/utils/gameUtils.js`、`src/App.js`
- 建置與部署：`package.json`、`package-lock.json`、`.gitignore`、`public/`、`.github/workflows/`
- 合併到 main 會觸發部署，以 v1.11.0 覆蓋 `gh-pages` 上的 v2.0.3。v2 已用 tag `backup/20261206/gh-pages` 保全。
