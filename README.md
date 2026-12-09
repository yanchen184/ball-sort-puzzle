# 試管倒球遊戲 (Ball Sort Puzzle)

一個使用 React 開發的試管倒球益智遊戲。玩家需要通過移動試管中的彩色球，將所有同顏色的球歸類到同一試管中。

## 在線演示

[ballsort.yanchen.app](https://ballsort.yanchen.app)（從遊戲王大廳 game.yanchen.app 點「倒球」卡片進入大廳帳號模式）

## 影片

| 影片 | 長度 | 內容 |
|------|------|------|
| [驗收片](https://ballsort.yanchen.app/media/ball-sort-acceptance.mp4) | 1:01 | 正式環境：大廳登入 → 點「倒球」→ 入門局玩到結算 → 戰績更新 → 登出 |
| [宣傳片](https://ballsort.yanchen.app/media/ball-sort-promo.mp4) | 0:58 | 困難盤面、提示、復原、解到結算 |

播放頁：[html.yanchen.app/ball-sort-videos](https://html.yanchen.app/ball-sort-videos/)

![宣傳片結算畫面](docs/images/vdd-promo-result.png)

錄影與剪輯腳本在 `vdd/`（Playwright 錄正式站、ffmpeg 疊字幕）：

```bash
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON vdd/record-acceptance.mjs <帳號檔> vdd/out/acceptance
node vdd/compose-acceptance.mjs vdd/out/acceptance
```

## 版本更新

- v1.11.0 - 完全重構試管佈局為嚴格的兩行，解決多管子溢出的問題
- v1.10.0 - 修正管子佈局為水平兩行排列，更加符合遊戲視覺需求
- v1.9.0 - 優化管子排列佈局為最多兩排，調整管子間距使其更密集
- v1.8.0 - 完善勝利訊息關閉按鈕樣式，優化響應式設計
- v1.7.0 - 優化佈局：限制管子最多兩排、改進獲勝動畫、調整難度選單位置
- v1.6.0 - 深色模式支持：添加黑色主題和主題切換功能
- v1.5.0 - 添加更多難度級別，新增最佳記錄功能
- v1.4.0 - 修復遊戲邏輯問題，確保最上方的球能正確移動到其他試管
- v1.3.0 - 增加不同難度級別和遊戲計時功能
- v1.2.0 - 增加遊戲存檔和提示功能
- v1.1.0 - 增加撤銷功能
- v1.0.0 - 初始版本發布

## 功能特點

* 八級難度：入門、簡單、中等、困難、專家、大師、瘋狂、噩夢（7～18 管，每級固定 3 支空管）
* 題目來自預先產生的題庫，每題都用求解器確認有解，並附參考步數
* 提示：給出下一步建議的移動
* 復原一步、重新整理後接續同一題（已走過步才詢問是否繼續）
* 第一步之後才開始計時；結算依步數與參考步數給星等
* 每色附圖形記號，色盲也能分辨
* 淺色／深色主題
* 兩種模式：本機遊戲（成績存在瀏覽器）與大廳帳號（從 game.yanchen.app 登入，戰績存在伺服器）

## 遊戲規則

類型為通用的試管倒球益智（ball sort／water sort），不是復刻特定作品；完整規則以 `openspec/specs/game-rules/spec.md` 為準。

* 點一支試管選取，再點另一支試管，把最上面的一顆球移過去
* 一次只移一顆；目標管要有空位，且是空管或頂端同色
* 每管容量 4 顆，每色 4 顆
* 每支管都是空的或裝滿 4 顆同色球即完成

## 技術堆棧

* React 18（Create React App）
* Cloudflare Worker（`server/`）：靜態網站與大廳帳號 API 同一支 Worker
* LocalStorage：本機模式的存檔與最佳成績
* Jest（單元）、Playwright（E2E、大廳流程）、Node test runner（伺服器）

## 本地開發

要在本地運行此項目，請按照以下步驟操作：

1. 克隆倉庫
   ```
   git clone https://github.com/yanchen184/ball-sort-puzzle.git
   ```

2. 安裝依賴
   ```
   cd ball-sort-puzzle
   npm install
   ```

3. 啟動開發服務器
   ```
   npm start
   ```

4. 構建生產版本
   ```
   npm run build
   ```

5. 部署：推上 main 由 `.github/workflows/deploy.yml` 用 wrangler 部署到 Cloudflare（前端與 `ball-sort-api` 同一支 Worker）；本機手動部署用 `npm run deploy`（需先 `npx wrangler login`）

## 許可證

MIT License
