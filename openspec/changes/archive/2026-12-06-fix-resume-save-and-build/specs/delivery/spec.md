## ADDED Requirements

### Requirement: 乾淨建置
`CI=true npm run build` SHALL 在 Git Bash 與 Windows 預設 shell 都成功，且沒有 ESLint 警告；依賴版本以提交的 `package-lock.json` 為準。

#### Scenario: Windows 建置（指令檢查）
- **WHEN** 在 Windows PowerShell 設定 `CI=true` 後執行 `npm run build`
- **THEN** 顯示 `Compiled successfully.`

#### Scenario: 圖示（指令檢查）
- **WHEN** 建置完成
- **THEN** `index.html` 與 `manifest.json` 引用的圖示都在 `build/` 內

### Requirement: PR 檢查
`ci.yml` SHALL 在每個 pull request 執行 `npm ci`、`CI=true` 測試與建置，不部署。

#### Scenario: 開 PR（設定檔檢查）
- **WHEN** 開 PR
- **THEN** 執行測試與建置，不寫入 `gh-pages`

## MODIFIED Requirements

### Requirement: 部署條件
`deploy.yml` SHALL 在 push 到 main 時以 Node 24 執行 `npm ci`、`CI=true` 測試與建置，全部成功才發佈到 `gh-pages`，並刪除原有檔案。

#### Scenario: 只開 PR（設定檔檢查）
- **WHEN** 開 PR 但沒有合併
- **THEN** 不觸發部署

## REMOVED Requirements

### Requirement: 缺口：Windows 預設 shell 無法建置
**Reason**: `build` script 已拿掉 `CI=false`。
**Migration**: 由「乾淨建置」取代。
