## Why

基線重現的三個缺口仍在：

- 平紀錄也顯示「新記錄」（PLAY-G4）。存檔只在步數較少、或步數相同且時間較短時更新最佳成績，結算畫面卻用 `<=` 判斷，兩者不一致。
- 按「提示」後再按「撤銷」，提示仍標示舊盤面的管子（PLAY-G5）。點管子時程式會先隱藏提示，撤銷沒有。
- 窄螢幕上高難度的管子超出畫面。2026-12-06 在 Chromium 量測修正前的建置：375px 寬時大師、瘋狂難度頁寬 413px，噩夢難度 459px；320px 寬時噩夢難度 386px。

## What Changes

- 「新記錄」改由完成時寫入最佳成績的同一個判斷決定：沒有紀錄、步數較少，或步數相同且時間較短才顯示。以存檔規則為準，因為它決定最佳成績實際是否更新。
- 撤銷時清除提示，與點管子的行為一致。
- 遊戲面板寬度上限改為 `min(1200px, 100%)`；管子可縮窄，球與空位依管寬等比縮小。768px、1280px 寬的版面不變。
- 新增 Playwright 測試（`e2e/`），以瀏覽器量測窄螢幕版面並跑完噩夢難度的完成流程；`ci.yml` 在建置後執行。

## Impact

- 程式：`src/components/BallSortGame.js`、`src/components/BallSortGame.css`、`src/components/Tube.css`
- 測試：`src/__tests__/BallSortGame.test.js`、`e2e/layout.spec.js`、`playwright.config.js`
- 建置：`package.json`、`package-lock.json`（新增 `@playwright/test` 1.65.1）、`.gitignore`、`.github/workflows/ci.yml`
- 320px 寬時噩夢難度的管子寬 22px。
