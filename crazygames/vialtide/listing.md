# Vialtide — CrazyGames listing

照表格逐欄貼到 CrazyGames 開發者後台的上傳表單。文案是英文；遊戲依瀏覽器語系自動切英文／繁中，其他語系用英文。

| 欄位 | 內容 |
|---|---|
| Game name | Vialtide |
| Upload | `crazygames/vialtide/vialtide-crazygames.zip`（HTML5，index.html 在根目錄；6 個檔、解壓 0.3 MB；首次下載 272 KB 遊戲 + 29 KB SDK） |
| Category | Puzzle |
| Tags | `puzzle`, `sorting`, `logic`, `relaxing`, `brain`, `casual`, `daily`, `mobile` |
| Orientation | Landscape（直向手機也可玩） |
| Devices | Desktop + Mobile（滑鼠、鍵盤或觸控） |
| Languages | English, Chinese (Traditional) |
| Ads | rewarded（玩家自己按，兩次之間至少 45 秒）：+1 空瓶（每關一次，該關最高 2★）、+2 提示、+5 復原。midgame：每過 3 關按 Next 時，至少間隔 3 分鐘。happytime：過關時 |
| Covers | `covers/cover-1920x1080.png`、`covers/cover-800x1200.png`、`covers/cover-800x800.png` |

## Short description

Pour shimmering tide pearls into matching vials across ten hand-painted ocean chapters. Thaw frozen vials, seal every vial and beat the target move count.

## Description

Vialtide is a calm sorting puzzle with a twist. Tap a vial to tilt it and lift its top pearl, tap another to pour it over in an arc — a pearl can only land in an empty vial or on a pearl of the same colour. Fill a vial with one colour and it seals with a golden cap; seal them all to clear the tide and set off fireworks.

Frost vials change the plan: a frozen vial can't give or take orbs until enough other vials are complete, so you have to choose which colours to finish first.

- 200 hand-checked levels in ten ocean chapters — lagoon shallows, coral reef, kelp forest, sunset tide pools, lighthouse cove, sunken wreck, glacier sea, glow bay, volcanic vents and the deep trench. Every 20 levels the scene changes.
- Every level is verified solvable and has a target move count.
- Earn up to 3 stars per level by finishing close to the target.
- Daily Tide: a fresh level every day, plus three daily goals that pay out hints.
- Login streak rewards and seven colour themes to unlock with stars and streaks.
- Stuck? Use a hint, undo, or add an extra empty vial.
- Progress is saved automatically. A short in-game tip shows the first move and can be skipped.

## Controls

- Mouse / touch: tap a vial to pick up its top orb, tap another vial to drop it
- Keyboard: ← → choose a vial, Enter or Space pick / drop, 1–9 and 0 select a vial directly, Esc cancel
- U undo, H hint, R restart

## 留存設計（做了什麼、為什麼）

| 時間尺度 | 設計 | 為什麼 |
|---|---|---|
| 單局 10 秒內 | 選瓶傾斜、珠子拋物線落入、封瓶金蓋＋玻璃音、過關煙火 | 每一步都有看得到、聽得到的回饋，倒球本身就好玩，不只是解題 |
| 一次玩 10 分鐘以上 | 每 20 關換一個海洋章節場景，標題列顯示「Ch. n · 場景名」；星星解鎖配色主題 | 玩家知道再過幾關就會看到新場景，有明確的下一個目標 |
| 明天再回來 | Daily Tide 每日一關（場景依日期輪替）、三個每日目標發提示、連續登入獎勵 | 每天有新內容與累積中的連續天數，中斷會損失 |
