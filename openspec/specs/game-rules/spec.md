# game-rules

## Purpose

倒球的移動規則、完成判定、題庫出題（每題證明有解）、提示與八種難度的可玩性梯度。本檔描述 main 上的現況（2026-12-08）。

規則來源：通用類型的試管倒球益智（ball sort／water sort），不是復刻特定作品，規則以本檔為準。設計取捨：一次只移一顆球、每管容量四顆、每級固定 3 支空管。

## Requirements

### Requirement: 合法移動
每次 SHALL 只移動來源管最上面的一顆球，且目標管必須有空間，並且是空管或頂端同色。

#### Scenario: 顏色與空管（RULE-1）
- **WHEN** 把紅球移到頂端為紅球的管、頂端為綠球的管、空管
- **THEN** 依序為可以、不可以、可以

#### Scenario: 空來源與滿目標（RULE-2）
- **WHEN** 從空管移出，或移入已有四顆球的管
- **THEN** 不可以移動

### Requirement: 完成判定
每支管都是空的，或裝滿四顆同色球時，遊戲 SHALL 判定完成。

#### Scenario: 完成與未完成（RULE-3）
- **WHEN** 檢查「一管四顆紅球」、「紅球分在兩管」、「管內混色」
- **THEN** 只有第一個判定完成

### Requirement: 八種難度
遊戲 SHALL 依難度出題，每色四顆球、每管容量四顆，每級固定 3 支空管（`src/utils/difficulty.js`）：

| 難度 | 管數 | 顏色數 | 空管 |
|---|---|---|---|
| 入門 | 7 | 4 | 3 |
| 簡單 | 9 | 6 | 3 |
| 中等 | 11 | 8 | 3 |
| 困難 | 13 | 10 | 3 |
| 專家 | 14 | 11 | 3 |
| 大師 | 15 | 12 | 3 |
| 瘋狂 | 16 | 13 | 3 |
| 噩夢 | 18 | 15 | 3 |

#### Scenario: 題庫盤面不變量（RULE-4）
- **WHEN** 每種難度從題庫抽樣出題
- **THEN** 管數與空管數符合上表、每色恰四顆球、開局沒有已同色裝滿的管、沒有 `undefined`

### Requirement: 每題保證有解
出題 SHALL 只從題庫（`src/utils/puzzleBank.js`）抽題。題庫每個種子都經 `proveSolvable` 證明有解：先以 A* 找解，超出節點預算時改用窮舉 DFS；判定無解或判定不出的種子不收入題庫，八種難度都一樣。每題附參考步數，等於 A* 解法步數。

#### Scenario: 題庫全量驗證（RULE-5）
- **WHEN** 執行 `npm run bank:verify`
- **THEN** 每種難度 120 題都重新證明有解，解法逐步重放合法且終局完成

#### Scenario: 窮舉與無剪枝對拍（RULE-6）
- **WHEN** 小盤 80 例分別以 `searchExhaustive` 與無剪枝窮舉判定
- **THEN** 有解／無解判定一致，找到的解重放可解完

### Requirement: 可玩性梯度（PLAY-M4）
難度 SHALL 單調遞增：以題庫自對打（每題 3 局、上限 1000 步）量測，隨機 bot 解完率隨難度嚴格遞減，且每級隨機解完率與參考步數中位數落在下表目標區間（含端點，定義在 `scripts/metrics.mjs` 的 `PLAY_M4_TARGETS`）。

| 難度 | 隨機 bot 解完率（%） | 參考步數中位數 |
|---|---|---|
| 入門 | 90–100 | 10–17 |
| 簡單 | 75–97 | 17–25 |
| 中等 | 50–80 | 24–32 |
| 困難 | 30–55 | 32–40 |
| 專家 | 20–42 | 37–45 |
| 大師 | 12–30 | 40–48 |
| 瘋狂 | 5–18 | 45–54 |
| 噩夢 | 0–6 | 52–64 |

#### Scenario: 指標重跑（PLAY-M4）
- **WHEN** 執行 `npm run metrics`
- **THEN** PLAY-M4 為 PASS，結果寫入 `docs/metrics.json`

### Requirement: 提示
提示 SHALL 給出合法且朝解完前進的一步，不拆已完成的管；局面已無解時回報無解，不給步。

#### Scenario: 不拆已完成的管（RULE-7）
- **WHEN** 第一管已裝滿同色球，第二管是空的
- **THEN** 提示的來源管不是第一管

## Evidence and limits

| 條件 | 證據 | 狀態 |
|---|---|---|
| RULE-1～RULE-4 | `src/__tests__/rules.test.js` | 通過 |
| RULE-5 | `npm run bank:verify`（`scripts/build-puzzle-bank.mjs --verify`） | 通過，8 × 120 題，略過 0 個種子 |
| RULE-6、RULE-7 | `src/__tests__/solver.test.js` | 通過 |
| PLAY-M4 | `npm run metrics`、`docs/metrics.json` | 通過（2026-12-08）：隨機解完率 99.4／88.3／71.9／40.0／26.9／18.9／14.2／4.7，參考步數中位數 14／21／28／36／40／44／50／58 |

- bot 解完率是可玩性的代理指標，不是真人通關率。
