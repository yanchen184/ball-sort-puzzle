# delivery

## Purpose

建置與部署。程式基準為 `26b9d89`（v1.11.0），加上 2026-12-06 的修正 `fix-resume-save-and-build`。本檔描述目前行為；名稱以「缺口」開頭的需求是已知錯誤，不是目標，修正時應改寫。

## Requirements

### Requirement: 部署條件
`deploy.yml` SHALL 在 push 到 main 時以 Node 24 執行 `npm ci`、`CI=true` 測試與建置，全部成功才發佈到 `gh-pages`，並刪除原有檔案。

#### Scenario: 只開 PR（設定檔檢查）
- **WHEN** 開 PR 但沒有合併
- **THEN** 不觸發部署

### Requirement: 缺口：公開網址無法使用
目前 README 的公開網址 SHALL 回 404。

#### Scenario: 開啟公開網址（指令檢查）
- **WHEN** 開啟 `https://yanchen184.github.io/ball-sort-puzzle/`
- **THEN** 回 404

### Requirement: 缺口：最後部署的版本無法開啟
`gh-pages` 的 `22a1f8d`（v2.0.3）SHALL 顯示空白頁。

#### Scenario: 在本機開啟部署檔（瀏覽器檢查）
- **WHEN** 以相同路徑在本機提供 `22a1f8d` 的檔案並開啟
- **THEN** 出現 React error #185，畫面空白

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

## Evidence and limits

| 條件 | 證據 | 狀態 |
|---|---|---|
| 部署條件、PR 檢查 | `.github/workflows/deploy.yml`、`ci.yml`；PR #4 的 `ci.yml`（Ubuntu、Node 24）執行 `npm ci`、38 條測試、`CI=true npm run build` | `ci.yml` 通過；`deploy.yml` 只讀設定，未觸發 |
| 乾淨建置 | 2026-12-06 在 Git Bash 與 Windows PowerShell 執行 `CI=true npm run build`，本機 Node 24 | 通過 |
| 公開網址、部署檔 | 2026-12-05 實際執行 | 缺口已重現 |

合併到 main 會以 v1.11.0 覆蓋 `gh-pages` 上的 v2.0.3。v2.0.3 保存在 tag `backup/20261206/gh-pages`。
