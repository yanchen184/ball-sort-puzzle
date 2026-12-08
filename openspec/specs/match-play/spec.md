# match-play

## Purpose

玩家在畫面上的操作、存檔與結算。程式基準為 `26b9d89`（v1.11.0），加上 2026-12-06 的修正 `fix-resume-save-and-build`、`fix-narrow-layout-record-hint`、`fix-touch-target-win-overlay`、`fix-controls-theme-deploy-guard`。本檔描述目前行為；名稱以「缺口」開頭的需求是已知錯誤，不是目標，修正時應改寫。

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
遊戲 SHALL 提供撤銷與提示；撤銷或點管子時清除提示。已走步時換難度要先確認，確認後立即以新難度開新局。

#### Scenario: 撤銷（PLAY-4）
- **WHEN** 走一步後按「撤銷」
- **THEN** 盤面還原，步數減一

#### Scenario: 提示後撤銷（PLAY-18）
- **WHEN** 按「提示」後再按「撤銷」
- **THEN** 沒有標示的管子

#### Scenario: 取消換難度（PLAY-6）
- **WHEN** 已走一步，換難度時在確認視窗按取消
- **THEN** 保留原局

#### Scenario: 換難度（PLAY-12）
- **WHEN** 未走步時把難度換成困難
- **THEN** 顯示困難難度、十三支管，存檔的難度是困難

#### Scenario: 沒有合法移動（PLAY-8）
- **WHEN** 死局時按「提示」
- **THEN** 跳出可能已陷入死局的說明

### Requirement: 結算與存檔
遊戲 SHALL 在完成時顯示結算並保存各難度最佳成績；進行中的局存在瀏覽器，完成時清除。該難度沒有紀錄、步數較少，或步數相同且時間較短時，才更新最佳成績並顯示「新記錄」。

#### Scenario: 完成（PLAY-5）
- **WHEN** 移動最後一顆球
- **THEN** 跳出「完成！」結算對話框，列出難度、步數、參考步數、用時與星等（步數不超過參考步數 3 星），並保存步數與時間；對話框按鈕為「新題目」（主要）與「重玩本題」，大廳模式另有「回大廳」

#### Scenario: 新記錄（PLAY-17）
- **WHEN** 以 1 步、3 秒完成，該難度的最佳成績分別是：沒有、2 步 0 秒、1 步 5 秒、1 步 3 秒、1 步 1 秒、0 步 9 秒
- **THEN** 前三種顯示「新記錄」並把最佳成績改為 1 步 3 秒；後三種不顯示，最佳成績不變

#### Scenario: 接續簡單難度（PLAY-7）
- **WHEN** 有簡單難度的存檔，並選擇繼續
- **THEN** 還原盤面與步數

#### Scenario: 完成後重新進入（PLAY-15）
- **WHEN** 完成一局後重新開啟
- **THEN** 存檔已清除，不詢問接續，開始新局

#### Scenario: 已完成的舊存檔（PLAY-16）
- **WHEN** 存檔的盤面已經完成
- **THEN** 不詢問接續，開始新局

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

### Requirement: 窄螢幕不需橫向捲動
畫面寬 320px 以上時，所有難度的管子 SHALL 都在畫面內、寬度不小於 44px，球不被裁切，頁面不需橫向捲動。一行放不下時增加行數，空間足夠時維持兩行。

#### Scenario: 窄螢幕各難度（PLAY-19）
- **WHEN** 畫面寬 320、375 或 414px，依序選擇每個難度
- **THEN** 頁寬等於畫面寬，每支管都在畫面內且寬度不小於 44px，球與空位不超出管子

#### Scenario: 分行（PLAY-21）
- **WHEN** 管子數與每行最多支數已知
- **THEN** 行數至少兩行，各行支數相差不超過一，管子順序不變；每行最多支數依可用寬度、間距與 44px 下限計算

#### Scenario: 桌面維持兩行（PLAY-22）
- **WHEN** 畫面寬 1280px，依序選擇入門、困難、噩夢、困難、入門
- **THEN** 每次都是兩行，入門 4、3 支，困難 7、6 支，噩夢 9、9 支

#### Scenario: 手機完成噩夢難度（PLAY-20）
- **WHEN** 375px 寬的觸控裝置接續噩夢難度的存檔，走一步、按「提示」、按「撤銷」，再走最後一步
- **THEN** 撤銷後沒有標示的管子；結算訊息完整顯示在畫面內並顯示「新記錄」，頁面不需橫向捲動

### Requirement: 結算遮罩蓋滿畫面
完成時 SHALL 以遮罩蓋住整個畫面，結算對話框在遮罩內、完整顯示在畫面中；按「新題目」關閉對話框並開同難度的新局，按「重玩本題」重開同一盤面。

#### Scenario: 小螢幕結算（PLAY-23）
- **WHEN** 320px 寬的觸控裝置接續噩夢難度的存檔並走完最後一步
- **THEN** 畫面四角都是遮罩，結算對話框完整在畫面內；按「新題目」後對話框消失，開始十八支管的新局

### Requirement: 操作按鈕固定在畫面下方
「重新開始」「撤銷」「提示」按鈕列 SHALL 固定在畫面底部，不必捲動就看得到；捲到底時按鈕列不遮住最後一行管子。

#### Scenario: 320px 噩夢難度（PLAY-24）
- **WHEN** 320×568 的觸控裝置選擇噩夢難度（三行，6、6、6 支）
- **THEN** 不捲動時三個按鈕完整在畫面內；捲到底時最後一支管的下緣不低於按鈕列上緣，點管子中心打到該管

### Requirement: 主題
遊戲 SHALL 提供淺色與深色主題，按右上角按鈕切換，並記住上次的選擇。主題按鈕不與標題的版本號重疊。

#### Scenario: 重新進入沿用深色（PLAY-25）
- **WHEN** 上次選了深色主題，以 React StrictMode 重新開啟
- **THEN** 頁面是深色，按鈕顯示「切換到淺色模式」

#### Scenario: 320px 標題（PLAY-24）
- **WHEN** 320×568 的觸控裝置開啟遊戲
- **THEN** 版本號右緣不超過主題按鈕左緣

### Requirement: 跨瀏覽器完整流程
桌面與手機的 Chromium、Firefox、WebKit SHALL 都能從開局走到結算，過程沒有頁面錯誤，也不需橫向捲動。

#### Scenario: 新玩家（FLOW-1）
- **WHEN** 首次開啟，切換深色、改入門難度，按「提示」並照提示走一步，撤銷，再走一步，換難度時按取消，重新整理並選擇繼續，最後按「重新開始」
- **THEN** 每一步的步數、難度、盤面與存檔一致；重新整理後保留步數、難度、盤面與深色主題；重新開始後步數為零、「撤銷」不能按

#### Scenario: 接續殘局到結算（FLOW-2）
- **WHEN** 接續入門難度、差三步完成的存檔，走完三步，再按「新題目」
- **THEN** 結算對話框完整在畫面內，步數顯示 3 並顯示「新紀錄！」，存檔已清除；按「新題目」後步數為零並顯示最佳 3 步

## Evidence and limits

| 條件 | 證據 | 狀態 |
|---|---|---|
| PLAY-1～PLAY-16 | `src/__tests__/BallSortGame.test.js` | 通過；PLAY-9、10、13～16 在修正前的程式上失敗 |
| PLAY-17、PLAY-18 | `src/__tests__/BallSortGame.test.js` | 通過；PLAY-17 的平手情形與 PLAY-18 在修正前的程式上失敗 |
| PLAY-19、PLAY-20 | `e2e/layout.spec.js`（Playwright，Chromium） | 通過；在修正前的程式上全部失敗：320px 寬頁寬 349px，375px 寬頁寬 413px |
| PLAY-21 | `src/__tests__/tubeLayout.test.js` | 通過 |
| PLAY-19（44px 下限）、PLAY-22、PLAY-23 | `e2e/layout.spec.js`（Playwright，Chromium） | 通過；在修正前的建置上 PLAY-19 每個寬度有 7 支管窄於 44px，PLAY-23 四角都不是遮罩；PLAY-22 修正前後都通過 |
| PLAY-9、PLAY-13、PLAY-15 | 2026-12-06 在 Chromium 操作本機建置：桌面 1280px 用滑鼠、手機 375px 用觸控，中等難度玩到一半、重新整理接續、玩到結算；存檔改成 `{bad` 後重新整理 | 與測試結果相同 |
| 版面寬度 | 2026-12-06 在 Chromium 觸控模擬量測本機建置的 320、375、414、600、768、800、1024、1280px，並截圖 | 各難度頁寬等於畫面寬、管寬不小於 44px；320px 寬噩夢難度三行（6、6、6）；768px 以上各難度兩行，管寬與面板寬與修正前相同 |
| PLAY-24 | `e2e/layout.spec.js`（Playwright，桌面 Chromium、Firefox、WebKit 的觸控模擬） | 通過；在修正前的 CSS 上失敗：320×568 噩夢難度按鈕列下緣 895px；標題沒有右側留白時版本號右緣 276.9px、主題按鈕左緣 262.5px |
| PLAY-25 | `src/__tests__/BallSortGame.test.js` | 通過；在修正前的程式上失敗 |
| FLOW-1、FLOW-2 | `e2e/flow.spec.js`（Playwright 開發伺服器；桌面 Chromium、Firefox、WebKit，手機 Pixel 7、iPhone 13、Firefox 375×667 觸控） | 六個專案都通過；桌面 Firefox 的 FLOW-1 在修正前的 CSS 上失敗：主題按鈕點不到 |
| PLAY-19～PLAY-23 | `e2e/layout.spec.js`（Playwright，桌面 Chromium、Firefox、WebKit） | 三種瀏覽器都通過 |
| 結算遮罩 | 2026-12-06 在 Chromium 完成噩夢難度：320px 觸控淺色、深色，1280px 滑鼠，並截圖 | 四角與上方都是遮罩，結算訊息在畫面內，沒有頁面錯誤 |
| 結算對話框（2026-12-08） | `e2e/flow.spec.js`、`e2e/layout.spec.js` 共 33 項；`src/__tests__` 共 94 項；`tests/lobby/roundtrip.ui.mjs` 桌機 1440、手機 390 各解完一局，截圖 `docs/screenshots/lobby-sso/08`、`15`、`16` | 通過 |

讀碼得出、未實測：

- 「重新開始」不詢問就換成新題，不是重玩同一題。
- 完成後按「撤銷」會回到遊戲中；只確認過按鈕可以按。
- 瀏覽器測試用 Playwright 內建的 Chromium、Firefox、WebKit 與裝置模擬，未在實體手機與 Safari 上執行。
