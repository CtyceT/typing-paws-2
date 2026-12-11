# 喵喵打字大冒險 2.0（Typing Paws 2.0）

AI 個人化英文打字冒險遊戲。TAICA「生成式AI：文字與圖像生成的原理與實務」課程的期末專案，
由作業五的單檔版《喵喵打字大冒險》擴充而來。

- **2.0 線上版**：https://ctycet.github.io/typing-paws-2/
- 1.0 線上版（作業五）：https://ctycet.github.io/typing-paws/

## 專案介紹

打字遊戲通常是固定字庫，練到最後是「背題目」，不是練到自己真正不熟的鍵。
2.0 會記錄每一次按鍵，找出你最常打錯、反應最慢的字母和字母組合，再請 LLM 針對這些弱點出題。

| 功能 | 說明 |
|---|---|
| 經典闖關 | 1.0 的玩法完整搬到 React：三關打怪、Combo 倍率、怪物蓄力反擊、星等結算 |
| 數據儀表板 | 鍵盤熱力圖（依錯誤率上色）、WPM／準確率趨勢圖、弱點排行榜 |
| 弱點特訓（LLM） | 依你最弱的 3 個鍵和選的主題（日常、奇幻、太空、校園），由 LLM 生成題目；結算比較這場和之前的錯誤率 |
| AI 怪物 | 12 隻怪物（4 主題 × 2 小怪＋1 魔王），立繪用 text-to-image 模型生成；每隻有弱點字母，題目含弱點字母時傷害 ×1.5 |
| 帳號與雲端紀錄 | GitHub 登入後戰績和按鍵統計同步到雲端；不登入也能玩（訪客模式，資料只存在瀏覽器） |

保留 1.0 已經處理好的細節：輸入法（注音）防呆、全形轉半形、Caps Lock 提醒、暫停時不計時、切換分頁自動暫停。

### 怎麼玩

1. 選一隻勇者（喵喵、柴柴、兔兔、熊熊）和難度，按 Enter 開打。
2. 照著畫面上的英文打字：打完一個字就攻擊怪物，連續打對累積 Combo（每 10 下倍率 +0.5，最高 ×3）。
   怪物的黃色蓄力條滿了會攻擊你，打錯字會讓它蓄力更快。
3. 題目面板上的黃色膠囊是這隻怪物的弱點，含弱點字母的字傷害 ×1.5。
4. 打過幾場（至少 100 次按鍵）之後，登入就可以用「弱點特訓」。

請用英文輸入法；戰鬥中按 Esc 暫停。玩過 1.0 的話，第一次開啟 2.0 會問要不要匯入舊紀錄（1.0 的紀錄不會被改動）。

## 架構

```mermaid
flowchart LR
  subgraph FE["前端（GitHub Pages）"]
    UI["React 畫面<br/>選單、戰鬥、結算、儀表板"]
    GAME["src/game/ 純函式<br/>打字判定、Combo、傷害、弱點分析"]
    LS[("localStorage<br/>typingPaws2.*")]
    IMG["怪物立繪 WebP<br/>（打包進網站）"]
  end
  subgraph BE["後端（Supabase）"]
    AUTH["Auth<br/>GitHub 登入"]
    DB[("PostgreSQL＋RLS<br/>戰績、按鍵統計<br/>AI 用量、題庫快取")]
    EF["Edge Function<br/>training-words"]
  end
  subgraph AI["生成式 AI"]
    GROQ["Groq gpt-oss-120b<br/>（主力）"]
    GEM["Gemini 3.5 Flash-Lite<br/>（備援）"]
  end
  UI --> GAME
  UI <--> LS
  UI --> IMG
  UI <-->|"登入、同步（anon key）"| AUTH
  UI <-->|"RLS 保護"| DB
  UI -->|"弱點＋主題＋難度"| EF
  EF -->|"每人每日 10 次、快取 24 小時"| DB
  EF -->|"prompt v2"| GROQ
  EF -.->|"Groq 失敗或逾時"| GEM
```

- **前端永遠不碰 API 金鑰**：LLM 只從 Edge Function 呼叫，金鑰存在 Supabase secrets；前端只有公開的 publishable key，資料靠 Row Level Security 保護。
- **AI 失敗不會卡住遊戲**：Groq（8 秒逾時）→ Gemini（8 秒逾時）→ 內建字庫。LLM 的輸出都要驗證（JSON 格式、只允許可列印 ASCII、長度、禁用字、常用字表），不合格就換下一個。
- **local-first**：畫面永遠讀本機的資料，登入後才在背景跟雲端同步，斷網也能玩。
- 遊戲核心邏輯都是 `src/game/` 的純函式，有單元測試；React 元件只負責畫面。

## 使用的生成式 AI

| 用途 | 模型／工具 | 何時呼叫 |
|---|---|---|
| 弱點特訓出題（主力） | Groq `openai/gpt-oss-120b` | 玩家開始特訓時，經 Edge Function 呼叫（prompt v2） |
| 弱點特訓出題（備援） | Google Gemini `gemini-3.5-flash-lite` | Groq 失敗、逾時或輸出不合格時 |
| 怪物名字、台詞、弱點 | Groq `openai/gpt-oss-120b`（`scripts/gen-monsters.mjs`） | 開發時產生一次草稿，之後由專案負責人手動定案；遊戲執行時不呼叫 |
| 怪物立繪 | `stabilityai/stable-diffusion-xl-base-1.0`，用 diffusers 在 Google Colab（T4 GPU）執行；`rembg` 去背 | 開發時由專案負責人生成：每隻 4 張候選圖人工挑選，提示詞見 `docs/monster-art.md` |

LLM 選型與評估結果在 `docs/llm-eval.md`，各項決定的理由在 `docs/DECISIONS.md`（D55～D82）。

## 本機啟動

需要 Node.js 26（見 `.nvmrc`）。

```bash
npm install
npm run dev     # 開 http://localhost:5173/typing-paws-2/
```

不設定任何東西也能玩（訪客模式）。要在本機測登入和雲端同步：

1. 複製 `.env.example` 成 `.env.local`，填入自己 Supabase 專案的 URL 和 publishable key。
2. 套用資料表：`npx supabase link --project-ref <專案代號>`，再 `npx supabase db push`（migration 在 `supabase/migrations/`）。
3. 弱點特訓需要部署 Edge Function：`npx supabase functions deploy training-words`，
   並用 `npx supabase secrets set GROQ_API_KEY=... GEMINI_API_KEY=...` 設定金鑰（金鑰不要放進 `.env.local`）。

其他指令：

```bash
npm run test           # Vitest 單元測試
npm run lint           # ESLint
npm run build          # 型別檢查＋建置到 dist/
npm run check:bundle   # 檢查打包結果裡沒有秘密金鑰
```

push 到 `main` 後，GitHub Actions 會跑 lint、test、build 並自動部署到 GitHub Pages。

## 技術棧

- 前端：React + TypeScript + Vite，純 CSS／CSS Modules；圖表用 Chart.js（react-chartjs-2），圖示用 Phosphor Icons（Duotone）
- 後端：Supabase（Auth、PostgreSQL＋Row Level Security、Edge Functions）
- 測試：Vitest（遊戲邏輯、LLM 輸出驗證、Edge Function 流程）、Playwright（與 1.0 的截圖比對）
- 部署：GitHub Pages（GitHub Actions）、Supabase

## 文件

- `docs/proposal.md`：企劃書
- `docs/ROADMAP.md`：功能進度與每項的完成條件
- `docs/DECISIONS.md`：設計決定與理由（D1～）
- `docs/DEVLOG.md`：開發紀錄（遇到的問題和解法）
- `docs/llm-eval.md`：LLM 出題的評估結果
- `docs/monster-art.md`：怪物生圖指南與提示詞
- `docs/final-report-notes.md`：期末簡報素材
- `legacy/index.html`：作業五的 1.0 單檔版
