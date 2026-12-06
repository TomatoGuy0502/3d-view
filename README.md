# 三視圖立體畫

看上視圖、前視圖、右視圖，在等角點陣畫板上畫出立體圖。Vite+ · Vue 3 · TypeScript。

```bash
vp dev      # 開發伺服器
vp check    # 格式、lint、型別
vp test     # 單元測試
vp run build
```

## 模組

| 位置                           | 負責                                  |
| ------------------------------ | ------------------------------------- |
| `src/game/model.ts`            | 積木模型（每格高度 + 斜坡）與形狀檢查 |
| `src/game/views.ts`            | 模型 → 三視圖與其線條                 |
| `src/game/iso.ts`              | 模型 → 等角線稿（標準答案）與著色面   |
| `src/game/lattice.ts`          | 等角點陣上的線段編碼、平移、比對      |
| `src/game/solver.ts`           | 檢查三視圖是否只有唯一解              |
| `src/game/generate.ts`         | 依模式與關卡產生固定題目              |
| `src/game/board.ts`            | 畫板座標、吸附點、對答案的差異        |
| `src/game/storage.ts`          | localStorage 存檔                     |
| `src/composables/usePuzzle.ts` | 遊戲狀態與所有操作                    |
| `src/components/`              | 標題列、三視圖面板、畫板、工具列      |

`src/game` 不依賴 Vue 或 DOM，可以直接單元測試。
