# OpenWeightArchive · Dashboard v2

## Visual contract

The register is the homepage. No hero, campaign copy, decorative images, gradients, shadows, glow or glass effects. This is an instrument panel for inspecting model measurements and their evidence.

- Desktop: fixed 240px left rail; small letterspaced Georgia OWA wordmark; Register / Models / Submissions / Journal / Admin navigation with a 1px active indicator; snapshot telemetry at the bottom.
- Mobile at 760px and below: fixed five-item bottom navigation, no off-canvas menu. Tables scroll inside their own focusable region, never overflow the page.
- Five flat KPI tiles: measured models, archived suite records, community verified submissions, fastest decode median, HLE frontier. Hairline underline, no card shadows. Missing HLE stays an em dash.
- Register: sticky column headings, numeric sorting, search and suite filtering. One row group per measurement keeps its evidence drawer attached during sort.
- Drawers: engine, image tag, thinking, generation cap, KV, temperature, hardware, source provenance, per-task scores/counts/stderr, normalized JSON and original source links.
- Compare: checkbox selection capped at three, tray appears at two. CSS bars show relative magnitude within a common unit; mixed units suppress bars. Different tasks/configurations have an explicit non-comparability warning. Elapsed seconds are lower-is-better.

## Exact palette

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#16181c` | Main canvas |
| `--panel` | `#1c1f24` | Rail, header, drawer |
| `--panel-2` | `#22262c` | Selection and tray |
| `--hairline` | `#2b3036` | Structural separators |
| `--text` | `#e8e6e1` | Primary text |
| `--muted` | `#8a8f98` | Metadata |
| `--amber` | `#c9a86a` | Verified/pass only |
| `--blue` | `#7ea2c3` | Links, focus, selection |
| `--red` | `#b5524a` | Failure only |

Existing `--color-*` tokens alias these values for forms and editorial pages. Status text conveys meaning independently of colour.

## Type and interaction

Self-hosted npm Fontsource Archivo 400/600 is the UI face. IBM Plex Mono 400 is used for numerical evidence and KPIs with tabular numerals. Serif is restricted to the wordmark. Base body size is 14px. Prose is bounded; measurements are dense but labelled.

Semantic landmarks, skip link, explicit input labels, keyboard focus, `aria-sort`, `aria-expanded` and live status announcements are retained. Without JavaScript, the complete register and raw JSON links remain readable. Search, sort, drawers and compare use one small vanilla script. No UI framework.

## Data and release contract

See [BENCHMARK-DATA.md](BENCHMARK-DATA.md). No fictional model is published. The measured collection contains one set of weights and two engine arms, not two separate models. Future models remain queued without scores. Partial classics records do not turn invalid or pending tasks into measured zeroes.

Astro prerenders public records and articles. Workers serves dynamic intake/admin routes, which remain fail-closed without storage and secrets. The `openweightarchive-v2` preview has no production routes, D1 or R2 bindings. Deploy only the preview-generated Wrangler config; building production and overriding only the Worker name is not safe isolation.
