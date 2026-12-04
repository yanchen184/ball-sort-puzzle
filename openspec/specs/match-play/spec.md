# match-play

## Purpose

玩家在畫面上的操作、存檔與結算。程式基準為 `26b9d89`（v1.11.0）。本檔描述目前行為；名稱以「缺口」開頭的需求是已知錯誤，不是目標，修正時應改寫。

## Requirements

### Requirement: 開局與移動
玩家 SHALL 先點來源管，再點目標管來移動一顆球。

#### Scenario: 首次進入（PLAY-1）
- **WHEN** 沒有存檔時開啟遊戲
- **THEN** 顯示簡單難度、九支管、零步

#### Scenario: 合法移動（PLAY-2）
- **WHEN** 來源管頂端有兩顆同色球，移到空管
- **THEN** 只移動一顆，步數加一

#### Scenario: 不合法移動（PLAY-3）
- **WHEN** 目標管已滿
- **THEN** 盤面與步數不變，並取消選取

### Requirement: 撤銷、提示與換難度
遊戲 SHALL 提供撤銷與提示；已走步時換難度要先確認。

#### Scenario: 撤銷（PLAY-4）
- **WHEN** 走一步後按「撤銷」
- **THEN** 盤面還原，步數減一

#### Scenario: 取消換難度（PLAY-6）
- **WHEN** 已走一步，換難度時在確認視窗按取消
- **THEN** 保留原局

#### Scenario: 沒有合法移動（PLAY-8）
- **WHEN** 死局時按「提示」
- **THEN** 跳出可能已陷入死局的說明

### Requirement: 結算與存檔
遊戲 SHALL 在完成時顯示結算，並把進度與各難度最佳成績存在瀏覽器。

#### Scenario: 完成（PLAY-5）
- **WHEN** 移動最後一顆球
- **THEN** 顯示恭喜訊息，並保存步數與時間

#### Scenario: 接續簡單難度（PLAY-7）
- **WHEN** 有簡單難度的存檔，並選擇繼續
- **THEN** 還原盤面與步數

### Requirement: 缺口：非簡單難度無法接續
目前以非簡單難度的存檔選擇繼續，進度 SHALL 被新局取代。

#### Scenario: 接續中等難度（PLAY-G1）
- **WHEN** 有中等難度的存檔，並選擇繼續
- **THEN** 步數歸零，盤面換成新題

### Requirement: 缺口：存檔損壞就無法開啟
目前存檔不是有效 JSON 時，遊戲 SHALL 顯示空白頁。

#### Scenario: 存檔損壞（PLAY-G2）
- **WHEN** `ballSortGame` 的內容是 `{bad`
- **THEN** 開啟時拋出 `SyntaxError`，畫面空白

### Requirement: 缺口：完成的局仍被當成進行中
目前完成的盤面 SHALL 留在存檔中。

#### Scenario: 完成後重新整理（PLAY-G3）
- **WHEN** 完成後重新開啟，並選擇繼續
- **THEN** 再次顯示同一局的結算

### Requirement: 缺口：平紀錄顯示新記錄
目前步數與時間都和最佳成績相同時，結算 SHALL 顯示「新記錄」。

#### Scenario: 平紀錄（PLAY-G4）
- **WHEN** 以相同步數與時間完成
- **THEN** 顯示「新記錄」

### Requirement: 缺口：撤銷後提示過期
目前按「撤銷」後，畫面 SHALL 保留舊盤面的提示。

#### Scenario: 提示後撤銷（PLAY-G5）
- **WHEN** 按「提示」後再按「撤銷」
- **THEN** 標示的管子不變

### Requirement: 缺口：手機上高難度超出畫面
目前 375px 寬時，噩夢難度的管子 SHALL 超出畫面。

#### Scenario: 375px 寬（瀏覽器檢查）
- **WHEN** 選擇噩夢難度
- **THEN** 管子延伸到 438px，必須橫向捲動

## Evidence and limits

| 條件 | 證據 | 狀態 |
|---|---|---|
| PLAY-1～PLAY-8 | `src/__tests__/BallSortGame.test.js` | 通過 |
| PLAY-G1～PLAY-G5 | `src/__tests__/BallSortGame.test.js` | 缺口已重現 |
| PLAY-5、PLAY-G1～PLAY-G3 | 2026-12-05 在 Chromium 操作本機建置 | 與測試結果相同 |
| 375px 寬 | 2026-12-05 在 Chromium 量測 | 簡單難度正常，噩夢難度超出畫面 |

讀碼得出、未實測：

- 「重新開始」不詢問就換成新題，不是重玩同一題。
- 完成後按「撤銷」會回到遊戲中；只確認過按鈕可以按。
