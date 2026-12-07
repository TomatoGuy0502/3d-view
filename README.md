# 三視圖立體畫

看上視圖、前視圖、右視圖，在等角點陣畫板上畫出立體圖。Vite+ · Vue 3 · TypeScript。

```bash
vp dev      # 開發伺服器
vp check    # 格式、lint、型別
vp test     # 單元測試
vp run build
```

## 玩法

| 玩法     | 題目   | 作答                                      |
| -------- | ------ | ----------------------------------------- |
| 畫立體圖 | 三視圖 | 在等角點陣上畫線                          |
| 畫三視圖 | 立體圖 | 在三個格子上畫線                          |
| 堆積木   | 三視圖 | 在 4×4 地板上點格子疊方塊（只有方塊難度） |

三種玩法各有自己的一套題目，同一關不會出現相同的形狀。「畫三視圖」只出每一疊頂面都看得到的形狀。

## 模組

| 位置                                                              | 負責                                                                                                                   |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `src/game/model.ts`                                               | 積木模型（每格高度 + 斜坡）、形狀檢查、裁切、頂面可見性                                                                |
| `src/game/views.ts`                                               | 模型 → 三視圖與其線條                                                                                                  |
| `src/game/viewsLayout.ts`                                         | 三視圖在同一張圖上的排版                                                                                               |
| `src/game/viewDrawing.ts`                                         | 三視圖格子上的線段編碼與標準答案                                                                                       |
| `src/game/iso.ts`                                                 | 模型 → 等角線稿（標準答案）與著色面                                                                                    |
| `src/game/lattice.ts`                                             | 等角點陣上的線段編碼、平移、比對                                                                                       |
| `src/game/solver.ts`                                              | 檢查三視圖是否只有唯一解                                                                                               |
| `src/game/generate.ts`                                            | 依模式與關卡產生固定題目                                                                                               |
| `src/game/board.ts`                                               | 等角畫板座標、吸附點、對答案的差異                                                                                     |
| `src/game/progress.ts`                                            | 進度：上次的關卡、過關標記、未完成的作答（存檔格式只在這裡）                                                           |
| `src/composables/useGame.ts`                                      | 三種玩法共用的狀態：玩法、難度、關卡、題目、訊息；`startGame` 接上存檔與網址（`src/main.ts` 給瀏覽器的，測試給自己的） |
| `src/composables/sheet.ts`                                        | 三種玩法共用的作答邏輯：復原、存檔、對答案、顯示答案                                                                   |
| `src/composables/lineSheet.ts`                                    | 畫線作答（畫立體圖、畫三視圖）：筆畫、提示                                                                             |
| `src/composables/useStroke.ts`                                    | 在畫板上按下、拖曳、放開：畫到經過的點、橡皮擦、一筆一步復原                                                           |
| `src/composables/useDrawing.ts` / `useReverse.ts` / `useBuild.ts` | 各玩法自己的作答                                                                                                       |
| `src/components/`                                                 | 標題列、題目面板（三視圖 / 立體圖）、三種作答板、工具列                                                                |
| `test/`                                                           | 單元測試（`vp test`）                                                                                                  |

`src/game` 不依賴 Vue 或 DOM，可以直接單元測試。
