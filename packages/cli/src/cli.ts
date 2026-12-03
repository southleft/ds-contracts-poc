/**
 * ds-contracts — the CLI entry. Thin dispatch over command modules; every
 * verb is a shell around the SAME engine the reference repo's npm scripts
 * run (core barrel + extraction + diagnose + generator), esbuild-bundled.
 * Only `figma-to-react` reaches outside the bundle: it packages with the
 * pinned esbuild, typescript and @types/react dependencies, and checks with
 * playwright-core (optional, loaded lazily, as `extract --computed` does).
 */
import { CliUsageError } from './lib.js';
import { ContractViolationError } from '../../../scripts/generate-components.js';
import { figmaToReactCommand } from './commands/figma-to-react.js';
import { initCommand } from './commands/init.js';
import { onboardCommand, promoteCommand } from './commands/onboard.js';
import { extractCommand } from './commands/extract.js';
import { generateCommand } from './commands/generate.js';
import { figmaCommand } from './commands/figma.js';
import { diffCommand } from './commands/diff.js';
import { proposePrCommand } from './commands/propose-pr.js';
import { migrateCommand } from './commands/migrate.js';
import { roundtripCommand } from './commands/roundtrip.js';
import { serveReview } from './review-server.js';
import { reviewCommand, REVIEW_USAGE } from './commands/review.js';
import { verifyReviewCommand, REVIEW_VERIFY_USAGE } from './commands/review-verify.js';

declare const __DS_CONTRACTS_CLI_VERSION__: string;
const VERSION = typeof __DS_CONTRACTS_CLI_VERSION__ === 'string' ? __DS_CONTRACTS_CLI_VERSION__ : 'dev';

const USAGE = `ds-contracts ${VERSION} — contracts as the deterministic bridge between design and code

Usage: ds-contracts <command> [options]

Commands:
  review serve [--port <number>]            open the local component comparison application.
  review verify --review <json> --dump <json> --out <dir> [--pinned]
                                            check a saved draft against its supplied capture.
  review --prepared <dir> --capture <json>    export a portable component comparison from supplied
          [--fonts <manifest>] --out <json>  inputs; no conversion, network access or new verdict.
          [--source-session <dir>]          attach pinned authored source from its ready session.
  mcp [--profile <file>] --root <dir> --session <dir> --figma-server <file>
                                            serve the one-component MCP workflow over stdio.
  roundtrip inspect --profile <file>          inspect declarations without executing source.
  roundtrip start --profile <file> --out <dir>  capture a declared React component and begin a
  roundtrip <action> --session <dir>           system-aware, reviewed token round trip.
                                              Actions: sync, accept, read, review, apply, refresh, status, discard.
  figma-to-react --url <component-set link>   a Figma component set → an installable React
          | --dump <dump.json>                package (<out>/<name>.tgz), then CHECKED against
          --out <dir> [--name <npm name>]     the design: each variant is mounted from the
          [--fonts <manifest.json>]          installed package in a clean Vite app and reported
          [--capture <set.capture.json>]      PASS, FAIL or UNVERIFIED. --url reads FIGMA_TOKEN
          [--allow-failures]                  from the environment. Any FAIL exits 1 unless
                                              --allow-failures. --fonts supplies the design's
                                              font files; a face it lacks is refused by name (exit 3).
                                              The check needs a Chromium:
                                              npx playwright-core install chromium. Node 20.19+ (20.x) or 22.12+,
                                              macOS and Linux.
  react-to-figma --out <dir>                  this React library's components → contracts and,
          [--storybook-dir <library>]        with --file-key, Figma programs: builds and serves the
          [--profile <profile.json>]         library's own Storybook, reads it in the pinned reader
          [--file-key <key>]                 (Docker), one line per component, refusals named.
  onboard <package-or-path>                   PHASE 1 of the code → canvas pipeline: detect the
          [--components a,b,c]                adapter/styling, create or reuse a sandbox (a PATH
          [--workspace <dir>] [--force]       is npm-packed to a tarball so its deps really
                                              install; an npm PACKAGE is extracted from its
                                              INSTALLED copy — a dist-only package is refused by
                                              name, the cwd's own repo is never extracted), seed
                                              contracts from the static pass, DRAFT the capture
                                              config — then STOP at the review gate and print
                                              what a human must decide and why. A target with no
                                              token file gets a SKELETON DTCG (author it before
                                              phase 2's promote; flat leaf names = css var minus
                                              "--"). A directory that already carries a
                                              ds-library.json is ADOPTED. (--force starts a NEW
                                              onboarding over a workspace that already has one
                                              in flight; it does NOT skip the phase-2 review
                                              gate — nothing does.)
  onboard --continue                          PHASE 2: capture → promote → emit → bundle →
          [--channel-key K] [--dry-run]       publish to the standing channel. The designer
          [--bridge <url>]                    clicks "Check for updates" — NO JSON ON A CLIPBOARD.
          [--from capture|promote|emit|       REFUSES an unreviewed capture config by name; there
                bundle|publish]               is no flag that skips the gate (--from resumes a
                                              run over artifacts that already exist; the gate
                                              still runs first, whatever stage you resume from)
  promote --config <ds-library.json>          computed-capture artifacts → promoted contracts +
                                              minted token tree (source-alias pass, provenance
                                              anchors, statePreviews probe, resolution
                                              guard). Also runs as onboard's promote stage.
  init [--detect] [--force]                   write ds-contracts.config.json here (--detect
                                              prefills adapter/root/tokens + styling hints from
                                              the repo — marked detected, NOT confirmed;
                                              --force overwrites an existing config)
  extract [config] [--reconcile]              code → proposed contracts (react-tsx | cem adapter)
          [--draft-capture-config]            + DRAFT computed-capture config with "__review:*"
                                              markers (the capture runner refuses it unreviewed)
          [--accept-candidates exact|<file>]  + bulk raw-value → token acceptance: unique
                                              exact-value candidates only, every acceptance
                                              ledgered, ambiguity refused by name
  extract --computed --config <capture.json>  real-browser computed-style capture
          [--harness <dir>] [--out <dir>]     (needs playwright-core + Chromium; degrades by name)
  generate <contracts..> --out <dir>          contract → code
          [--target react|html|react-inline|figma-script|code-connect|<registered>]
          [--tokens f,f] [--icons dir] [--stories] [--emitter <module>]
  figma <contracts..> --out <dir>             contract → Figma sync scripts
          [--tokens f,f] [--icons dir] [--file-key KEY]
  figma bundle <contracts..> --out <file>     contracts + tokens → ONE self-contained
          --tokens <base[,minted]>            CONTRACTS-BUNDLE JSON (the only thing a user
                 | <dir> | <slot>=<file>,…    pastes into the plugin — it syncs the tokenSet
          [--modes <light[,dark]>]            as a named collection, or a LAYERED set as
          [--name <collection>]               Primitives / Brand / Semantic, and builds the
          [--icons dir]                       components; every contract is COMPILED here
                                              and a refusal lists every contract by name;
                                              icon assets referenced by the contracts embed
                                              as SVG text — required when refs exist;
                                              deterministic: same inputs → identical bytes)
  figma push <file> --code <CODE>             send a CONTRACTS-BUNDLE to the plugin bridge
          [--bridge <url>]                    (pairing-code flow, deliver-once, 15-min TTL —
                                              the ad-hoc path: both people, same minute)
  figma claim-channel [--bridge <url>]        mint a STANDING CI↔Figma channel: a write key
                                              (a CI secret — it publishes) + a read key
                                              (sha256 of it — the half the designer pastes
                                              into the plugin; it can never publish)
  figma publish <file> [--channel-key K]      publish a CONTRACTS-BUNDLE to that channel —
          [--bridge <url>] [--dry-run]        CI pushes whenever, the designer checks
          [--repo o/n] [--run-id] [--commit]  whenever, neither waits. GitHub Actions
          [--ref] [--run-url]                 context auto-detects into a provenance
          [--no-provenance]                   SIBLING (never inside the bundle bytes).
                                              Key: --channel-key or DS_CONTRACTS_CHANNEL_KEY,
                                              in memory only, never persisted or logged.
  figma receive --out <contracts-dir>         the dev door: print a pairing code, wait for the
          [--bridge <url>] [--apply]          plugin's proposed contract, land it as a reviewed
                                              local diff (writes NOTHING without --apply). With
                                              --apply it ALSO generates the component code that
                                              contract produces — same as propose-pr, from the
                                              generate section of ds-contracts.config.json; with
                                              no recorded target it says so and writes no code.
  diff [config]                               parity referee: contracts vs code/design
                                              exit 0 clean · 1 drift · 2 error
  migrate <paths..> [--check]                 schema 17 codemod: rewrite every JSON document
                                              under <paths> from the v16 spellings
                                              (figmaRepresentation, figmaStatePreviews,
                                              anchors.*, slot.figmaProperty) to bindings.<surface>.*;
                                              --check writes nothing, exit 1 if any remain
  propose-pr <file> --repo owner/name         open the contract change + generated code as one PR
          [--token t] [--base b] [--path p] [--title t] [--target t]
          [--code-path d] [--tokens f,f] [--icons d] [--stories]
          [--no-code] [--dry-run]             (targets are never guessed: --target wins, else the
                                              "generate" block of ds-contracts.config.json, else
                                              the contract alone AND the body says so)

--tokens on generate / figma / propose-pr takes any mix of:
  path/to/file.dtcg.json    a DTCG file
  path/to/dir               a DIRECTORY — every *.tokens.json / *.dtcg.json
                            inside it, recursive and sorted
  slot=path/to/file.json    an explicit SLOT: primitives | semantic | light |
                            dark | brand | brand.<name>
Each file is routed to one slot. Unnamed files follow the *.tokens.json layer
convention (brand.<n>.tokens.json, *.light.*, *.dark.*, *semantic*,
*primitives*); anything else is a flat foreign set and lands in primitives.
Two files that define the SAME token differently inside ONE slot are refused
by name — a light tree merged over a dark one emits a dark component whose
own header says light, so the merge that would hide it is not allowed.

On "figma bundle", --tokens is the same FLAG (never positional) and takes
ONE of two shapes — a FLAT set: <base[,minted]> (one flat DTCG base file,
optionally the minted tree second; base=/minted= name them; --modes adds
light/dark overrides of base) — or a LAYERED set: a directory, or slot=file
entries (primitives, semantic, light, dark, brand, brand.<name>; bare
*.tokens.json files follow the layer convention; --modes fills light/dark).
Mixing the two is refused by name. A layered set lands in the plugin as the
Primitives / Brand / Semantic collections, and contract refs resolve through
primitives → brand.default → semantic → light, as the repo's own CSS does.

ds-contracts <command> --help prints that command's section from this reference.
`;

const COMMAND_HELP: Record<string, string> = {
  mcp: `ds-contracts mcp — one registered component through MCP stdio

  [--profile <source-profile.json>] --root <source directory>
  --session <private session directory> --figma-server <figma-console-mcp/dist/local.js>

Requires figma-console-mcp 2.5.0 with @modelcontextprotocol/sdk 1.32.2 installed
alongside it. Omit --profile for guided registration or to resume saved registration.
Start with registration_requirements, then diagnose_component. Open Desktop Bridge
in the registered Figma file before capture or synchronization.
See GETTING-STARTED.md for the tools, setup and recovery limits.
`,
  roundtrip: `ds-contracts roundtrip — a declared React component, native Figma and reviewed source edits

  inspect --profile <profile.json> [--root <source root>]
  start --profile <profile.json> --out <session> [--root <source root>]
  sync --session <session> [--port 9232|9231|9233]
  accept --session <session> --snapshot <Figma result.json>
  read --session <session>
  review --session <session> --snapshot <Figma result.json>
  apply --session <session> --digest <reviewed digest>
  refresh --session <session>
  review-source --session <session>
  apply-source --session <session> --digest <reviewed digest>
  status --session <session>
  discard --session <session>

Inspect reads declared files, token aliases and dependencies without running builds,
source, Docker or Figma. It does not check exports, selectors, rendered styles or behavior.
Capture uses the source component, stylesheet and supplied font in pinned Chromium (Docker).
Start, apply and refresh prepare a guarded Figma program. Use sync, then Connect and run
in the plugin's Advanced tab, to exchange it and verify the result automatically.
Sync on a ready session reviews canvas changes. Apply requires the reviewed digest.
Read and accept support a manual JSON handoff. Discard cancels an unapplied review.
Only declared source-backed color, positive px font-size and supported gap tokens and aliases can be
written back. Other canvas edits, unmodeled reflow and missing dependencies are refused.
Review-source captures a changed declared stylesheet separately and shows measured radius edits.
Apply-source approves that exact capture before sync patches the existing Figma nodes.
This first source-update path requires prebuilt styles and permits only literal radius changes
on declared frame parts; source code, dependencies, token bindings and other fields stay fixed.
Behavior remains in the original React source.
This opt-in workflow requires an explicit profile. It does not qualify arbitrary components.`,
  'react-to-figma': `ds-contracts react-to-figma — this React library's components → contracts and Figma programs

  react-to-figma --out <dir> [--storybook-dir <library> | --storybook <url>] [--profile <profile.json>]
    [--only <titles.json>] [--file-key <figma file key> [--write]]
  react-to-figma (--prepared <checked-output> | --resume) --out <session> --file-key <key>
    [--mode light|dark] [--brand default] [--write] [--retry-creation]

Prepared libraries use the existing companion's Build → Connect the local source workflow on localhost:5181.
--resume reopens retained inputs; --retry-creation requires --resume --write and a confirmed refusal. Omit it after an interrupted retry.

Builds the library's own Storybook (default: the current directory) with its own
storybook binary and serves it locally; a library without one is refused by name.
Reads every story in the pinned reader (needs Docker), then writes each component's
contract and, with --file-key, the Figma programs that write it into that file. One
line per component: written, with its variants, or refused, with every reason.
--profile names the system's components, axes and conventions (a drafted one works
here and counts nowhere). --write then serves the programs on localhost:9232 until the
ds-contracts plugin's "React to Figma runner" → "Connect and run" writes them into the open
file: create-only, nothing archived or renamed, and a file with another key is refused.
One line per set: written, or the program's error by name.`,
  review: `${REVIEW_USAGE}
review serve [--port <0-65535>]
${REVIEW_VERIFY_USAGE}

Serve the component comparison app on a loopback address, using an available port
by default. Open the printed URL and load your review files. Requires 50 GB free
on the working disk. Temporary packages are removed when stopped with Ctrl+C.
Save contract draft preserves the baseline and draft, not temporary React props.
Verify builds a new package and checks it against the supplied capture and matching
design dump. It requires a fresh output directory and exits zero only on a pass.
--pinned uses the existing Docker renderer. Older reviews without a recorded system
profile must be re-exported first. Verification does not establish capture freshness
or arbitrary behavior equivalence.
Content checks use FIGMA_TOKEN from the environment for read-only Figma requests;
without it verification remains incomplete.

The export writes one portable file for the comparison app, including
the supplied capture, contract/token graph, font bytes and license notices.
Verifies request, archive and available font digests; refuses an existing output.
The supplied check status is preserved, not reverified. Capture freshness is not
established. The app rebuilds React using its current engine, so this does
not attest to that preview or execute the original checked archive. No token,
browser, Docker, Figma write or repository access is needed for this export.`,
  'figma-to-react': `ds-contracts figma-to-react — a Figma component set → a checked React package

  figma-to-react --url <figma component-set link> --out <dir>
  figma-to-react --dump <dump.json> --out <dir>
    [--name <npm package name>] [--fonts <manifest.json>] [--native-strokes <receipt.json>]
    [--profile <profile.json>] [--into <dir>] [--pinned]
    [--allow-failures | --require-pass] [--from-session <dir>]

Writes <out>/<name>.tgz (install it with npm install <path>), <out>/request.json
and <out>/result.json, then checks the package against the design: every Figma
variant is mounted from the installed package in a clean Vite app, compared
with Figma's own image (5% limit, on white and on black) and checked for every
text and icon it draws. Each variant is reported PASS, FAIL (with the reasons)
or UNVERIFIED (not measurable: without FIGMA_TOKEN there are no Figma images).
Any FAIL exits 1 unless --allow-failures; the package is written either way.
--require-pass makes every non-pass exit nonzero before --into copies anything.
It conflicts with --allow-failures; reports and generated packages are retained.
--from-session binds --dump and --capture to a ready source roundtrip or observed
prepared native session. It also requires --profile and a new output directory.
Only an existing figmaButton declaration's file/node IDs are retargeted. Original
and resolved profiles and their hashes are retained; capture freshness is not
independently attested. No source or Figma changes are made by this import.
--fonts provides local font files in a sha256-pinned manifest. The files are
authenticated before any fetch or output, and the faces are recorded in result.json.
Every face the design's text draws must be supplied: a missing face is refused by
name before anything is packaged or checked (exit 3, <out>/font-preflight.json).
--capture takes the Sync Runner's <set>.capture.json as the reference images instead of
Figma's REST exports (a token is still used for the text and icon check).
--pinned uses the source reader's pinned Docker browser and font-rendering options
for the existing consumer check. Docker and the Chromium prerequisite are required.
--profile switches on the engine conventions a system profile names (an unknown
one is refused by name before any fetch); its sha256 is recorded in result.json.
--into copies the generated sources (each <Name>/ folder, index.ts, tokens.css)
into a directory of your library once the run exits 0. A path there that holds
other content is refused by name and nothing is written.
A green check is printed only when every variant passed.

  FIGMA_TOKEN   a Figma personal access token (file read). Required for --url;
                with --dump it lets the check fetch Figma's images. Read from
                the environment only.
  Chromium      the check needs one: npx playwright-core install chromium
                (without it the command says NOT CHECKED and exits 0).

Requires Node 20.19+ (20.x) or 22.12+, on macOS or Linux. The reference repo's demo
contracts and tokens ship with the engine and still inform name linking and
nearest-token matching.
`,
  onboard: `ds-contracts onboard — code → canvas pipeline (two phases)

Phase 1:
  ds-contracts onboard <package-or-path>
    [--components a,b,c] [--workspace <dir>] [--force]

  Detect adapter/styling, seed contracts, DRAFT capture config, then STOP at
  the human review gate. --force restarts phase 1 over an in-flight workspace;
  it does NOT skip the phase-2 review gate.

Phase 2:
  ds-contracts onboard --continue
    [--channel-key K] [--dry-run] [--bridge <url>]
    [--from capture|promote|emit|bundle|publish]

  Capture → promote → emit → bundle → publish. Refuses an unreviewed capture
  config by name. --from resumes a stage; the review gate still runs first.

Also:
  ds-contracts promote --config <ds-library.json>
`,
  promote: `ds-contracts promote --config <ds-library.json>

Computed-capture artifacts → promoted contracts + minted token tree
(source-alias pass, provenance anchors, bindings.figma.statePreviews, resolution guard).
Also runs as onboard's promote stage.
`,
  init: `ds-contracts init [--detect] [--force]

Write ds-contracts.config.json here.
  --detect  prefills adapter/root/tokens + styling hints (detected, not confirmed)
  --force   overwrite an existing config
`,
  extract: `ds-contracts extract — code → proposed contracts

  extract [config] [--reconcile]
  extract [--draft-capture-config]
  extract [--accept-candidates exact|<file>]
  extract --computed --config <capture.json>
           [--harness <dir>] [--out <dir>]

Static adapters: react-tsx | cem.
--draft-capture-config writes a capture config with __review:* markers (refused
until reviewed). --computed needs playwright-core + Chromium.
`,
  generate: `ds-contracts generate <contracts..> --out <dir>
  [--target react|html|react-inline|figma-script|code-connect|<registered>]
  [--tokens f,f] [--icons dir] [--stories] [--emitter <module>]

Contract → code. See top-level --help for --tokens slot routing.
`,
  figma: `ds-contracts figma — contract ↔ Figma surfaces

  figma <contracts..> --out <dir> [--tokens f,f] [--icons dir] [--file-key KEY]
  figma bundle <contracts..> --out <file> --tokens <base[,minted]> | <dir> | <slot>=<file>,…
       [--modes <light[,dark]>] [--name <collection>] [--icons dir] [--strict]
  figma push <file> --code <CODE> [--bridge <url>]
  figma claim-channel [--bridge <url>]
  figma publish <file> [--channel-key K] [--bridge <url>] [--dry-run]
       [--repo o/n] [--run-id] [--commit] [--ref] [--run-url] [--no-provenance]
  figma receive --out <contracts-dir> [--bridge <url>] [--apply]

Bundle is the one-paste CONTRACTS-BUNDLE. receive writes nothing without --apply.
--strict (or DS_REQUIRED_FACTS=refuse) REFUSES to write a bundle carrying a set
that is missing a load-bearing fact for its archetype — a card with no column
axis mints as a pill, a dialog without one mints as a single row. Without it
every missing fact is still NAMED, and the bundle is written anyway. A strict
bundle records its posture, so the plugin refuses the same paste.
`,
  diff: `ds-contracts diff — parity referee / English summarizer

  diff [config]
    Contracts vs code/design. Exit 0 clean · 1 drift · 2 config error.

  diff --summarize --base <before.json> <after.json>
    English per-channel contract diff (docs/18 G11). Exit 0 if identical,
    1 if channels changed, 2 on usage/config errors.
`,
  migrate: `ds-contracts migrate <paths..> [--check] [--quiet]

The schema 17 codemod. Rewrites every *.json under <paths> (files or
directories; node_modules/.git/dist skipped) from the v16 contract spellings
to v17 — the ONE rename table @ds-contracts/schema ships:
  figmaRepresentation        → bindings.figma.representation
  figmaStatePreviews         → bindings.figma.statePreviews
  anchors.figma              → bindings.figma.anchors
  anchors.code               → bindings.code.anchors
  <part>.slot.figmaProperty  → <part>.slot.bindings.figma.property
Files without a v16 spelling are untouched. Each rewritten file keeps its own
indentation and trailing newline; a file that cannot round-trip byte-for-byte
is REFUSED by name (exit 1), never reformatted. --check: write nothing, exit 1
while any file still carries a v16 spelling.
`,
  'propose-pr': `ds-contracts propose-pr <file> --repo owner/name
  [--token t] [--base b] [--path p] [--title t] [--target t]
  [--code-path d] [--tokens f,f] [--icons d] [--stories]
  [--no-code] [--dry-run]

Open the contract change + generated code as one PR. Token:
--token, DS_CONTRACTS_GITHUB_TOKEN, or GITHUB_TOKEN (in memory only).
`,
};

function wantsHelp(argv: string[]): boolean {
  return argv.some((a) => a === '--help' || a === '-h' || a === 'help');
}

async function main(): Promise<number> {
  const [command, ...rest] = process.argv.slice(2);
  switch (command) {
    case undefined:
    case 'help':
    case '--help':
    case '-h':
      console.log(USAGE);
      return command === undefined ? 2 : 0;
    case '--version':
    case '-v':
      console.log(VERSION);
      return 0;
    case 'onboard':
    case 'promote':
    case 'init':
    case 'extract':
    case 'generate':
    case 'figma':
    case 'diff':
    case 'propose-pr':
    case 'mcp':
    case 'migrate':
    case 'figma-to-react':
    case 'react-to-figma':
    case 'roundtrip':
    case 'review':
      if (wantsHelp(rest)) {
        console.log(COMMAND_HELP[command] ?? USAGE);
        return 0;
      }
      break;
    default:
      break;
  }
  switch (command) {
    case 'review':
      return rest[0] === 'serve' ? serveReview(rest.slice(1)) : rest[0] === 'verify' ? verifyReviewCommand(rest.slice(1)) : reviewCommand(rest);
    case 'roundtrip':
      return roundtripCommand(rest);
    case 'onboard':
      return onboardCommand(rest);
    case 'promote':
      return promoteCommand(rest);
    case 'init':
      return initCommand(rest);
    case 'extract':
      return extractCommand(rest);
    case 'generate':
      return generateCommand(rest);
    case 'figma':
      return figmaCommand(rest);
    case 'diff':
      return diffCommand(rest);
    case 'propose-pr':
      return proposePrCommand(rest);
    case 'mcp': {
      const { runMcp } = await import(new URL('./mcp.js', import.meta.url).href);
      return runMcp(rest);
    }
    case 'migrate':
      return migrateCommand(rest);
    case 'figma-to-react':
      return figmaToReactCommand(rest);
    case 'react-to-figma': {
      const commandUrl = new URL(import.meta.url.endsWith('.ts') ? './commands/react-to-figma.js' : './react-to-figma.js', import.meta.url).href;
      const native = await import(commandUrl);
      try { return await native.reactToFigmaCommand(rest); }
      catch (error) { if (error instanceof native.CliUsageError) throw new CliUsageError((error as Error).message); throw error; }
    }
    default:
      console.error(`Unknown command "${command}"\n\n${USAGE}`);
      return 2;
  }
}

async function exit(code: number): Promise<never> {
  await new Promise<void>(resolve => process.stdout.write('', () => process.stderr.write('', () => resolve())));
  return process.exit(code);
}
try {
  await exit(await main());
} catch (err) {
  if (err instanceof CliUsageError) {
    console.error(`✘ ${err.message}`);
    await exit(2);
  }
  if (err instanceof ContractViolationError) {
    // Same wording as the repo generator shell — named refusals, exit 1.
    console.error(err.header);
    for (const e of err.violations) console.error(`  - ${e}`);
    await exit(1);
  }
  console.error(`✘ ${String(err instanceof Error ? err.message : err)}`);
  // An unexpected throw is a defect in this tool, not a refusal: the stack is
  // the receipt. Opt in with DS_CONTRACTS_STACK=1 so the default output stays
  // one line for adopters.
  if (process.env.DS_CONTRACTS_STACK && err instanceof Error && err.stack) console.error(err.stack);
  await exit(1);
}
