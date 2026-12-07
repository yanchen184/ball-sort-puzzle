# delivery

## Purpose

建置與部署。程式基準為 `26b9d89`（v1.11.0），加上 2026-12-06 的修正 `fix-resume-save-and-build`、`fix-controls-theme-deploy-guard`，以及 2026-12-07 改為部署到 Cloudflare。本檔描述目前行為。

## Requirements

### Requirement: 部署條件
`deploy.yml` SHALL 在推送到 `main` 或手動觸發（`workflow_dispatch`）時執行：以 Node 24 跑 `npm ci`、`CI=true` 前端測試、服務端測試與建置，全部成功才用 wrangler 把前端與 `ball-sort-api` 一起部署到 Cloudflare（`https://ballsort.yanchen.app`），並確認 `/version.txt` 是這次的 commit、`/api/me` 不帶票回 401。不再發佈到 `gh-pages`。

#### Scenario: 推送到 main（DELIVERY-1）
- **WHEN** 推送到 `main`
- **THEN** 測試、建置通過後部署到 Cloudflare，並驗證線上版本與 API

#### Scenario: 開 PR 或推送到其他分支（DELIVERY-1）
- **WHEN** 開 PR 或推送到 `main` 以外的分支
- **THEN** 不觸發部署

### Requirement: 正式網址
前端 SHALL 放在 `https://ballsort.yanchen.app` 根路徑；`/api/*` 由 Worker 處理，其餘路徑由 `build/` 靜態檔提供。建置時 `.env.production` 設定 `REACT_APP_BALLSORT_API=https://ballsort.yanchen.app` 與 `REACT_APP_LOBBY_ORIGIN=https://game.yanchen.app`。舊的 `https://yanchen184.github.io/ball-sort-puzzle/` 不再更新。

#### Scenario: 開啟正式網址（指令檢查）
- **WHEN** 開啟 `https://ballsort.yanchen.app/`
- **THEN** 回 200 並顯示倒球；`/api/me` 不帶票回 401「缺少大廳票證」

### Requirement: 乾淨建置
`CI=true npm run build` SHALL 在 Git Bash 與 Windows 預設 shell 都成功，且沒有 ESLint 警告；依賴版本以提交的 `package-lock.json` 為準。

#### Scenario: Windows 建置（指令檢查）
- **WHEN** 在 Windows PowerShell 設定 `CI=true` 後執行 `npm run build`
- **THEN** 顯示 `Compiled successfully.`

#### Scenario: 圖示（指令檢查）
- **WHEN** 建置完成
- **THEN** `index.html` 與 `manifest.json` 引用的圖示都在 `build/` 內

### Requirement: PR 檢查
`ci.yml` SHALL 在每個 pull request 以唯讀權限執行 `npm ci`、`CI=true` 測試、建置，以及 Chromium、Firefox、WebKit 的 Playwright 測試，不部署。

#### Scenario: 開 PR（DELIVERY-2）
- **WHEN** 開 PR
- **THEN** 執行測試、建置與三種瀏覽器的 Playwright 測試，不寫入 `gh-pages`

## Evidence and limits

| 條件 | 證據 | 狀態 |
|---|---|---|
| 部署條件、PR 檢查 | `src/__tests__/delivery.test.js`（DELIVERY-1、2）讀取 `deploy.yml`、`ci.yml` | 通過 |
| 乾淨建置 | 2026-12-06 在 Git Bash 與 Windows PowerShell 執行 `CI=true npm run build`，本機 Node 24 | 通過 |
| 正式網址 | `deploy.yml` 最後一步；正式環境驗收紀錄見 `docs/lobby-sso.md` | 見該文件 |

`gh-pages` 上的 v2.0.3 保存在 tag `backup/20261206/gh-pages`。
