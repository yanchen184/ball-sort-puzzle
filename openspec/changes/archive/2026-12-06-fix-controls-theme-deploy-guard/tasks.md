## 1. 遊戲

- [x] 1.1 按鈕列固定在畫面底部
- [x] 1.2 主題按鈕不用 transform 置中
- [x] 1.3 主題在 `useState` 初始值讀取
- [x] 1.4 標題左右留白，主題按鈕不蓋住版本號

## 2. 部署

- [x] 2.1 `deploy.yml` 改為手動觸發並需確認字串
- [x] 2.2 `ci.yml` 安裝三種瀏覽器

## 3. 測試

- [x] 3.1 單元測試 DELIVERY-1、DELIVERY-2、PLAY-25
- [x] 3.2 Playwright PLAY-24、FLOW-1、FLOW-2；設定桌面與手機共六個專案

## 4. 驗證

- [x] 4.1 DELIVERY-1 在原本的 `deploy.yml` 上失敗；PLAY-25 在修正前的程式上失敗；PLAY-24 與桌面 Firefox 的 FLOW-1 在修正前的 CSS 上失敗
- [x] 4.2 `CI=true` 跑單元測試、建置與六個 Playwright 專案
