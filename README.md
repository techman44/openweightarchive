# OpenWeightArchive — leaderboard v3

A database-backed LLM leaderboard on Astro 7, Cloudflare Workers, D1 and R2. The graphite palette, left rail, mono numerals, KPI tiles and evidence disclosures come from `design-v2`. The product is now the ranked table, not a static register.

Preview: https://openweightarchive-v3.dean-mcintosh.workers.dev

## Run and verify

Node >=22.22.0; dependencies are locked. No new runtime dependencies were added.

```sh
npm ci
npx wrangler d1 migrations apply owa-cms --local
npm run dev
npm run check
npm test
npm run build
```

D1 is required for the leaderboard and journal. `dev:json` is only a legacy claims/drafts development path, not a replacement leaderboard backend. Tests use disposable local D1 databases; they do not mutate remote records. Tests exercise upload authentication, validation, atomic rollback, batch writes, ranking, revocation, quotas and the original claims workflow. The legacy `test:smoke` script targets the pre-v3 static scaffold; use the automated D1 integration suite plus live route checks for this branch.

## Safe preview deployment

**Never deploy this branch using the production configuration or routes.** `wrangler.preview.jsonc` names `openweightarchive-v3`, sets `workers_dev: true`, and has an empty routes array. Unlike the earlier unbound v2 preview, v3 intentionally binds the existing `owa-cms` D1 and `owa-media` R2, as requested. Migration 0002 is additive: the original claims and draft tables remain intact. Public records live in companion tables `leaderboard_models`, `leaderboard_runs`, `metrics` and `post_publications`; publication references the original `posts` table.

```sh
npm run build:preview
# Inspect dist/server/wrangler.json: name openweightarchive-v3; routes []
npx wrangler d1 migrations apply owa-cms --remote -c wrangler.preview.jsonc
npx wrangler deploy -c dist/server/wrangler.json
```

Build-time `OWA_PREVIEW=1` selects the preview adapter config. Deploy the generated config, which contains the compiled entrypoint and assets directory. Production custom domains must not be touched. Deployment credentials are `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`; do not commit credentials.

## Routes

| Route | Behavior |
|---|---|
| `/` | Request-rendered D1 leaderboard with URL-synced suite, hardware, verification, q and sort |
| `/models/[slug]` | Model metadata, all runs, config, evidence and raw JSON links; queued models have no scores |
| `/journal`, `/journal/[slug]` | Request-rendered D1 posts, news/methodology/postmortem tags |
| `/data` | Public API and ranking documentation |
| `/api/v1/leaderboard` | Public ranked JSON; same query params as the page |
| `/api/v1/models/[slug]` | Public metadata and runs |
| `/api/v1/runs/[id]` | Public raw run and metrics |
| `/api/v1/runs` | Bearer-authenticated POST; atomic model upsert + run + metrics |
| `/api/v1/runs/batch` | Bearer-authenticated POST `{runs:[...]}`; atomic whole batch |
| `/admin` | Basic-auth journal publication/editing, key revocation, original claims/drafts |
| `/api/admin/publish` | Basic-auth POST `{slug,title,tag,body}`; create or update a published post |
| `/api/admin/revoke-key` | Basic-auth POST `{key_hash}`; immediately revoke upload access |

The old `/blog`, `/benchmarks`, `/submit`, draft and review endpoints remain as legacy surfaces. Submission claims are not benchmark uploads. The preview does not configure the legacy `SUBMISSION_SECRET`; the new upload API is the supported results path.

Public JSON uses `Cache-Control: public, max-age=30`; authenticated operations use `no-store`. HTML has a short revalidation policy. Markdown is intentionally a safe subset (paragraphs, headings, lists); raw HTML is escaped.

## Upload access

Keys are SHA-256 hashed in `ingest_keys`, with labels, creation/use/revocation timestamps and an operator permission. The provisioned operator key is labelled `ct-bench`; its plaintext is stored as Worker secret `OWA_INGEST_KEY` and delivered privately, never committed. Authentication checks the D1 hash, **not** the Worker secret, so revocation remains authoritative. Ordinary keys (`can_verify=0`) may only submit `community` runs and cannot overwrite canonical model metadata. Operator keys can update model metadata and upload all provenance classes.

To create another key, generate a cryptographically random token, insert only its SHA-256 hex digest and label into `ingest_keys`, then securely deliver the token. Do not reuse the operator key for untrusted uploaders. Admin requires the `ADMIN_PASSWORD` Worker secret (at least 32 characters), username `archivist`; absent configuration fails closed. Admin writes enforce same-origin browser requests.

```sh
export OWA_INGEST_KEY='your-private-key'
python3 scripts/owa_upload.py --url https://openweightarchive-v3.dean-mcintosh.workers.dev \
  fixtures/styles01-classics.json fixtures/styles01-speed.json \
  fixtures/miaai-speed.json fixtures/styles01-needle.json
# Or: pipe an API-native run or {runs:[...]} to --from-stdin.
```

Do not repeat the seed upload unless you intend to append new runs. There is no automatic retry or idempotency token. The uploader uses stdlib urllib and a named User-Agent (Cloudflare rejects the default Python user agent on this preview). It preserves source fixture precision, skips null/pending metrics, splits Math from Classics, and retains needle elapsed time in metric metadata. Use `--model-slug` / `--model-name` for other ct-bench inputs; API-native inputs retain their supplied model. The fixture adapter supports this repository's named suites and records; other harness shapes should be normalized to the documented API schema.

Example community payload (illustrative; upload actual results, not this example as evidence):

```sh
curl --fail-with-body https://openweightarchive-v3.dean-mcintosh.workers.dev/api/v1/runs \
  -H "Authorization: Bearer $OWA_INGEST_KEY" -H 'Content-Type: application/json' \
  --data '{"model":{"slug":"your-model","name":"Your model"},"engine":"vllm","hardware":"your GPU","suite":"math","recorded_at":"2026-10-21T00:00:00Z","verification":"community","config":{"temperature":0,"thinking":false,"max_gen_toks":8192},"metrics":[{"task":"math500","metric":"math_verify","score":60,"n":500}]}'
```

Limits: 120 successful requests/hour/key (transactional D1 trigger), 256KB/request, 1–10 runs/batch, 1–30 metrics/run. Percentage scores must be 0–100; throughput and elapsed seconds positive; n is a positive integer; stderr is finite and nonnegative. Ranked tasks enforce their units and higher-is-better direction. Missing model metadata is omitted, not invented. Parameter counts are in billions and context lengths in tokens. The new JSON API returns 400 for invalid input, 401 for absent/invalid/revoked keys, 403 for provenance permission failures, 429 for quota, and 503 for storage failures.

## Ranking and real seed data

Composite is an equal-weight **fixed basket**: `gsm8k/flexible`, `math500/math_verify`, `ifeval/prompt-strict`. Classics is GSM8K+IFEval; Math is MATH500; Code is HumanEval+MBPP pass@1; Speed is the mean of code/prose/structured medians; Long-context is needle/pass; HLE is hle/accuracy. Missing tasks produce null aggregates and no rank. Speed/needle never enter composite. Latest completed task observations win within model/engine/hardware/verification groups; inspect per-task configurations before comparing. n is summed across tasks, not a composite statistical sample size. Estimated/community results are explicitly labelled and filterable.

Five real run records were uploaded through the API: classics, math, styles01 speed, MiaAI kit speed, needle. Source accuracy precision is preserved (display rounds): GSM8K 94.31 (n=1319), MATH500 60.00 (n=500), IFEval 51.39 (n=541). Styles01 speed: 91.2/49.5/102.0; kit: 38.2/23.9/49.2 tok/s, n=3 per workload. Needle: one PASS, 194,871 tokens, 100.6 seconds. No pending code/ARC/HLE metric is uploaded.

Speed is labelled `measured`, because only supplied summaries are available; original per-trial artifacts were not located. `verified` means operator-verified, **not independently replicated**. Source fixtures and actual evidence files are retained unchanged. Nine queued model rows have no runs or fake scores.

`journal/*.md` contains the three factual seed articles. `scripts/seed-editorial.sql` seeds only queue metadata and publications, **not scores**; it is idempotent but will overwrite the three seed articles if re-applied. Treat D1 as editorial truth after publication. R2 is reserved for future evidence/media uploads. No external inference is performed and no automatic verification runner or MCP server is claimed.
