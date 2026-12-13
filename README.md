# LLM-JP-Bench

A local harness for comparing language models on Japanese business tasks — keigo rewriting, business email, summarization, translation, and OCR cleanup — with a reproducible sandbox and an explainable, rule-based scorer.

[![MIT License](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![CI](https://github.com/Jithin-J-Nair/Japanese-LLM-Benchmark-Suite/actions/workflows/ci.yml/badge.svg)](https://github.com/Jithin-J-Nair/Japanese-LLM-Benchmark-Suite/actions/workflows/ci.yml)

**Live demo:** [https://llm-jp-bench.vercel.app](https://llm-jp-bench.vercel.app)

![LLM-JP-Bench evaluation dashboard](./docs/screenshot.png)

日本語の説明は下の [日本語](#日本語) 節です。詳しい日本語版は [README_ja.md](./README_ja.md) を参照してください。

## What it is

LLM-JP-Bench is a Next.js app that runs a fixed Japanese task suite against a model registry, scores every sample with heuristics in this repository, and stores the rows in PostgreSQL.

Default mode is sandbox: `src/lib/bench/engine.ts` calls `simulateOutput` in `src/lib/bench/simulator.ts`. That generator is driven by each model's skill matrix and a string seed (`mulberry32` in `src/lib/bench/random.ts`). The same models, tasks, and seed produce the same outputs, scores, latency, token counts, and cost.

Endpoint mode (`RunConfig.mode === "endpoint"`) calls `src/lib/bench/adapters.ts` for profiles that declare an OpenAI-compatible or Ollama endpoint. Models without an endpoint still use the sandbox generator. Soft failures are recorded as notes and can mark the run `failed`.

Scoring is heuristic by default (`src/lib/bench/scoring.ts`). Optional LLM judge blend uses `judgeWeight` (0–1) plus `JUDGE_ENDPOINT` / `JUDGE_API_KEY` / `JUDGE_MODEL` — see [docs/evaluation.md](./docs/evaluation.md). Heuristics stay in force when weight is 0 or the judge call fails. Neither path replaces human review.

## Tasks

Five tasks, each with one hand-authored dataset in `src/lib/bench/datasets.ts`. `POST /api/datasets` accepts CSV or JSON payloads and stores them in `custom_datasets` for use via `config.datasetIds`.

| Task | Id | Dataset | Samples |
| --- | --- | --- | --- |
| 敬語リライト — casual Japanese into business keigo | `keigo_rewrite` | `keigo_business_v1` | 6 |
| ビジネスメール補正 — tone, politeness, and email structure | `email_correction` | `business_email_v1` | 5 |
| 日本語要約 — about 100 characters, against annotated key points | `summarization` | `news_summary_v1` | 5 |
| ビジネス翻訳 — JP→EN and EN→JP, with glossary checks | `translation` | `translation_biz_v1` | 6 |
| OCRクリーンアップ — punctuation, spacing, halfwidth kana | `ocr_cleanup` | `ocr_noisy_v1` | 5 |

Rubric weights live on each task in `src/lib/bench/tasks.ts`. A sample result stores the weighted 0–100 score, subscores, and Japanese audit notes.

## Registry and dashboard

Seven static profiles are declared in `src/lib/bench/models.ts`. Local profiles have `endpoint: null` unless you point them at Ollama or another OpenAI-compatible server. GPT-4o mini has an OpenAI chat-completions endpoint and `apiKeyEnv: "OPENAI_API_KEY"`. Health checks can ping that endpoint. Sandbox runs still simulate it; endpoint-mode runs call it.

| Id | Profile | Type | Quantization field |
| --- | --- | --- | --- |
| `llmjp-3-13b-instruct` | LLM-jp-3 13B Instruct | local | FP16 (vLLM) |
| `qwen2.5-14b-instruct-q4` | Qwen2.5 14B Instruct | local | GGUF Q4_K_M (llama.cpp) |
| `llama-3.1-8b-instruct-q5` | Llama 3.1 8B Instruct | local | Ollama Q5_K_M |
| `gemma-2-9b-it-q4` | Gemma 2 9B IT | local | GGUF Q4_0 (llama.cpp) |
| `swallow-7b-ms-q8` | Swallow 7B (JP-tuned) | local | GGUF Q8_0 |
| `elyza-llama3-8b-q4` | ELYZA Llama-3 8B (JP) | local | GGUF Q4_K_M |
| `gpt-4o-mini` | GPT-4o mini (API) | api | — |

`POST /api/models/refresh` (the registry **モデルを更新** button) queries the public Hugging Face Hub, then upserts `models_dynamic` on `hf_id`. The search plan in `src/lib/hf/discovery.ts` is `japanese-llm`, `llm-jp`, `elyza`, `swallow-llm`, `rinna`, `japanese` with `filter=gguf`, and `stockmark`. Each request times out at 8 seconds and retries twice with backoff. If every query fails, the route returns `502` with `status: "hf_unreachable"` and leaves existing rows in place.

Discovered models get a deterministic skill matrix from `src/lib/bench/capability.ts` (tags, description, parameter count). The same metadata always yields the same estimate. Those estimates parameterize the sandbox. They are not measured inference.

The registry page filters by Japanese, GGUF, local, API, parameter bucket (under 8B, 8–15B, 15B and up, unknown), vendor, and free text. `/models/[id]` shows metadata, the skill matrix, endpoint health, and that model's stored runs.

The dashboard (`/`) shows the latest run: a model×task score matrix, radar chart, per-task bars, and a quality-vs-latency scatter plot. A run report adds a side-by-side sample inspector. `/runs/compare` diffs two completed runs side-by-side. Export is `GET /api/runs/[id]/export?format=csv|json|md`.

If the `runs` table is empty, the first `listRuns()` call inserts one sandbox run named `初期ベンチマーク — 全モデル×全タスク` (all seven static models, all five tasks, seed `jp-bench-v1`). The dashboard, `/runs`, and `GET /api/runs` all call it.

## UI language

Navigation, forms, charts, findings, and Markdown export switch between Japanese and English.

- Dictionaries: `src/i18n/ja.ts` (source of `I18nKey`) and `src/i18n/en.ts` (`Record<I18nKey, string>`).
- The sidebar control and `/settings` update React state, `localStorage`, and the `jp-bench-lang` cookie. They do not call `router.refresh()`.
- With no cookie, the server renders Japanese (`DEFAULT_LANGUAGE`). After mount, if nothing is stored, the client follows `navigator.language` (`ja` → Japanese, otherwise English). The first client render matches the server seed.
- Model outputs, dataset text, and audit notes stay in the language they were generated in. Notes are Japanese.

See [docs/i18n.md](./docs/i18n.md).

## Tech stack

| Layer | In this repo |
| --- | --- |
| App | Next.js 16.2.6 (App Router), React 19.2.6, TypeScript 5.9.3 |
| UI | Tailwind CSS 4.1.17, Recharts 2.15.4 |
| API | Next.js route handlers |
| Database | PostgreSQL via `pg` 8.20.0 and Drizzle ORM 0.45.2 |
| Lint | ESLint 9.39.4 with `eslint-config-next` |

Node.js `>=20.9.0` (the `engines` field of Next.js 16.2.6). Commands below were run with Node.js 22.

## Quick start

```bash
npm install
```

Create a PostgreSQL database and set `DATABASE_URL` in `.env`. Both the app (`src/db/index.ts`) and Drizzle Kit (`drizzle.config.ts`, via dotenv) read that same variable.

```bash
npx drizzle-kit push
npm run dev
```

Open http://localhost:3000.

Production (also see `vercel.json` for Vercel):

```bash
npm run build
npm run start
```

`npm run build` loads the database client and does not open a connection (routes are dynamic). It still requires `DATABASE_URL` to be set.

```bash
npm run typecheck
npm run lint
npm run test
```

## Configuration

Names only. Copy [`.env.example`](./.env.example). Do not commit `.env`.

| Variable | Read by | Required |
| --- | --- | --- |
| `DATABASE_URL` | `src/db/index.ts`, `drizzle.config.ts` | Yes |
| `OPENAI_API_KEY` | Health check + endpoint-mode GPT-4o mini | No. Unset health returns `missing_key`. |
| `JUDGE_ENDPOINT` / `JUDGE_API_KEY` / `JUDGE_MODEL` | Optional LLM judge blend when `judgeWeight` > 0 | No |
| `BENCH_API_KEY` | When set, gates `POST /api/runs`, `/api/models/refresh`, `/api/datasets` | No |
| `NODE_ENV` | `src/db/index.ts` caches the `pg` pool when this is not `production` | Set by Next.js |

`GET /api/health` runs `select 1` and returns `{ ok: true }` or `500`.

## Project structure

```
src/app/                 pages and /api route handlers
src/components/          dashboard, charts, registry, run report
src/lib/bench/           tasks, datasets, simulator, adapters, judge, scoring, engine, export
src/lib/hf/              Hugging Face discovery
src/lib/server/          Drizzle queries, dynamic models, custom datasets, auth, language cookie
src/db/                  schema (runs, run_results, models_dynamic, custom_datasets)
src/i18n/                ja.ts, en.ts
docs/                    architecture, evaluation, models, tasks, i18n
```

Further reading:

- [docs/architecture.md](./docs/architecture.md)
- [docs/evaluation.md](./docs/evaluation.md)
- [docs/models.md](./docs/models.md)
- [docs/tasks.md](./docs/tasks.md)
- [docs/i18n.md](./docs/i18n.md)

## Roadmap

Shipped on this tree: endpoint adapters, Vitest for scoring/simulator, lint+test in CI, dataset import API, optional judge blend, `/runs/compare`, optional `BENCH_API_KEY`, `drizzle.config.ts` + `DATABASE_URL`, `vercel.json`.

Still open if you want them next:

- Richer dataset UI (upload from the datasets page, not only `POST /api/datasets`).
- Stronger auth than a shared write key (sessions / OAuth) before a public deploy.
- Pinning more rubric edge cases in Vitest as the scorer evolves.

## Contributing

Read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a pull request. Behavior toward other people is covered by [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md). Report vulnerabilities through GitHub Security Advisories, as described in [SECURITY.md](./SECURITY.md).

## License

[MIT](./LICENSE). Copyright (c) 2026 Jithin J Nair.

## Author

Built by [Jithin J Nair](https://github.com/Jithin-J-Nair).

---

## 日本語

LLM-JP-Bench は、敬語リライト・ビジネスメール補正・日本語要約・ビジネス翻訳・OCRクリーンアップの5タスクで、言語モデルを**再現可能なサンドボックス**上で比較する Next.js アプリケーションです。採点はリポジトリ内のルールベース・ヒューリスティクスです。

既定はサンドボックスです。`src/lib/bench/engine.ts` は `simulateOutput` を使い、スキル行列と文字列シード（`mulberry32`）から出力・スコア・レイテンシ・トークン数・コストを決めます。同じモデル・タスク・シードなら結果は一致します。`mode: "endpoint"` のとき、エンドポイント付きプロファイルは `adapters.ts` 経由で実呼び出しし、無いモデルは引き続きシミュレーションです。採点はヒューリスティクスが既定で、`judgeWeight` と `JUDGE_*` で任意の LLM ジャッジ合成ができます。重要な判断では人の確認と併用してください（[docs/evaluation.md](./docs/evaluation.md)）。

### タスク

| タスク | Id | データセット | 件数 |
| --- | --- | --- | --- |
| 敬語リライト | `keigo_rewrite` | `keigo_business_v1` | 6 |
| ビジネスメール補正 | `email_correction` | `business_email_v1` | 5 |
| 日本語要約（約100字） | `summarization` | `news_summary_v1` | 5 |
| ビジネス翻訳（日英・英日、用語集） | `translation` | `translation_biz_v1` | 6 |
| OCRクリーンアップ | `ocr_cleanup` | `ocr_noisy_v1` | 5 |

各サンプルは重み付き0–100点、サブスコア、日本語の監査メモを保存します。

### レジストリ

静的プロファイルは7件（`src/lib/bench/models.ts`）。ローカル6件は既定で `endpoint: null` です。GPT-4o mini は API エンドポイントと `OPENAI_API_KEY` を持ちます。サンドボックス実行はシミュレーション、endpoint モードは実呼び出しです。

`POST /api/models/refresh`（レジストリの「モデルを更新」）は Hugging Face Hub を検索し、`models_dynamic` へ `hf_id` で冪等にアップサートします。検索は `japanese-llm`、`llm-jp`、`elyza`、`swallow-llm`、`rinna`、`japanese`（`gguf` フィルタ）、`stockmark` です。各リクエストは8秒でタイムアウトし、指数バックオフで2回再試行します。全クエリ失敗時は `502` / `hf_unreachable` を返し、既存行は残します。検出モデルのスキル行列は `capability.ts` がタグ・説明文・パラメータ数から決定的に推定します。

レジストリは日本語 / GGUF / ローカル / API、パラメータ帯（8B未満、8–15B、15B以上、不明）、ベンダー、文字列で絞り込めます。`/models/[id]` はメタデータ、スキル行列、ヘルス、そのモデルの実行履歴を表示します。

ダッシュボードは直近ランのスコア表、レーダー、タスク別棒グラフ、品質×レイテンシ散布図を出します。`/runs/compare` で2件のランを並べて比較できます。エクスポートは `GET /api/runs/[id]/export?format=csv|json|md` です。`POST /api/datasets` で CSV/JSON を取り込み、`custom_datasets` に保存できます。`runs` が空のとき、最初の `listRuns()`（ダッシュボード、`/runs`、`GET /api/runs`）で静的7モデル×全5タスク（シード `jp-bench-v1`、名前 `初期ベンチマーク — 全モデル×全タスク`）を1件投入します。

### 言語

UI は日本語と英語を切り替えられます。辞書は `src/i18n/`、クッキーと `localStorage` のキーは `jp-bench-lang` です。クッキーが無いときのサーバー描画は日本語です。保存済みの設定が無い場合、マウント後にブラウザ言語を見ます（`ja` なら日本語、それ以外は英語）。切替は React の状態更新であり、`router.refresh()` は呼びません。モデル出力と監査メモは生成時の言語（監査メモは日本語）のままです。

### 起動

Node.js 20.9 以上。

```bash
npm install
# .env に DATABASE_URL を設定（アプリと drizzle.config.ts が同じ変数を読む）
npx drizzle-kit push
npm run typecheck && npm run lint && npm run test
npm run dev
```

http://localhost:3000 を開きます。環境変数名は `.env.example` を見てください。値はリポジトリに書かないでください。

| 変数 | 用途 |
| --- | --- |
| `DATABASE_URL` | アプリと drizzle-kit で必須 |
| `OPENAI_API_KEY` | ヘルスチェックと endpoint モードの GPT-4o mini |
| `JUDGE_*` / `BENCH_API_KEY` | 任意のジャッジ合成と書き込み API 保護 |

### 次の候補

- データセット画面からのアップロード UI
- 共有 API キーより強い認証（公開デプロイ向け）
- 採点ルーブリックの Vitest ケース追加

### 参加とライセンス

変更を出す前に [CONTRIBUTING.md](./CONTRIBUTING.md) を読んでください。行動規範は [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)、脆弱性の報告は [SECURITY.md](./SECURITY.md)（GitHub Security Advisories。公開 Issue には書かないでください）。

ライセンスは [MIT](./LICENSE) です。Copyright (c) 2026 Jithin J Nair。

作者: [Jithin J Nair](https://github.com/Jithin-J-Nair)
