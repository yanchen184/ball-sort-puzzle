# delivery

## Purpose

建置與部署。程式基準為 `26b9d89`（v1.11.0）。本檔描述目前行為；名稱以「缺口」開頭的需求是已知錯誤，不是目標，修正時應改寫。

## Requirements

### Requirement: 部署條件
`deploy.yml` SHALL 在 push 到 main 時建置，成功才發佈到 `gh-pages`，並刪除原有檔案。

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

### Requirement: 缺口：Windows 預設 shell 無法建置
目前 `npm run build` 使用 `CI=false` 語法，在 Windows 預設 shell SHALL 失敗。

#### Scenario: Windows 建置（指令檢查）
- **WHEN** 在 Windows 執行 `npm run build`
- **THEN** 回報 `'CI'` 不是可執行的命令；加上 `--script-shell=bash` 可以建置

## Evidence and limits

| 條件 | 證據 | 狀態 |
|---|---|---|
| 部署條件 | `.github/workflows/deploy.yml` | 只讀設定，未觸發 |
| 公開網址、部署檔、Windows 建置 | 2026-12-05 實際執行 | 缺口已重現 |
