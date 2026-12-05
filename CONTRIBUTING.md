# Contributing

This repo is a proof of concept with spec ambitions ([roadmap](docs/12-roadmap.md)). Its credibility rests on one norm above all others.

**The stance, first, because it decides whether you want to be here:** this project is and stays **100% open source, community-supported, and never monetized** — MIT, one license, no gated tier, no "enterprise edition" holding back the part that matters. The end state is a vendor-neutral component contract *specification* with this repository as its reference implementation and conformance suite (docs/08). A spec the community can't fully use isn't a spec, so the schema, the engine, and every instrument that verifies them live here under the same terms. Contributions are welcome on exactly that basis.

## The claims rule: no capability claim without an eval behind it

A statement of capability does not enter the README or docs until an adversarial check backs it in the eval suite (`npm run eval`). This rule exists because the project's own audits found the same failure class three times: confident claims written in the same voice whether or not they had been adversarially tested. Examples of the rule working: the cva-extraction claim in docs/13 cites `extract-foreign-library`; the "referee over surfaces we didn't generate" claim cites `diagnose-foreign-green-red-green`; the refusal claims in [docs/07](docs/07-validation.md) each name their eval.

If you're adding a capability: fixture first, eval second, claim last.

## The doctrine a change has to respect

The claims rule is the first of seven. The others are what make it hold:

1. **Determinism.** Same input, byte-identical output — no LLM anywhere in the conversion path. AI is available as an *assistant* that writes proposals; only an explicit human ack writes anything load-bearing (docs/16). If your change makes an output depend on wall-clock time, iteration order, a random id, or model output, it is a defect regardless of how good the output looks.
2. **Named refusals over silent degradation.** When the pipeline cannot carry something, it must say so *by name*, on screen, at the point of failure. A plausible substituted value is the worst outcome in this repo — worse than a crash. Every refusal in the engine exists because something was once dropped on the floor quietly; read `loadConfig` in `extract/computed/capture.ts` for a dense example.
3. **Teach the gate every lesson.** A bug you fixed without a check is a bug you will ship again. When a round finds something, the same commit adds the eval, the receipt, or the mock behavior that makes it fail forever in Node. The composite-Modal quirks found on a live Figma canvas are modeled in the mock for exactly this reason.
4. **Defect-first reporting.** Lead with what is broken, then the green numbers. A commit message, a PROVENANCE file, and a PR description all put the named residuals *before* the wins. Green gates are not "it works" — they are "these specific things were checked."
5. **Byte-identity as a proof technique.** When you change the engine, prove the change is inert everywhere it should be inert: re-run an unrelated library's capture through the changed engine and compare artifacts byte-for-byte. Comparing against a *committed* artifact is not a valid proof if that artifact is stale — the valid proof is A/B on the same engine, changing only the one expression ([`examples/carbon/PROVENANCE.md` § "Byte-identity proof"](examples/carbon/PROVENANCE.md)).
6. **Documented limits live where the capability is claimed**, not in a footnote elsewhere.
7. **Docs describe what a person does, not what the machinery is.** The owner's own review (2026-07-27) found the docs explained the pipeline accurately and left a reader unable to say what they should type. A capability page that cannot be followed by someone who has never read this repo is not finished. Where a step can fail, name the failure and the fix; where a verb does not exist yet, say so instead of implying it.

## The gates

The playground's **Compare components** page (`/compare`) loads a review JSON
containing `request` (a prepared React library's `request.json`), `capture` (the
matching version-2 plugin capture), and `fonts` (font bytes with family, weight
range and normal/italic style). The private trial kit's `review-file.mjs` assembles
these inputs. Missing dependencies, unmatched capture roots and missing fonts
are refused. No component or system names are built into this loading path.

Build the preview to run the generated React package with its CSS, select a
captured variant, and exercise its props and callbacks. Uncheck **Send prop**
and reset React state to test an uncontrolled input. Edit the contract or token
context and rebuild to compare a draft with the fixed Figma capture. **Reset to
captured contract** restores the local draft; it does not write to Figma or source
files. Use the trial CLI's reviewed round trip for those writes and export a new
capture afterward. This light/default comparison is a visual review surface,
not a fidelity verdict or a reproduction of undeclared application behavior.

**On a cold tree, build the workspace packages first.** Every package's `dist/` is
git-ignored, so a fresh clone has none. CI runs the steps below before any gate, and
`npm run ci:lane fast` prints them as prerequisites without running them:

```bash
npm ci                                                  # not npm install, which rewrites package-lock.json under npm 10.8.2
npx playwright-core install chromium                    # the browser-driven gates; CI adds --with-deps on Linux
npm --prefix packages/schema run build
npm --prefix packages/core run build                    # needs the schema dist
npm --prefix packages/cli run build
npm --prefix packages/emitter-web-components run build
```

Without the four builds, `npx tsc --noEmit` fails with
`extract/figma/census/design-to-code.ts(297,33): error TS2307: Cannot find module '@ds-contracts/emitter-web-components'`,
the eval suite gains one red that the named-red ledger does not carry (`paste-door-open`:
`Cannot find module …/packages/cli/dist/cli.js`), and `publish:check` refuses with
`packages/core/dist is not built`. `npm run prep:core` builds schema and core for
the local Playground. The CLI and Web Components emitter builds are still required
for the gates. `npm --prefix packages/schema run build` builds only schema and is insufficient even
for Playground startup on a fresh clone. Use the Node version in `.nvmrc`, which
is the version CI pins.

Every change must leave these green:

```bash
npm run build      # tokens → schema → all components, contract-validated
npm run eval       # the full deterministic suite (see docs/07); 15 to 20 minutes on a recent laptop
npm run docs:check # every number the docs quote, re-derived from the repo
npx tsc --noEmit   # src, scripts, extract, parity, evals
```

Or run a whole CI lane locally, which reads the current workflow instead of a
second hard-coded command list: `npm run ci:lane fast`, `npm run ci:lane full`,
and `npm run ci:lane catalog-visual`. `npm run ci:lanes` derives current gate
coverage and refuses an unwired check. [docs/25](docs/25-reading-a-red-ci.md)
maps each lane and red gate to its local reproducer.

`node --import tsx --test recipe/css-box-shadow.test.ts recipe/f1-row-policy.test.ts recipe/figma-ir.test.ts recipe/figma-writer-runtime.test.ts` runs the offline recipe checks in CI. The combobox and table proofs
contain elapsed-time bounds, so their measurements must not compete with other
recipe test processes launched by the same command. The file list, assertions
and timing limits are unchanged. Keep the host free of other heavy validation
while running these proofs; this scheduling choice does not qualify application
performance.

**The local fast lane differs from CI in one way you will see.** The local runner
executes every guarded step and does not evaluate a step's `hashFiles(...)` condition.
CI skips the `recipe:input-field:comparison*` steps when
`recipe/sandboxes/input-field-mui/node_modules` is absent, which on a CI runner is
always. Locally, `recipe:input-field:comparison:check`,
`recipe:input-field:comparison:v2:check` and
`recipe:input-field:comparison:v2:multi-rater:check` fail with `ENOENT` at
`recipe/sandboxes/input-field-mui/node_modules/@mui/material` until the sandboxes are
installed: `npm --prefix recipe/sandboxes/input-field-mui ci` and
`npm --prefix recipe/sandboxes/input-field-polaris ci`. On a tree without those
sandboxes, these three reds are not your change. `publish:check` runs in the same lane
and refuses until the package builds above have run.

**`npm run parity` is deliberately NOT in that list, and it used to be.** The
differ compares contracts against committed *snapshots* of the live Figma file,
and those snapshots expire by design (`MAX_SNAPSHOT_AGE_DAYS`, default 14). At
the time of writing they are 27 days old, so `parity` exits 1 with two
`snapshot-stale` findings on a completely healthy tree — which meant this
section instructed every contributor to reach a green that only the file's owner
could produce. **A `snapshot-stale` finding is not your change**; refreshing the
snapshots means running `parity/extract-figma.plugin.js` inside the live Figma
file, which needs Figma desktop and file access. Any OTHER parity finding *is* a
real three-way drift and should block. CI excludes `parity` by name for the same
reason (`.github/scripts/lane-coverage.ts` carries the exclusion and its
justification, so the exclusion itself cannot rot silently).

Depending on what you touched, also: `npm run plugin:check` (the plugin engine against the mocked canvas), `npm run core:browser-check` (the engine stays browser-safe), `npm run verify:package`, `npm --prefix packages/cli run test`.

**Worker (`workers/assist/`).** It is outside the npm workspaces and has its own
`package.json`. `npm --prefix workers/assist run test` and `npm --prefix workers/assist run typecheck` run from the root
install with no further setup, which is how CI runs them. Only the Worker's `wrangler`
commands (`npm --prefix workers/assist run dev` and `run deploy`) need
`npm --prefix workers/assist install` first; deployment is an owner act. See
[workers/assist/README.md](workers/assist/README.md).

If you touched `recipe/` or recipe-path docs: `npm run recipe:pivot-status:check`
and the archetype gate you changed (`recipe:button:check`,
`recipe:input-field:check`, `recipe:combobox:check`, `recipe:table:check`,
`recipe:calendar:check`). **Do not flip `overallSuccess`.** **Do not restamp
hashed RECORDs.** Product v1 is incomplete (F1) until a true v1-completion
record says otherwise. The playground runs the checked-out engine; its
demonstrations do not qualify the complete conversion or repair journeys.

The held-out canvas-to-code gates preserve their frozen v1/v2 examinations and
compare current engine output with a separate [machine replay baseline](https://github.com/southleft/ds-contracts-poc/blob/5f5c60af73b0260242e55bf012c9d5478845a55f/recipe/evidence/canvas-to-code-held-out-current/README.md).
Keep every subject, refusal and historical file hash. Record candidates into a
new directory using the documented runner, then review the complete changes;
never use the historical runners' `--write` commands to refresh frozen evidence.
An accounting pass does not qualify pixels, interactions, or the full application
journey.

The active work order is [docs/CURRENT.md](docs/CURRENT.md): complete the
React-led journey, Figma-to-React journey, two-way repair and independent React
cohort qualification. Lit/Web Components integration is paused for planned
V1.1; retain its code and evidence without making further adapter work a V1
prerequisite. Add reusable conversion rules and verify their interactions,
rather than a bespoke converter for each component. Existing engine and recipe
checks remain load-bearing, including coverage of deferred adapters. Historical
plans do not override this sequence, and a green lane alone does not complete it.

Contributors may prepare packages and evidence. Tags, publication, deployments
and owner grades require explicit owner approval. See the
[release process](docs/27-release-process.md) for the existing package workflow.

## Public status and housekeeping

Every pull request describes what users can do after the change, what was
verified, what still fails or requires manual work, and the next milestone step.
Update [docs/CURRENT.md](docs/CURRENT.md) when usability, coverage or milestone
status changes. If a change only improves internal machinery, say so explicitly.
Use the README for product purpose and current usability, not an experiment log.

Archive superseded working narratives and detailed handoffs in gitignored
`private/` directories. Keep reproducible fixtures, CI inputs, scoped technical
references and signed evidence available to their checks; do not rewrite grades
or remove evidence required to reproduce a claim. A private archive preserves
local working history, not a replacement for reproducible public validation.

**`npm run docs:check` is the anti-rot gate for prose.** Eval counts, the contract count, the token count, the capture-config count, and every relative link in `README.md` / `CONTRIBUTING.md` / `docs/*.md` are re-derived from the repo and compared to what the docs say; a disagreement fails by name. It reads `evals/results.json` and never runs the suite, so it costs seconds. If you add or remove an eval case, run `npm run eval` (which rewrites `evals/results.json`) and then `npm run docs:check` will tell you exactly which lines to update. A number that is deliberately historical — "Round 5 shipped with 24/24 evals" — gets `<!-- docs-check:ignore -->` on its line, and nothing else does.

## What a good PR looks like

The commit log is this project's evidence trail; treat a message as a receipt, not a label. The exemplars to imitate are the recent ones — `git log --format='%s'` and read the top few in full. They share a shape:

- **What changed and why it was a defect**, stated first, in the user's or the owner's own words when the finding came from them.
- **The mechanism**, concretely — which file, which function, which refusal is now emitted by name.
- **The proof**, with numbers: the gate that now covers it, the byte-identity comparison, the counts before and after.
- **The honest gaps carried forward**, named individually — "threaded but only the Generate path is gate-covered", "the bundles for these two examples were not regenerated". Naming a gap in the commit is how it stays findable; omitting it is how it becomes a surprise.
- **The eval tally** at the end (`162/162` evals), so the log alone shows the suite never went backwards.

A PR that adds a capability without an eval will be asked for the eval. A PR that reports a gap it found and did not fix — clearly, by name — is welcome and is *not* a lesser contribution.

## Bringing a new design system through

If your contribution is a new library round (a capture config, seed contracts, and a promoted contract set), read [docs/21 — Bring Your Own Design System](docs/21-bring-your-own-design-system.md) first. The deliverable that matters is the **PROVENANCE file**: exact pins, a recreate block a stranger can run, the reader configuration with a *why* per knob, the token family split, the smoke probes (including the ones that came back fine), the verbatim pipeline, the per-component gate numbers, and the named residuals before the good news. §8 of that guide is the template.

Engine changes made for one library must be proven inert on the others (doctrine #5), and anything the round could not carry is deferred **by name** in the config's `__note` and the PROVENANCE, never dropped.

## What to edit (and what never to edit)

| Change | Where |
|---|---|
| Component API, anatomy, tokens bindings, events | `contracts/*.contract.json` — then `npm run build` |
| Design tokens | `tokens/*.tokens.json` |
| Schema capabilities | `scripts/contract-schema.ts` (add optional fields; never repurpose; bump docs/02) |
| Generator behavior | `scripts/generate-components.ts`, `scripts/generate-figma.ts` |
| Extraction / brownfield | `extract/` |
| A new library round | `extract/computed/configs/<lib>.json` + `examples/<lib>/` — see [docs/21](docs/21-bring-your-own-design-system.md) |
| Docs numbers | nowhere by hand — they are derived; `npm run docs:check` names every disagreement |
| **A CLI verb's shape or behavior** | four user-facing surfaces move together: `README.md` (the three journeys), `site/src/pages/get-started.ts`, `site/src/pages/cli.ts`, and — if the command line itself changes — `evals/fixtures/journey-commands.json`, which the site renders and the journey evals execute |
| **Never by hand** | `src/components/`, `figma-sync/*.js` (generated), `catalog/catalog.json`, `contracts/contract.schema.json` |

Hand-editing generated output is drift — the differ will flag it, which is the product working, not a bug to route around.

## Contract change policy

Semver semantics ([docs/02](docs/02-contract-spec.md)): added optional prop = minor; removed/renamed prop or value = major; widening a slot's `accepts` = minor, narrowing = major. The PR diff of a contract *is* the design-system change review — write descriptions for a designer and an engineer reading the same page.

The **schema** (`@ds-contracts/schema`) follows the same rule, and a schema major is a package, not a commit: removing or renaming a schema field ships (1) the old spelling refused *by name* with the new spelling in the message (a `z.never()` tombstone quoting `LEGACY_V<n>`, never a bare "unrecognized key"), (2) a codemod under `ds-contracts migrate` built on the one migration function the schema package exports, run over every committed contract dir in the same change (`npx tsx packages/cli/src/cli.ts migrate . --quiet`; `contracts:migrate:check` is the gate), (3) regeneration of every surface that embeds a contract (figma scripts, GENESIS batches, bundles, goldens, the plugin engine receipt — each per its documented recipe; generated CODE surfaces must stay byte-identical), and (4) a `BREAKING` CHANGELOG entry naming the rename table. Tool-specific facts live under `bindings.<surface>` at every level; a new top-level field that names a tool is a review refusal.

## Honesty conventions

- Limits are documented where the capability is claimed, not in a footnote elsewhere.
- Extraction/inference marks every heuristic (`confidence: "inferred"`) and reports everything it can see but not read — silent omission is a bug of the highest severity here.
- If a check is skipped, the output must say it was skipped.

The manual required-facts recorder remains available as `node --import tsx scripts/required-facts-check.ts --write`; use it only for a reviewed baseline change. The required-facts CI gate is unchanged.

The legacy live gauntlet remains available as `node --import tsx extract/figma/gauntlet/live/gauntlet.ts`; its convenience npm alias was retired. No CI gate was removed.
