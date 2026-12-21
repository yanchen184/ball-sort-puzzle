# crazygames

## Purpose

CrazyGames 版 Vialtide：同一個 repo 另出一份 HTML5 包，送 CrazyGames 審核用。程式在 `src/crazygames/`，入口由 `src/index.js` 依 `REACT_APP_TARGET` 分流；正式站 `https://ballsort.yanchen.app` 不受影響。本檔描述 2026-12-22 的現況。

## Requirements

### Requirement: 分開建置
`npm run build:crazygames` SHALL 以 `REACT_APP_TARGET=crazygames`、`PUBLIC_URL=.` 建置到 `dist-crazygames/`，改寫 `index.html`（英文標題 Vialtide、載入 CrazyGames SDK v3 與 `./cg-bridge.js`、只用相對路徑），並打包成 `crazygames/vialtide/vialtide-crazygames.zip`。`npm run build` 讀已提交的 `.env`（`REACT_APP_TARGET=web`），產物不含 Vialtide 程式。

#### Scenario: CrazyGames 包（指令檢查）
- **WHEN** 執行 `npm run build:crazygames`
- **THEN** zip 根目錄有 `index.html`，所有資源用相對路徑，總檔數 ≤1500、首次下載 ≤20 MB

#### Scenario: 正式站不變（指令檢查）
- **WHEN** 執行 `npm run build`
- **THEN** `build/` 內搜不到 `Vialtide` 與 `CGBridge`

### Requirement: 關卡
`src/crazygames/levels.json` SHALL 有 200 個主線關卡與 60 個每日關卡；每關附最少步數 `par` 與一組長度等於 `par` 的解法，由 `npm run levels:verify` 以求解器重解確認。主線 10 關平均 `par` 往下掉不超過 2 步。

#### Scenario: 關卡驗證（VIALTIDE-LEVELS）
- **WHEN** 執行 `npm run levels:verify`
- **THEN** 260 關全部可解，且重解步數等於 `par`

### Requirement: 規則
遊戲 SHALL 每步搬一顆球，只能放到空瓶或同色球上，瓶容量 4。冰凍瓶在完成指定數量的瓶子前不能取也不能放。星等：步數 ≤ `par + max(2, ceil(par×0.15))` 為 3★，≤ `ceil(par×1.5)` 為 2★，其餘 1★；用過加瓶最多 2★。

#### Scenario: 冰凍瓶（VIALTIDE-FROST）
- **WHEN** 冰凍瓶需要 1 個完成瓶，而盤面還沒有完成瓶
- **THEN** 不能從冰凍瓶取球，也不能放球進去；完成一瓶後解凍

### Requirement: 廣告
遊戲 SHALL 只使用 CrazyGames SDK 廣告。獎勵廣告由玩家按下才播放（+1 空瓶每關一次、+2 提示、+5 復原），與上一次廣告間隔至少 45 秒；插頁廣告在每過 3 關按 Next 時播放，間隔至少 3 分鐘。廣告播放時遊戲暫停並靜音，`muteAudio` 設定優先。

#### Scenario: 插頁間隔（VIALTIDE-ADS）
- **WHEN** 第 3 關過關後按 Next，且距上次插頁不到 3 分鐘
- **THEN** 不播插頁廣告

### Requirement: 存檔與留存
進度 SHALL 經 SDK Data 模組儲存，SDK 不可用時改用 localStorage。每日關卡、每日 3 個目標、連續登入獎勵提示、以星數與連續天數解鎖 7 個主題。

#### Scenario: 重新整理（VIALTIDE-SAVE）
- **WHEN** 過到第 4 關後重新整理
- **THEN** 第 4 關仍是目前關卡

### Requirement: 驗收
`node crazygames/vialtide/test/verify.mjs` SHALL 對解開的 zip 檢查 SDK 事件、廣告流程、存檔、聲音、800×450 可讀性、1440 桌面與 390 手機觸控，並寫出 `result.md`、`summary.json` 與截圖；`CG_CHANNEL=msedge` 用 Edge 跑，結果寫到 `test/msedge/`。

#### Scenario: 打包驗收（指令檢查）
- **WHEN** 執行 `node crazygames/vialtide/test/verify.mjs`
- **THEN** 全部檢查通過
