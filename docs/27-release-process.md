# 27 · Coordinated release process

> **Current state (2026-08-30).** This runbook is for the
> **universal-contract** packages (`@ds-contracts/cli`, `schema`,
> `emitter-web-components`, `core`). Recipe-IR never shipped as an npm RC;
> publish of a recipe surface is **deferred**. GitHub releases
> `v1.0.0-rc.1` and earlier **predate** the pivot and are not the v1 proof.
> Product v1 is incomplete (F1). Do not invent a new semver from this page.
> See [docs/32](32-recipe-ir-pivot.md) and the README
> [What's released vs what's proven](../README.md#whats-released-vs-whats-proven).

This is the runbook for a coordinated release candidate of that older
envelope. It separates source, package, registry, GitHub, Figma, and
deployment evidence so a green build is never mistaken for a published
release.

## Candidate inventory

| Surface | Candidate in source | Registry state checked 2026-08-07 | Release action |
| --- | --- | --- | --- |
| Repository/reference implementation | `1.0.0-rc.1` | private root package; not published to npm | signed Git tag and GitHub prerelease |
| `@ds-contracts/cli` | `0.5.0-rc.3` | `latest` is `0.4.0` · `next` is `0.5.0-rc.1` | publish exact RC under `next` |
| `@ds-contracts/schema` | `17.0.0-rc.1` | `latest` is `16.0.0` · `next` is `16.1.0-rc.1` | publish exact RC under `next` — a MAJOR (schema 17 `bindings` hoist; consumers run `ds-contracts migrate`) |
| `@ds-contracts/emitter-web-components` | `0.4.0-rc.2` | `latest` is `0.3.0` · `next` is `0.4.0-rc.1` | publish exact RC under `next` |

Manifest versions are source state only. The candidate is not released until
the release checklist records all applicable human approvals and post-release
checks.

## Roles and approval boundaries

- The release driver prepares evidence and records command output.
- The release owner approves the exact commit, signed tag, and GitHub
  prerelease.
- An npm owner approves each publication and dist-tag change.
- A Figma file owner performs and reverses the live drift probe.
- A deployment owner approves direct uploads to Cloudflare and verifies live
  bytes.
- The security owner disposes of dependency-review, audit, and secret-scan
  findings.

One person may hold multiple roles, but each approval remains a separate
checklist line. Preparation commands below are read-only or write only build
artifacts; tag, publish, release, and deploy commands must not be run before
their approval.

## 1. Freeze the exact commit

1. Confirm the working tree contains no unreviewed files. Generated coverage
   output is not release input.
2. Record `git rev-parse HEAD`, `git status --short`, Node/npm versions, and the
   lockfile hash in [the checklist](../RELEASE_CHECKLIST.md).
3. Verify the candidate versions from the four package manifests.
4. Query registry state rather than copying this document:

```bash
npm view @ds-contracts/cli version dist-tags --json
npm view @ds-contracts/schema version dist-tags --json
npm view @ds-contracts/emitter-web-components version dist-tags --json
```

If an intended RC version already exists, stop. npm package versions are
immutable; compare the published tarball with the candidate and either accept
the exact existing bytes or choose a new version.

## 2. Clean install and deterministic gates

Use the existing checkout under AGENTS.md; do not create a clone or worktree.
On macOS:

```bash
npm ci
npm run ci:lanes
npm run docs:check
npm run test:v1-definition
npm run v1:definition:check
npm run ci:lane fast
npm run ci:lane full
npm run ci:lane catalog-visual
node scripts/audit-dependencies.mjs -- --production
```

Then the whole definition in one command, on the frozen commit, with no
shortcut flags:

```bash
npm run v1:readiness
```

It runs every row of [docs/26](26-v1-definition.md) — each acceptance chain,
each evidence link, the V1-REL-01 audit ledger — and writes
`parity/receipts/v1/READINESS.md` (row · state · command · seconds · evidence)
plus `AUDIT-LEDGER.md`. Keep receipts private; the owner attaches final evidence to the release. The CI full lane
runs the same script with `--trust-lanes --pre-release`, which cites the lane
runs instead of repeating them and names the post-publish chain and the open
human ledger rows; a release run passes neither flag, so a row that is red
only before publication (`deploy:check`) stays red until the deploy happens.

Install the browser prerequisites printed by the lane runner. The
catalog-visual lane also requires Inter. Record exact command, platform, commit,
exit code, and artifact hashes; do not summarize a skipped prerequisite as
green.

Linux evidence comes from the required `fast`, `full`, `catalog-visual`, and
`security` checks on the same commit. Compare the Ubuntu results with the
macOS rehearsal. A platform-only difference must be explained and approved;
do not loosen a baseline merely to make both platforms green.

The manually dispatched `.github/workflows/release-candidate.yml` runs the
non-publishing package build on both Ubuntu and macOS and uploads tarballs,
`SHA256SUMS`, a manifest, and machine-readable provenance. It never tags,
publishes, or deploys; its artifacts are evidence for the human gates below.

## 3. Build and inspect packages

Use Node 20.19.4 and the shared builder from a clean checkout:

```bash
node scripts/build-release-candidate.mjs
node scripts/test-release-publication.mjs
npm run publish:check
```

The builder runs the CI release gates, builds schema, core, CLI and the emitter
in order, checks the exact package file allowlists and requires two packs to
produce identical bytes. `dist/release-candidate/` contains four tarballs,
`manifest.json`, `SHA256SUMS` and `provenance.json`. Read the provenance's
commit, dirty state and every gate result; an exit code alone is insufficient.
The publication test verifies the actual archives and exercises refusal controls
without registry writes. It leaves the original artifacts unchanged.

The installed two-system trial is separate evidence: these package checks do
not establish an outside-user, clean-machine or general conversion result.

## 4. Migration review

Release notes must tell adopters:

- CLI `0.5.0-rc.3` is newer than the stable `0.4.0` and than the published
  `next` RC (`0.5.0-rc.1`); install it by exact version while it is an RC. Re-run dry-run/review stages before allowing
  `promote`, `figma receive --apply`, or PR-writing commands to change files.
- Promotion now carries and checks contract provenance. A stale capture may be
  refused instead of overwriting a newer approved contract. Preserve the
  provenance fields and anchor sidecars; do not strip them to bypass a
  refusal.
- Static extraction may refuse or leave geometry-only content empty instead of
  inventing visible text. Review proposals that previously depended on a
  placeholder.
- Schema `17.0.0-rc.1` is spec v17 — a BREAKING rename (`figmaRepresentation`,
  `figmaStatePreviews`, `anchors.*`, `slot.figmaProperty` → `bindings.<surface>.*`).
  A v16 document is refused by name; consumers run `ds-contracts migrate <dir>`
  over their contracts and test validation and generated types against the RC
  before changing their range.
- Emitter `0.4.0-rc.2` is newer than stable `0.3.0`. Consumers must install the
  exact RC, regenerate in a disposable output directory, and compare emitted
  Custom Elements, CSS, demos, and Custom Elements Manifest output before
  adopting it.
- npm `latest` remains the stable line during RC evaluation. Examples and
  automation must pin the exact RC or use the `next` tag intentionally.
- The assist Worker now reserves the global model budget through the
  `BudgetCoordinator` Durable Object and stores bridge kind+payload atomically.
  Its first rollout requires Node 22+ for Wrangler and must keep
  `ASSIST_ENABLED=false` through the next UTC-day boundary before enabling the
  new coordinator, so the legacy KV day's spend cannot be reset mid-day.

Any additional contract or CLI incompatibility discovered during rehearsal
must be added to the release notes before approval.

## 5. Figma live receipt

The offline gates are necessary but do not replace a live canvas probe:

```bash
npm run canvas:binding:check
npm run variant-drift:check
```

The release PR must link the committed
[live canvas-variant drift receipt](../parity/receipts/live-figma-variant-drift.md).
A Figma file owner verifies on the release commit that a controlled edit inside
one variant changes the fingerprint and reports the part/layout/binding delta,
then restores the value and variable binding. Record before/edit/after stamps
and confirm the final file is clean. Do not include credentials or private API
responses in the receipt.

## 6. Deployment rehearsal

Build all direct-upload artifacts without deploying:

```bash
npm run plugin:zip
npm run build:playground
npm run site:build
npm run deploy:check
```

Before deployment, `deploy:check` may correctly report that live sites contain
older bytes. Record that as expected drift, not a passing result. Preserve
hashes for the plugin zip, playground entry, and spec-site entry. The Linux
scheduled workflow and macOS rehearsal must either agree or carry an approved
platform-difference disposition.

## 7. Provenance and publication

The owner dispatches `.github/workflows/publish-rc.yml` from the reviewed
`main` commit with `confirm: PUBLISH_RC`. Only the owner publishes, tags,
creates releases or shares the private trial with outside users.

The build job uses Node 20.19.4 and the same four-package release builder as
CI, then runs the registry freshness preflight. All four versions must be
`-rc.N`. The job exposes manifest and provenance hashes separately from the
uploaded archives. The protected `npm-rc` job downloads those exact artifacts,
checks both pinned hashes, commit, clean state, toolchain, full passing gate
inventory, package identities, sizes and archive hashes before producing any
publish plan. A failed check prevents every registry write. No package is
rebuilt or repacked for publication. Node 24/npm 12 is used only in this job
for npm trusted publishing.

The owner must configure the `npm-rc` environment's reviewers and each package's
npm trusted publisher (`cli`, `schema`, `core`, `emitter-web-components`) for
this repository and workflow. The owner then reviews the build receipts and
approves the protected job. It publishes missing exact versions under `next`
with provenance and compares downloaded **package file contents** for every
version, including versions already present. That last comparison is not a
compressed-archive identity check. A conflicting existing version requires a
new version; it is never overwritten. The final check requires all four
`next` tags to match. Actual registry publication remains unverified until the
owner performs it; a dry run is not a published release.

A local OTP-based `npm publish --tag next` remains possible but does not
create GitHub Actions provenance; do not describe it as attested. If the owner
accepts that exception, record the explicit disposition in the checklist and
release notes.

After the workflow completes, verify independently of it:

```bash
npm view @ds-contracts/schema@17.0.0-rc.1 version dist.tarball dist.integrity --json
npm view @ds-contracts/emitter-web-components@0.4.0-rc.2 version dist.tarball dist.integrity --json
npm view @ds-contracts/cli@0.5.0-rc.3 version dist.tarball dist.integrity --json
npm view @ds-contracts/core@0.1.0-rc.1 version dist.tarball dist.integrity --json
npm view @ds-contracts/core dist-tags --json
npm view @ds-contracts/schema dist-tags --json
npm view @ds-contracts/emitter-web-components dist-tags --json
npm view @ds-contracts/cli dist-tags --json
```

The RC publication must not move `latest`. Confirm each package's `next`
resolves to the RC and `latest` remains the stable version. Install all exact
RCs in a second empty directory and repeat the consumer smoke.

## 8. Tag, GitHub prerelease, and deploy

After release-owner approval, create a signed annotated tag on the verified
commit and push that exact tag. Create a GitHub **prerelease** from it. Attach
the changelog, migration notes, package names and hashes, registry links,
attestation status, live Figma receipt, CI links, deployment status, and all
known limitations.

The repository has no `v0.7.0` tag. Version `0.7.0` was introduced at
`cd886e97a2f45464d1b0883a2adce3efab6acdaa` on 2026-07-20. Do not fabricate or
move history. The owner must choose one disposition:

1. approve a signed annotated historical `v0.7.0` tag pointing to that exact
   commit, then publish it without changing the commit; or
2. leave the tag absent and state that disposition explicitly in the RC GitHub
   release notes.

Only after deployment-owner approval:

```bash
npm run deploy
npm run plugin:zip
npm run build:playground
npm run site:build
npm run deploy:check
```

The final `deploy:check` must be green and the manually dispatched
`deploy-check` workflow must point at the release commit.

## 9. Rollback

Tags and published package versions are immutable evidence. Never move or
overwrite them.

- **npm:** remove a bad RC from `next` by assigning `next` to the last approved
  prerelease or removing the tag. Deprecate the bad exact versions with a
  message pointing to the replacement. Prefer deprecation over unpublish.
- **GitHub:** mark the prerelease withdrawn and add the replacement/disposition
  without deleting evidence.
- **Deployments:** check out the last approved release commit, rebuild from its
  lockfile, deploy through the same human-approved path, then run
  `deploy:check`.
- **Figma:** do not apply a suspect bundle. If already applied, use the approved
  prior bundle through the normal drift-aware update path and verify identity
  and instance preservation.
- **Source:** fix forward with a new RC version. Do not republish an existing
  semver or retarget a signed tag.

Record the incident, affected surfaces, exact rollback commands, and final
registry/deployment state in the checklist and GitHub release.
