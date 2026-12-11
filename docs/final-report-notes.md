# 期末簡報素材（final-report-notes）

12/21 繳交的簡報 PDF 和 3 分鐘影片用的素材；12/22 Gather.town 分享是投稿擇優（D91）。只列重點和數據，每項後面的【】是出處，要細節時去那裡查。
整理日期：2026-12-11，12-12 補上完整測試的結果。

---

## 1. 專案一句話與規模

- AI 個人化英文打字冒險遊戲：記錄每次按鍵，找出最弱的字母和字母組合，請 LLM 針對弱點出題。【README.md、docs/proposal.md】
- 從作業五的單檔版（`legacy/index.html`）改寫成 React + TypeScript + Supabase。【docs/ROADMAP.md 階段 1】
- 開發期間：2026-11-14～12-13（功能凍結）；到 12-12 約 82 個 commit，50 個測試檔、578 個單元測試。【git log、`npm run test`】
- 線上版：https://ctycet.github.io/typing-paws-2/【README.md】

## 2. LLM 出題評估：v1／v2 數據

做法：固定 12 個案例（3 難度 × 常見／罕見弱點組合），每家各跑一次，temperature 0.9，逾時 8 秒。
單次執行、數字會起伏，差距小時不代表真的有差。【docs/llm-eval.md 開頭、DECISIONS D66】

| prompt | 驗證規則 | Groq `gpt-oss-120b` 案例合格 | Gemini `3.5-flash-lite` 案例合格 | 日期 |
|---|---|---|---|---|
| v1 | 基本 | 12/12（題目 98.3%） | 8/12（題目 89.6%；503 ×3） | 11-16 |
| v1 | 基本＋常用字 | 8/12（題目 75.7%；HTTP 400 ×3） | 6/12（題目 81.9%；503 ×5） | 11-16 |
| v2 | 基本＋常用字 | **12/12**（題目 82.9%） | 7/12（題目 91.9%；503 ×5） | 11-16 |
| v2 | 基本＋常用字＋主題字（線上規則） | **11/12**（題目 80.9%） | 4/12（題目 90.8%；503 ×5、逾時 ×3） | 11-23 |

【docs/llm-eval.md「各版本比較」，原始數字在 docs/llm-eval.json】

重點：
- 加了常用字檢查後，v1 的合格率明顯掉（Groq 12/12 → 8/12，`rare_word` 46 個）；v2 要求「國中生認得的常用字」後回到 12/12。【docs/llm-eval.md】
- Gemini 的題目合格率其實比較高（約 90%），輸是輸在「呼叫失敗」：503 high demand 和逾時。【docs/llm-eval.md「呼叫失敗的回應內容」】
- 平均延遲：Groq 約 2.6～3.1 秒，Gemini 約 1.9～3.7 秒（11-23 那輪因為逾時拉高）。【docs/llm-eval.md】
- v1 困難難度＋數字符號弱點（`4 ; th`）：Gemini 30 題只有 7 題合格（太長），Groq 27 題。【docs/DEVLOG.md 階段 4】
- Groq 唯一沒過的案例：v2 簡單 `in` `th`，30 題裡 23 題重複，只剩 6 題。→ 之後簡單難度改成 20 題（D80）。【docs/llm-eval.md、DECISIONS D80】
- 注意：11-23 之後的修改（簡單 20 題、通用放行清單）沒有重跑評估，表上最後的數字是修改前的。【DECISIONS D81】

## 3. 主力對調的理由（Gemini → Groq）

- 原本：主力 Gemini、備援 Groq（11-16 由專案負責人決定）。【DECISIONS D55】
- 11-23 對調成主力 Groq、備援 Gemini。【DECISIONS D72】
  - v2 評估 Groq 12/12，Gemini 有 5 次 HTTP 503（"This model is currently experiencing high demand"）。
  - 11-23 重跑，Gemini 又是 503 ×5、逾時 ×3，只有 4/12 合格；Groq 11/12。
  - Groq 的每日免費額度也比較多；Gemini 的額度是整個專案共用（約 15 RPM、500 次／天）。
- 失敗順序：Groq（8 秒）→ Gemini（8 秒）→ 內建字庫；前端最多等 20 秒，遊戲不會卡住。【DECISIONS D61、D72】
- 可以講的觀點：「題目品質高」不等於「服務可用」，線上服務要看的是案例合格率（含呼叫失敗），不是題目合格率。

## 4. 常用字檢查的誤殺例子

- 為什麼加：驗證只檢查格式，檢查不了是不是正常英文字，實測出現 `quoth` 這種冷僻字。【DECISIONS D64】
- 做法：2 萬字常用字表（OpenSubtitles 詞頻 ∩ SCOWL 10～50），接受複數、過去式等規則變化；只在 Edge Function 檢查。【DECISIONS D73】
- 擋對的（真的不適合國中生或根本不是字）：`inthr`、`theth`、`th`、`fieldtrip`、`riverlet`、`treant`、`quorum`、`jink`。【docs/llm-eval.md「被判為冷僻字的字」】
- 誤殺（正常、看得懂的字）：`pixel`、`kayak`、`thicken`、`javelin`、`ember`、`thunderous`、`southward`、`xylophone`、`zany`、`zippy`、`doze`、`max`、`theorem`、`thursday`。【DECISIONS D73】
- 系統性漏洞：SCOWL 把星期、月份當專有名詞（大寫開頭），所以 `thursday` 這類字全部不在表上。【DECISIONS D73、docs/DEVLOG.md 階段 4 收尾】
- 主題字白名單效果比預期小：每主題 47～50 字，但幾乎都已在常用字表上，真正多放行的只有 12 個（starship、jupiter、quasar、whiteboard…）。【DECISIONS D73】
- 最後的解法：全主題通用的放行清單 = 7 個星期＋12 個月份＋評估中被誤殺的 16 個字。【DECISIONS D73、theme-words.ts 的 `EXTRA_WORDS`】
- 可以講的觀點：規則式過濾一定有誤殺和漏網的取捨；這裡選「寧可擋掉」，因為題目不夠時還有備援和內建字庫。

## 5. 怪物設定：LLM 版 vs 人工定案版

- LLM 版：Groq `gpt-oss-120b`、prompt `monster-v1`，一個主題呼叫一次，通過驗證（名字 2～12 字、台詞 6～30 字、弱點 1～2 個字母）。
  產生時間 2026-11-23。【docs/monster-profiles-llm.json、DECISIONS D86】
- 改成人工定案的理由【DECISIONS D89】：
  - LLM 版是在還沒有生圖計畫時產生的，怪物種類和生圖計畫對不上（例：04 LLM 是「糖果小鼠」，生圖計畫是「果凍史萊姆」）。
  - 弱點 `s` 重複 4 次（01、06、07、10），校園主題還有 `s`、`c`、`te`，缺乏變化。
  - 幾句台詞不通順（例：「香噴噴的挑釁，打不出字我就變硬！」「挑戰我，輸的只能寫星星！」）。
- 對照例子【docs/monster-profiles-llm.json vs src/game/monster-profiles.json】：

| 編號 | LLM 版 | 人工定案版 |
|---|---|---|
| 01 | 鬧鐘小叮「嗶嗶作響，快打字把我關掉！」弱點 s | 失蹤襪子怪「你的另一隻襪子？早就被我藏起來啦！」弱點 k |
| 03 | 洗衣大魔王「旋轉旋轉，打字快點把我洗走！」弱點 w | 髒衣服山大王「臭襪子大軍集合！今天誰都別想洗衣服！」弱點 w |
| 06 | 星辰大魔王「挑戰我，輸的只能寫星星！」弱點 s | 小火龍「別看我小，一口火就燒掉你的 Combo！」弱點 f |
| 08 | 彈跳隕石鼠「哎呀呀，你打錯字我就彈跳！快快快！」弱點 r | 隕石怪「轟隆隆！我要從天而降砸亂你的鍵盤！」弱點 r |
| 12 | 考試大魔王「答對我才能通過，快打出正確單字！」弱點 te | Deadline 龍王「吼！截止時間就要到了！」弱點 dn |

- 人工版的特點：12 隻的弱點字母都不同，多半和名字有關（小火龍 f、隕石怪 r、小 Bug 蟲 b g、Deadline 龍王 d n）；台詞多半提到打字、鍵盤或 Combo。
- 校園主題（10～12）沿用 1.0 版的小 Bug 蟲、Typo 幽靈、Deadline 龍王，作為作業五的延續。【DECISIONS D88】
- 驗證規則的名字上限從 8 放寬到 12，因為「Deadline 龍王」是 11 個字元。【DECISIONS D86、D89】
- 可以講的觀點：LLM 適合產生草稿和大量選項，但要和其他素材（立繪）一致、要有整體設計時，人工定案比較快。

## 6. 開發中遇到的主要問題和解法

| 問題 | 解法 | 出處 |
|---|---|---|
| 1.0 和 2.0 同網域，localStorage 共用，寫錯鍵會弄壞 1.0 的紀錄 | 2.0 的鍵一律 `typingPaws2.` 開頭；1.0 的資料只在「匯入舊紀錄」讀取；Supabase 的登入狀態鍵也改名 | DEVLOG 階段 1、3 |
| 怎麼確認外觀和 1.0 一樣 | `scripts/compare-legacy.mjs` 用 Playwright 截圖並排比對像素 | DEVLOG 階段 1 |
| 原始按鍵紀錄太大（一場 300～600 次） | 只存「每場、每個鍵」的彙整統計（總和而非平均，可跨場次相加） | DECISIONS D1、D2 |
| 暫停時間不能算進按鍵間隔 | 時間由戰鬥 reducer 自己累計，暫停時不前進，暫停後第一鍵不計時 | DECISIONS D7、D8 |
| 沒有 Docker，跑不了本機 Supabase 和 `functions serve` | 用 PGlite 在 Node 裡跑 migration 測 RLS；Edge Function 流程寫成不依賴 Deno 的純 TypeScript，用假 LLM 測 | DEVLOG 階段 3、4 |
| 「清除紀錄」在兩台裝置之間會復活（合併時取聯集，另一台又傳回來） | 改成「雲端說了算，但還沒上傳的留著」，用待上傳清單分辨 | DEVLOG 階段 3 |
| 同時送很多請求可能超過每日上限 | 資料庫函式＋advisory lock，檢查和佔用一次完成 | DECISIONS D60、DEVLOG 階段 4 |
| StrictMode 讓 effect 跑兩次，會扣兩次 AI 額度 | 改成按下難度卡片時才送請求 | DEVLOG 階段 4 |
| Gemini 一直 503 | 主力對調，備援接住 | DECISIONS D72 |
| 常用字表誤殺星期、月份 | 通用放行清單 | DECISIONS D73 |
| 首頁 JS 超過 300 kB 目標 | Chart.js、supabase-js、儀表板改成動態載入；Phosphor 圖示只取 path（直接 import 會從 284 kB 變 426 kB）；最後上限放寬到 320 kB | DECISIONS D53、D54、D90 |
| emoji 在不同裝置長得不一樣、和 SVG 勇者風格不搭 | 全部換成 Phosphor Duotone 圖示和貼紙風 StickerIcon | DECISIONS D90 |
| rembg 把白色怪物的身體一起去掉（01、03、06、11 看得到後面的草地），08 腳下留白色橢圓；白底的開場視窗看不出來，放到競技場才發現 | 程式修正：從邊界灌水找背景、補回被外框圍住的洞（外框有缺口時先膨脹 3 px）；08 在腳下區域做斷開去掉細線。修正前後對照圖 `docs/monster-cutout-before/comparison.png` | DECISIONS D93 |
| 對話因為用量上限中斷兩次 | 每個項目各自 commit、純函式先寫並有測試，中斷後可以接著做 | DEVLOG 階段 1、4 收尾 |

## 6-1. 完整測試（12/12）發現的問題

功能凍結後照 `docs/test-plan.md` 測完，大部分正常，修了三個問題。【docs/test-plan.md「問題紀錄」】

| 問題 | 原因 | 解法 | 結果 |
|---|---|---|---|
| **手機鍵盤蓋住題目**（Android Chrome）：鍵盤佔掉下半個螢幕；往下滑到題目後，一打字畫面又彈回上方 | 叫出手機鍵盤用的隱藏輸入框寫了 `top: 0`，但題目面板不是它的定位基準，所以輸入框其實在整頁最上面；瀏覽器每次輸入都會捲到輸入框的位置 | 輸入框放進題目面板正中間（字級 16px，避免 iOS 放大畫面）；用 visualViewport 偵測鍵盤（可見高度變矮超過 120 px 或 20%，只看觸控裝置，`src/game/viewport.ts` 有單元測試），打開時切成精簡排版（拿掉頂部數據、雲和說明，縮小競技場和角色）並把題目捲進畫面；viewport 加 `interactive-widget=resizes-content` | Playwright 模擬 390×800＋鍵盤 350／420 px 通過，Android 實測通過 |
| **特訓紀錄造成誤會**：困難卡片寫「尚未通關・通關 0 次」，戰績表卻有一筆困難通關 66 WPM | 那筆是弱點特訓（`game_records.mode = training`）。特訓的場次刻意不算最佳紀錄（題目不同，比較不公平，D70），但戰績表和走勢圖都沒有標出模式，看起來像矛盾 | 戰績表難度旁加紫色「特訓」標籤；WPM 走勢圖照樣畫特訓的場次，但改成同色的紫點，圖例加「紫點＝特訓」 | 查資料庫確認那筆是 training，不是 bug |
| **GitHub 登出後無法切換帳號**：登出再登入，會直接用原本的 GitHub 帳號 | 遊戲的登出只登出這個網站；瀏覽器裡的 GitHub 還是登入狀態，GitHub OAuth 會直接沿用（正常行為，不是 bug） | 登入按鈕下方加小字「要切換帳號，請先到 github.com 登出」；GitHub 登入帶 `prompt=select_account`（GitHub 文件有這個參數，會強制顯示選帳號畫面；先呼叫 Supabase 的 `/auth/v1/authorize` 確認它會把參數原樣轉給 GitHub） | 提示文字已上線；選帳號畫面未實測 |

可以講的觀點：
- 三個問題都是自動測試抓不到的：jsdom 沒有手機鍵盤；資料本身沒錯，錯在「畫面讓人誤會」；OAuth 的行為牽涉到外部網站。真機和真人測試還是必要。
- 第二個問題先查程式（會改最佳紀錄的地方都只取最大值，只有特訓會被跳過），再用資料庫確認，沒有直接猜是 bug 就改。

## 7. 取捨與限制

**刻意的取捨**
- AI 故事模式、AI 每週建議沒做：時間不足，優先確保已完成功能的穩定；儀表板仍有規則產生的弱點分析。【DECISIONS D91、D77】
- 每日挑戰排行榜、雙人對戰、玩家自訂怪物沒做：需要多人測試、和生成式 AI 主題關係較遠、即時生圖的費用與內容過濾。【DECISIONS D79】
- 怪物圖片打包進網站，不用 Storage／資料表：12 張圖固定，少一個會失敗的網路請求。【DECISIONS D84】
- 怪物設定在開發時生成一次，遊戲執行時不呼叫 LLM。【DECISIONS D86】
- 訪客不能用 AI：免費額度整個專案共用，沒登入就無法限制每人用量。【DECISIONS D57】
- 每人每天 10 次，快取命中和生成失敗都不算；快取 24 小時、所有玩家共用（只有題目，沒有玩家資料）。【DECISIONS D60、D62】
- local-first：畫面永遠讀本機資料，雲端只是同步對象，斷網照樣能玩。【DECISIONS D6】
- prompt 到 v2 為止不再迭代，時間留給 AI 怪物。【DECISIONS D81】
- 怪物弱點：含任一弱點字母傷害 ×1.5，出現幾次都只加成一次，規則好講。【DECISIONS D92】

**已知的限制**
- 評估每個案例只跑一次（temperature 0.9），沒有多次取平均；v2 最後的修改沒有重跑評估。【DECISIONS D66、D81】
- 驗證只檢查格式和常用字表，無法判斷題目「好不好練」；常用字表本身有誤殺。【DECISIONS D64、D73】
- 只存彙整統計，分析不了「把 a 打成 s」這種混淆配對。【DECISIONS D1】
- 反應時間的解析度約 16 ms（一個畫面更新）。【DECISIONS D7】
- Groq 的 HTTP 400 原因沒有確認（沒有重現）。【DECISIONS D75】
- 沒有整個專案每天的總量上限，靠供應商自己的 429。【DECISIONS D60】

## 8. 還要補的素材（12/13 前）

- 去背修正前後對照：`docs/monster-cutout-before/comparison.png`（已完成，D93）。可以講的觀點：生成式 AI 的輸出要放在「實際使用的場景」裡驗證，白底預覽看起來沒問題。
- 怪物立繪 12 張與生圖紀錄：模型 `stabilityai/stable-diffusion-xl-base-1.0`、diffusers 在 Google Colab（T4 GPU）執行、每隻 4 張候選圖人工挑選、rembg 去背（已確定，README）；還要補每隻的提示詞、seed、候選圖對照。【docs/monster-art.md 第五節「報告素材」】
- 線上 `ai_usage` 的實際數據（呼叫次數、`source` 分布、快取命中率），可以用 SQL Editor 查。【DECISIONS D65、DEVLOG 階段 4 收尾的 SQL】
- 11.1～11.3 的測試結果（完整測試的結果和問題在 `docs/test-plan.md`，重點在本文件 6-1）、同學試玩回饋。【ROADMAP 收尾】
