## Why

上一個變更讓窄螢幕不需橫向捲動，但管子靠縮窄塞進兩行，觸控目標過小；結算遮罩也只蓋住訊息框。2026-12-06 在 Chromium 以觸控模擬量測修正前的建置：

- 320px 寬時管子最窄：噩夢難度 22.4px，大師、瘋狂難度 25.9px，其餘難度 32px；375px 寬時噩夢難度 26.5px，414px 寬時 30.9px。
- 完成後，畫面四角 `elementFromPoint` 都打到遊戲畫面而不是遮罩（320px 淺色、深色，1280px）。遮罩是 `.win-message::before` 的 `position: fixed`，而 `.win-message` 有 `transform`，fixed 元素因此以訊息框為定位基準。

## What Changes

- 管子最小寬度 44px（`Tube.css` 的 `.tube { min-width: 44px }`）。一行放不下時增加行數、各行平均分配（17 支在 320px 寬為 6、6、5），空間足夠時維持原本兩行。
- 每行能放幾支由外框（`.ball-sort-frame`，寬度上限 1200px）寬度扣掉面板與管子容器的左右內距算出；不量面板本身，因為面板寬度隨管子排法改變。768px 以上各難度的行數、管寬、面板寬與修正前相同。
- 結算改為獨立的 `.win-overlay`（`position: fixed; inset: 0`）包住訊息框，遮罩蓋滿畫面，訊息框在遮罩內置中，矮螢幕可捲動。
- 480px 以下縮小面板與管子容器內距，資訊列改為 `box-sizing: border-box` 以免超出面板。

## Impact

- 程式：`src/components/BallSortGame.js`、`src/components/BallSortGame.css`、`src/components/Tube.css`、`src/App.css`，新增 `src/utils/tubeLayout.js`、`src/hooks/useTubesPerRow.js`
- 測試：新增 `src/__tests__/tubeLayout.test.js`；`e2e/layout.spec.js` 新增 PLAY-22、PLAY-23，PLAY-19 加上管寬下限
- 窄螢幕高難度改為三行，畫面變長；320px 寬噩夢難度需要捲動頁面才看得到按鈕列。
