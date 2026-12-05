# match-play

## Purpose

玩家在畫面上的操作、存檔與結算。程式基準為 `26b9d89`（v1.11.0），加上 2026-12-06 的修正 `fix-resume-save-and-build`。本檔描述目前行為；名稱以「缺口」開頭的需求是已知錯誤，不是目標，修正時應改寫。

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
遊戲 SHALL 提供撤銷與提示；已走步時換難度要先確認，確認後立即以新難度開新局。

#### Scenario: 撤銷（PLAY-4）
- **WHEN** 走一步後按「撤銷」
- **THEN** 盤面還原，步數減一

#### Scenario: 取消換難度（PLAY-6）
- **WHEN** 已走一步，換難度時在確認視窗按取消
- **THEN** 保留原局

#### Scenario: 換難度（PLAY-12）
- **WHEN** 未走步時把難度換成困難
- **THEN** 顯示困難難度、十一支管，存檔的難度是困難

#### Scenario: 沒有合法移動（PLAY-8）
- **WHEN** 死局時按「提示」
- **THEN** 跳出可能已陷入死局的說明

### Requirement: 結算與存檔
遊戲 SHALL 在完成時顯示結算並保存各難度最佳成績；進行中的局存在瀏覽器，完成時清除。

#### Scenario: 完成（PLAY-5）
- **WHEN** 移動最後一顆球
- **THEN** 顯示恭喜訊息，並保存步數與時間

#### Scenario: 接續簡單難度（PLAY-7）
- **WHEN** 有簡單難度的存檔，並選擇繼續
- **THEN** 還原盤面與步數

#### Scenario: 完成後重新進入（PLAY-15）
- **WHEN** 完成一局後重新開啟
- **THEN** 存檔已清除，不詢問接續，開始新局

#### Scenario: 已完成的舊存檔（PLAY-16）
- **WHEN** 存檔的盤面已經完成
- **THEN** 不詢問接續，開始新局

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

### Requirement: 接續任何難度
有存檔時遊戲 SHALL 詢問是否繼續；選擇繼續就還原存檔的難度、盤面、步數、時間與撤銷紀錄，不論難度。

#### Scenario: 接續中等難度（PLAY-9）
- **WHEN** 有中等難度、7 步、42 秒的存檔，並選擇繼續
- **THEN** 顯示中等難度、步數 7、時間 0:42，存檔的盤面不變

#### Scenario: 接續後完成（PLAY-10）
- **WHEN** 接續困難難度的存檔，再走一步完成
- **THEN** 顯示結算，最佳成績記在困難難度

#### Scenario: 拒絕接續（PLAY-11）
- **WHEN** 有中等難度的存檔，並選擇不繼續
- **THEN** 開始簡單難度的新局

### Requirement: 損壞存檔不影響開啟
存檔或最佳成績無法解析、或格式不符時，遊戲 SHALL 清除該筆資料並正常開局，不詢問接續。

#### Scenario: 存檔損壞（PLAY-13）
- **WHEN** `ballSortGame` 是無法解析的 JSON、不是物件、`tubes` 不是陣列、步數為負、難度未知，或撤銷紀錄指向不存在的管
- **THEN** 不詢問接續，開始簡單難度新局，並以新局覆寫存檔

#### Scenario: 最佳成績損壞（PLAY-14）
- **WHEN** `ballSortHighScores` 是無法解析的 JSON，然後完成一局
- **THEN** 寫入這一局的成績

## Evidence and limits

| 條件 | 證據 | 狀態 |
|---|---|---|
| PLAY-1～PLAY-16 | `src/__tests__/BallSortGame.test.js` | 通過；PLAY-9、10、13～16 在修正前的程式上失敗 |
| PLAY-G4、PLAY-G5 | `src/__tests__/BallSortGame.test.js` | 缺口已重現 |
| PLAY-9、PLAY-13、PLAY-15 | 2026-12-06 在 Chromium 操作本機建置：桌面 1280px 用滑鼠、手機 375px 用觸控，中等難度玩到一半、重新整理接續、玩到結算；存檔改成 `{bad` 後重新整理 | 與測試結果相同 |
| 375px 寬 | 2026-12-05 在 Chromium 量測 | 簡單與中等難度正常，噩夢難度超出畫面 |

讀碼得出、未實測：

- 「重新開始」不詢問就換成新題，不是重玩同一題。
- 完成後按「撤銷」會回到遊戲中；只確認過按鈕可以按。
