## 1. 保全

- [x] 1.1 推送 `backup/20261206/*` annotated tag，保全 `gh-pages`、`main`、`v1.9.0-update`、`v1.10.0-update`、`v1.11.0-update`

## 2. 遊戲

- [x] 2.1 存檔與最佳成績讀取加格式檢查，無效時清除
- [x] 2.2 換難度與重新開始改為明確傳入難度，移除監聽難度的 effect
- [x] 2.3 完成時清除進度，勝利判定改在移動後
- [x] 2.4 缺口測試 PLAY-G1～G3 改寫為 PLAY-9～PLAY-16

## 3. 建置

- [x] 3.1 清除 ESLint 警告，`build` script 拿掉 `CI=false`
- [x] 3.2 提交 lockfile、新增 `.gitignore`、補 favicon
- [x] 3.3 `deploy.yml` 改用 `npm ci` 並先測試；新增 PR 用的 `ci.yml`

## 4. 驗證

- [x] 4.1 `CI=true` 跑測試與建置（Git Bash、Windows PowerShell）
- [x] 4.2 Chromium 桌面 1280px 與手機 375px：中等難度玩到一半、重新整理接續、完成；損壞存檔可開啟
