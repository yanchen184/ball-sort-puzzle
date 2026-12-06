## Why

上一個變更後還有五個問題，2026-12-06 在本機開發伺服器與建置上重現：

- 320×568 選噩夢難度時，按鈕列下緣在 895px，要捲動才看得到；1280×720 簡單難度也在 988px。
- 桌面 Firefox 按右上角主題按鈕不會切換。按鈕以 `transform: translateY(-50%)` 置中，Firefox 的點擊落在 `.game-header`；拿掉 transform 後可以切換。
- 開發伺服器（React StrictMode）重新整理後深色主題變回淺色。初始化 effect 第二次執行時讀到主題 effect 第一次寫入的 `light`。
- 320px 寬時主題按鈕蓋住標題的版本號（版本號右緣 276.9px，按鈕左緣 262.5px）。
- 合併到 main 會觸發 `deploy.yml`，以 v1.11.0 覆蓋 `gh-pages` 上的 v2.0.3。

## What Changes

- `.game-controls` 改為 `position: sticky; bottom: 0`，加半透明底色；深色主題另有底色。
- 主題按鈕改以 `top: 0; bottom: 0; margin: auto 0; height: max-content` 置中，不用 transform。
- `.game-header` 左右各留 48px，給主題按鈕用。
- 主題改在 `useState` 初始值讀取 `ballSortTheme`，初始化 effect 不再設定主題。
- `deploy.yml` 只保留 `workflow_dispatch`，需輸入 `overwrite-gh-pages` 才執行。
- `ci.yml` 安裝 Chromium、Firefox、WebKit；Playwright 分桌面三種瀏覽器與手機三種（Pixel 7、iPhone 13、Firefox 375×667 觸控）。

## Impact

- 程式：`src/components/BallSortGame.js`、`src/components/BallSortGame.css`
- 部署：`.github/workflows/deploy.yml`、`.github/workflows/ci.yml`
- 測試：新增 `src/__tests__/delivery.test.js`（DELIVERY-1、2）、`e2e/flow.spec.js`（FLOW-1、2）；`BallSortGame.test.js` 新增 PLAY-25；`e2e/layout.spec.js` 新增 PLAY-24，PLAY-19 的頁寬改與 `clientWidth` 比較（桌面 WebKit 有 10px 直向捲軸）
- 要部署到 `gh-pages` 須手動執行 workflow 並輸入確認字串。
