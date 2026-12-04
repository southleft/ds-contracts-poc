# `extract/computed/` — the production computed-capture floor

Code-side capture of **computed-style truth from real rendered components**,
fused with the static extraction's semantic layer. This module productionizes
the validated spike in `extract/computed-spike/` (see its `DESIGN.md` — the
design this module executes; the spike stays committed as the
prototype-with-receipts). Spike gate numbers it was promoted on: 99.947%
replay computed equality, 480/480 pixel pairs at the AA point, on the full
Polaris Button variant×state space.

## Silent-loss round (task #33) — the receipts stop asserting completeness

The module's most dangerous property was never a gap; it was a SILENT gap —
confident, plausible, wrong output with no receipt. Three of the five fixes
land here.

**The shorthand ceiling (task #27) is now a number.** A source declaration can
be a SHORTHAND carrying a `var()` (`background: var(--tok)`,
`border: 1px solid var(--y)`, `padding: var(--p)`). Chromium stores that as a
PENDING-SUBSTITUTION value: `rule.style` enumerates the shorthand's LONGHANDS,
each with the EMPTY STRING, and never the shorthand itself. `capture.ts`'s
`if (!val …) continue` therefore dropped the declaration before the Node side
could see it — `source-bindings.json` reported `skips: []` and the console
printed `0 named skip(s)`, over a loss taken two layers earlier. The reader now
recovers the declaration from `rule.style.cssText`, records it as
`vshorthands`, and `run.ts` writes one named skip per declaration plus a
`shorthandCeiling` count. **MEASURED on the four libraries whose configs
declare a `varPrefix` (mui, carbon, tailwind, altitude — astryx and polaris run
no reader at all): the ceiling is ZERO.** Emotion, SCSS-compiled Carbon,
Tailwind v4 utilities and Lit all emit longhands. The instrument is proven to
fire on a synthetic `background: var(--mui-tok); padding: var(--mui-p)` rule,
so the zero is a measurement, not an absence of instrument.

**The pseudo-element loop's two bare `continue`s are named refusals.** Between
them they hid EVERY un-promoted pseudo-element:

* `pseudo-content-not-canvas-ink` — text/glyph-bearing content. `content:
  "\ea01"` is how Bootstrap/FontAwesome/Material ligature sets draw carets,
  chevrons and close ×s: real ink that does not reach the canvas.
* `pseudo-decor-outside-grammar` — painted by a mechanism the grammar cannot
  read (position static/relative, gradient/shadow/outline-only paint, opacity
  in (0, 0.05]). This is the shape of Carbon's hollow checkbox, and this is the
  message that would have caught it on its FIRST run.
* `pseudo-decor-hidden-in-combo` — the component's own hidden state. NOT a
  grammar limit, and deliberately a DIFFERENT message: conflating the two is
  what made the old skip useless.

**The pixel gate no longer fabricates a number.** On a size mismatch the gate
wrote `pctExact = 100; pctAA = 100` — a value pixelmatch never produced — and
averaged it. (In this metric 100 is the WORST value, not the best, so the
fabrication pointed the right way; it was still indistinguishable from a
measured 100, and `run.ts`'s roll-up additionally averaged the "original
screenshot unavailable — pixel not scored" rows at 100 while their own note
said they were not scored.) Unscorable rows are now `null` with an explicit
`unscorable: 'size-mismatch' | 'no-original'`, excluded from the mean, COUNTED
and PRINTED (`pixel.measured`, `pixel.unscored`). An empty mean is `null`, never
`0` — `0` means PERFECT here. Committed receipts gain the fields at their next
capture; the `silent-loss-receipts` eval reports how many are still in the
pre-round shape.

## Round 4 — DOM-anatomy promotion (the one-to-one round)

Round 4 makes computed-only DOM elements REAL contract parts
(`anatomy.ts`):

- **Union alignment** — every capture joins ONE union tree by hierarchical
  signature matching; structure-creating optional props (`presenceProps`
  config: Banner `onDismiss`/`action`, Tag `onRemove`, TextField
  `prefix`/`suffix`, …) add parts the base combo never renders. Presence
  carries as `visibleWhen` / `stylesWhen display:none` products (defaultless
  axes via the base-hidden strategy); non-factoring presence refuses by name.
- **SVG content** — an `<svg>` subtree reconstructs into a committed icon
  asset from the captured CSS `d`/`fill`/`fill-rule`/`stroke-*` channels
  (viewBox reconstruction is NAMED — it is not a computed style); markup
  varying over one axis lands as per-value glyph parts. Assets are written
  to `out/<comp>/assets/` and promoted to `examples/polaris/assets/icons/`.
- **Geometry facts** — evidence-based: per-part display (flex via
  `layout`, block/inline via `declared`), full-width (`layout.grow`),
  squares (`declared aspect-ratio`), inset overlays (`declared
  position: absolute`), sr-only parts carried hidden.
- **Human-acked decisions re-apply** — `decisions.json` (resolve.ts ledger)
  re-applies onto every fresh fusion (`decisions.ts`); the gate scores
  `resolved.contract.json`, never contradictions a human already resolved.
- **`captured-truth.json` v2** — off-base captures ride a per-part template
  encoding (anatomy child templates + `repStyle`), verified byte-equal per
  capture at write time with a `fullRoot` fallback.

## What a run produces (per component, in `out/<component>/`)

| artifact | what it is |
|---|---|
| `captured-truth.json` | provenance-pinned capture: browser build, viewport, writing mode, the browser's OWN enumerated longhand list (no whitelist), per-combo×state per-part computed deltas over the base capture. **Replay-sufficient** (asserted every run: reconstruction from this file byte-equals the in-memory sweep). |
| `enriched.contract.json` | the static contract enriched with minted computed bindings — schema-valid (`ContractSchema.parse`) AND generator-valid (`validateContract`), regenerated byte-reproducibly. |
| `enriched.extension.json` | everything the vocabulary cannot carry, BY NAME: code-only channels, overflow bindings, fold receipts, pseudo-element findings, structure receipts, the anatomy join. |
| `review-queue.json` | **binding contradictions** (computed truth vs static binding) with evidence + DTCG candidates — the input to the resolution workflow below. |
| `scorecard.json` | the fidelity gate: enriched contract → `emit-html` → same-browser **pixel + computed-equality vs the ORIGINAL npm package** per variant×state — % computed-equal, % pixel-perfect at threshold 0 AND the AA point, bound/minted/code-only counts, contradictions, named losses. |
| `numbers.json`, `pixel-rows.json`, `LEDGER.md` | the measured numbers (spike-comparable), per-pair pixel rows, and the human-readable delta ledger. |
| `receipts/*.png` | LABELED pairs — left `REAL POLARIS (NPM PACKAGE)`, right `CONTRACT RENDER (EMIT-HTML)` (base, all-presence-on, hover, focus, worst gate row). |
| `assets/*.svg` | round 4: svg glyph content reconstructed from captured computed truth (promoted to `examples/polaris/assets/icons/` by promote-floor). |

## Running

```bash
# harness = npm sandbox OUTSIDE the repo (verify.ts pattern):
#   npm i @shopify/polaris@13.9.5 react@18 react-dom@18 esbuild
npm run extract:computed -- --harness <dir>                    # all configured components
npm run extract:computed -- --harness <dir> --component Button # one
npm run extract:computed -- --harness <dir> --config extract/computed/configs/polaris.json
```

Needs a local Chromium (playwright cache / system Chrome /
`PLAYWRIGHT_CHROMIUM_PATH` — the visual-parity discovery convention).
Network-free at run time. The run REFUSES on library-version drift between
the harness and the config pin, and FAILS if the double-run byte-identity
self-check breaks (unstable channels are named, never hidden).

## Configuration (`configs/*.json`)

Config-driven per DESIGN §1: the **library mount recipe** (package, provider
imports/wrapper, class prefix), the **component list**, and per component the
**prop-space source** — always a static-extraction contract/proposal; the
capture tool never re-derives the API.

**The prop-space source must be the STATIC layer, never the floor's own
output.** After the round-2 floor promotion replaced the showcase contracts
with enriched v0.2.0 rebuilds, the Polaris config pins the committed v0.1.0
static-promotion contracts at
`examples/polaris/extraction/static-contracts/` — re-running fusion against
an already-enriched contract would double-enrich (bound-check every minted
ref, re-mint on top of minted bindings) and skew every number. The regate
instrument-fidelity check catches exactly this class of drift.

Per component:

- `axes`: enum props that enumerate. A **defaultless enum** gets the
  `enumeration.unsetLabel` pseudo-value prepended — unset is a first-class
  point in the space (S2). Every non-axis enum prop is held at its default
  and receipted (`axesHeldFixed`).
- `stateProps`: boolean props driven as states (`disabled`) — 2-value axes
  AND state guards; interactions still run on flagged combos and any styling
  delta there is an `interaction-on-<prop>-changed` receipt.
- `triage`: named causes for expected binding contradictions (the verify.ts
  curation discipline — an untriaged contradiction is a defect).
- Enumeration policy (§1.4): **full cartesian when ∏|Aᵢ| ≤
  `cartesianLimit`** (512); above that, per-axis + pairwise with rotated
  contexts, and the certificate REFUSES ≥3-axis-interacting channels by name
  (`pairwise-inconsistent`) — pairwise can detect such channels but never
  value unvisited points.

## The pipeline

1. **CAPTURE** — real components mounted per combo inside the library's
   providers (flex mount stage: the mount-context strut receipt), states
   driven the visual-parity way (residual-pointer neutralization,
   sentinel+Tab keyboard modality, hover+mouse-down), every enumerated
   longhand read per element incl. `::before`/`::after`. Transitions stay
   ENABLED; paint channels are polled to steady state. Double full sweep →
   byte-identity REQUIRED.
2. **FUSE** —
   - **folding pass** (item 4 / spike risk #2): channels that provably track
     a source fact in EVERY capture fold into it — `currentColor`-initialized
     color channels into `color`, constant-em-ratio px channels into
     `font-size`. Receipted; before→after minted-leaf counts quoted.
   - **BOUND**: carried bindings browser-probed to canonical values and
     string-compared per combo (no tolerance). Mismatches are
     **binding-contradiction receipts** → `review-queue.json`.
   - **MINTED**: unlabeled styled channels through `core/mint-tokens.ts`
     UNCHANGED (uniform / per-axis / per-pair / refused-by-name).
     Application is S2/S3-hardened: unset-axis leaves become base bindings +
     `tokensByProp` maps; pair-with-unset carries via the reviewed emitter
     capability lift (one-placeholder map refs → compound enum-class rules);
     per-axis state refs land in root `states` (the emitters expand them);
     state×pair and state×unset set-planes are NAMED overflow (S3 residue).
   - **DECLARED (v15/S4)**: a registry channel (`DECLARED_CHANNELS`,
     scripts/contract-schema.ts) whose observed value is UNIFORM across
     combos — or whose state delta is uniform with FULL combo coverage —
     carries as `Part.declared` / `Part.declaredStates`: first-class contract
     vocabulary, rendered verbatim by every code emitter and declared (drawn
     or annotated per the capability-matrix verdict) on the canvas. Partial
     coverage, out-of-grammar values, and computed-only parts stay named
     residue.
   - **CODE-ONLY**: everything else lands in the extension block with a
     machine-readable reason. Nothing is dropped.
3. **REPLAY** — captured truth applied verbatim to a reconstructed DOM →
   computed re-read equality + pixel vs the original at threshold 0 AND the
   AA point (both quoted, never widened). Vocabulary-INDEPENDENT: measures
   the capture floor itself.
4. **GATE** (`scorecard.json`) — the contract-mediated instrument: enriched
   contract → `emit-html` (wrapped library tokens + minted token custom
   properties) vs the original rendering, per combo×state. Every fusion loss
   shows up here as an honest mismatch row.

## Offline gate re-run (`regate.ts` — the vocabulary-lift instrument)

```bash
npm run extract:computed:regate [-- --component Button]
```

Replays the COMMITTED captured-truth fixtures through the CURRENT fusion +
emitters and re-scores the contract-mediated gate — no harness needed; only
Chromium. Writes `out/<component>/regate.scorecard.json` and prints the
committed-vs-rerun computed-equality %. Pixel pairs are NOT re-scored offline
(original screenshots are session artifacts) and the token probe resolves
against the wrapped token stylesheet instead of the live library page — both
named in the runner header; a probe-context drift prints as a
contradiction-count mismatch. Instrument fidelity receipt (S4 round 1): run
at the pre-lift commit, the re-run reproduced the committed harness numbers
EXACTLY (Button 79.578% = 29412/36960, Tag 77.500% = 124/160, contradictions
76/1); after the v15 lifts the same committed captures gate at **Button
90.617%** (33492/36960; 192/480 rows fully equal) and **Tag 92.500%**
(148/160).

## Contradiction resolution (item 3 — human-ack, never automatic)

```bash
node --import tsx extract/computed/resolve.ts --dir extract/computed/out/button \
  --apply "<id>[,<id>…]" [--to "{token.ref}"]
```

- Item ids come from `review-queue.json`. There is **no `--all`** — every
  resolution names its items (explicit-ack semantics).
- Computed-wins application: the observed value's UNIQUE DTCG candidate (or
  an explicit `--to`) rebinds the channel — at the base when every combo
  contradicts, or as a `tokensByProp` override on the single axis that
  cleanly partitions contradicting from confirming combos. No single axis →
  REFUSED by name (schema-level review, not a CLI patch). Partial acks for
  one binding site → REFUSED (a half-resolved binding would contradict
  itself).
- Output: `resolved.contract.json` (the generated `enriched.contract.json`
  is NEVER mutated — it stays byte-reproducible), `decisions.json` +
  `decisions.md` — the decisions ledger with evidence and provenance. These
  survive re-runs of the capture.
- Playground surfacing of the review queue is **named future UI**; the queue
  file is machine-readable for it. CLI-only today.

## The eval

`computed-floor-gate` (evals/run.ts) replays the COMMITTED Button
captured-truth fixture offline through `replay.ts` in real Chromium and
asserts computed re-read equality against the committed floor, plus the
enumeration certificate on a synthetic ≥3-axis interaction (refused by
name). No harness/npm sandbox needed; a missing Chromium fails by name
(`npx playwright install chromium` / `PLAYWRIGHT_CHROMIUM_PATH` — the
CERTIFICATION convention).

## Honest boundaries (named, not hidden)

- React mount adapter only (§1.1); custom elements are designed
  (`extract/adapters/cem.ts` supplies the attribute space) but not built;
  other frameworks are `mount-adapter-missing:<framework>` refusals.
- Geometry/layout-derived channels are captured but `environment-dependent`
  (font metrics) — excluded from cross-environment determinism claims and
  from fusion, by name.
- `@media`-conditional styling: the pinned sub-breakpoint viewport is
  provenance; conditional overrides surface as contradiction receipts (S7
  evidence), never silently pass.
- Inline/canvas emitters do not expand placeholder map refs (the capability
  lift covers the CSS emitters `emit-html`/`emit-react`); enriched contracts
  are consumed by the gate's HTML surface today — a named limit.
