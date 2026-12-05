## ADDED Requirements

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

## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: 缺口：非簡單難度無法接續
**Reason**: 已修正。
**Migration**: 由「接續任何難度」取代，對應 PLAY-9～PLAY-11。

### Requirement: 缺口：存檔損壞就無法開啟
**Reason**: 已修正。
**Migration**: 由「損壞存檔不影響開啟」取代，對應 PLAY-13、PLAY-14。

### Requirement: 缺口：完成的局仍被當成進行中
**Reason**: 已修正。
**Migration**: 併入「結算與存檔」，對應 PLAY-15、PLAY-16。
