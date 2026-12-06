## MODIFIED Requirements

### Requirement: 部署條件
`deploy.yml` SHALL 只能手動觸發（`workflow_dispatch`），且輸入 `overwrite-gh-pages` 才執行；執行時以 Node 24 跑 `npm ci`、`CI=true` 測試與建置，全部成功才發佈到 `gh-pages`，並刪除原有檔案。

#### Scenario: 合併或推送到 main（DELIVERY-1）
- **WHEN** 推送到任何分支，或開 PR
- **THEN** 不觸發部署

#### Scenario: 手動觸發但未輸入確認字串（DELIVERY-1）
- **WHEN** 手動執行 `deploy.yml`，確認欄不是 `overwrite-gh-pages`
- **THEN** 部署工作略過

### Requirement: PR 檢查
`ci.yml` SHALL 在每個 pull request 以唯讀權限執行 `npm ci`、`CI=true` 測試、建置，以及 Chromium、Firefox、WebKit 的 Playwright 測試，不部署。

#### Scenario: 開 PR（DELIVERY-2）
- **WHEN** 開 PR
- **THEN** 執行測試、建置與三種瀏覽器的 Playwright 測試，不寫入 `gh-pages`
