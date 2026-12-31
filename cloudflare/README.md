# 雲夢問道 — Cloudflare 多人連線後端部署說明

使用 **Cloudflare Workers + Durable Objects（SQLite 免費方案相容）+ WebSocket Hibernation API** 實作，無需額外 npm 套件即可部署。

## 核心設計：唯一名字 = ID 記錄
- 每位玩家的道號會正規化（`NFKC` + 去頭尾空白 + 小寫，`2～16` 字）作為 `PlayerRecord` Durable Object 的唯一鍵 `idFromName(normName)`。
- **登入＝道號＋密碼**，任何電腦都可以。密碼是剛好 4 個任意字元；沒設定過的帳號一律是 `0000`。只存加鹽雜湊。連錯 5 次鎖 60 秒，之後每次加倍（最長 15 分鐘）。
- 登入成功簽發隨機 `token`（存在瀏覽器），同一台電腦之後可不輸入密碼。另一台電腦登入時，伺服器先請舊電腦存檔、再請它離線，舊 token 立即失效，不能再覆寫存檔。
- 同一個頻道由 `WorldRoom` Durable Object 負責位置、動作、聊天、怪物同步（轉送主持者的廣播與其他人的傷害）與 GM 指令。

## GM 帳號
- GM 的道號寫在 `worker.mjs` 的 `GM_ID`；密碼**只**放在 Worker 的 secret `GM_PASSWORD`（4 個字元），不寫進程式碼。沒有設定這個 secret 時，GM 帳號無法登入。
- 設定方式（擇一）：
  - Cloudflare 後台 → Workers & Pages → `sky` → Settings → Variables and Secrets → Add → Type 選 **Secret**、名稱 `GM_PASSWORD`、值填 GM 密碼 → Deploy。
  - 在 `cloudflare/` 執行 `npx wrangler secret put GM_PASSWORD`，再輸入密碼。
- 權限由伺服器認定：WebSocket 建立時依登入結果標記，之後每個 `gm` 指令都檢查這個標記，客戶端無法自稱 GM。

## 遊戲網頁也由這個 Worker 提供
- 開 `https://sky.<你的帳號>.workers.dev/` 就是遊戲；`/api/*`、`/ws` 仍是連線後端。
- 部署時 `copy-site.mjs` 會把倉庫根目錄的 `index.html` 複製進 `public/`（不進版本庫）。只有 `public/` 裡的檔案會公開。
- 單檔上限 25 MiB。

## 一鍵部署步驟
```bash
cd cloudflare
npx wrangler login
npx wrangler deploy
```
部署完成後會取得類似以下的網址：
```
https://yunmeng-mp.<你的帳號>.workers.dev
```

## 遊戲內連線方式
1. 標題畫面選「官方 MMOG」，輸入**道號**與**密碼**（第一次用 `0000`），按「登入仙途」。
2. 進入遊戲後，左上角「選單」→「連線」可以更改密碼、換頻道、手動上傳存檔。

> 提示：你也可以在載入遊戲前預先指定全域變數 `window.XX_MP_URL = 'https://yunmeng-mp.<你的帳號>.workers.dev';`，玩家進入後只需輸入道號即可直接連線。
