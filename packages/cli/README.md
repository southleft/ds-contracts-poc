# @ds-contracts/cli

MCP can collect and save reviewed component declarations without a hand-written profile file.
Start with `registration_requirements`; use `diagnose_component` for the owned host,
Bridge/file/page/fonts and Docker checks. `sync_component_from_code` sends declared
code token edits to the same already-linked component using refresh and verified readback.

New to this repository? Follow [Start with your design system](../../GETTING-STARTED.md)
for the clone/download, four-package build, matching Figma companion and both entry paths.

To inspect an existing `figma-to-react` output in the component comparison page:

```sh
ds-contracts review --prepared ./output --capture ./capture.json \
  --fonts ./fonts.json --out ./component.review.json
```

Run `ds-contracts review serve`, open the printed local URL and load that file.
The comparison app ships in the CLI; no repository checkout or dev server is needed. The offline
export retains the contract and token/dependency graph, captured images, supplied
font bytes and license notices. Omit `--fonts` only for a capture with no fonts.
It checks request/archive digests and recorded font hashes, refuses mismatched
roots, files over the viewer's 5 MB limit, and existing outputs. No Figma token,
Docker or browser is needed to export. The supplied result status is preserved,
including failures; it is not a new verification. Matching root IDs do not establish
capture freshness. The app rebuilds from the contract using the installed engine and pinned React
19.3.1 runtime; it does not execute the original checked archive.

Optional `--source-session ./source-session` attaches the original `capture/preview.html`
from a ready source roundtrip, with its byte digest and declared variant props.
Source inputs and profile must still match; the capture must belong to the exact
source-session Figma root and variant IDs. A later returned root is refused.
Old sessions without a pinned preview must be recaptured; old reviews remain valid.
This attachment is preserved in saved drafts. The workspace shows captured Figma,
authored React and generated React separately. Authored code runs only after **Run
authored component**; opening or selecting a review resets that consent. Variant
changes and Restart remount with the original captured props. Generated props and
contract drafts do not change the authored source. Running it requires Docker and the
CLI optional browser dependency. The pinned container runs with networking disabled;
the browser displays sanitized markup and forwards supported keyboard and pointer input.
Image setup may download the pinned image before source execution. Arbitrary text editing,
dragging, shadow DOM and canvas interaction are not qualified by this preview.
Hashes establish linkage, not trusted authorship.
The persistent preparation guide explains the real CLI/companion handoffs and
per-change discard, apply and refresh decisions; it does not execute those commands.

The server binds only to `127.0.0.1`; `--port <number>` selects a port. Generation
runs locally using the installed toolchain. Keep 50 GB free in the current working
directory. Temporary packages live there while the server runs and are removed
when you stop it with Ctrl+C. Download any package you want to keep before stopping.
Choose **Download review draft** to download your edits alongside the unchanged
baseline, capture, system conventions, dependencies and font notices. Reopening
that file restores the draft; **Restore captured contract** explicitly selects
the baseline. Temporary React props and state are not saved. These edits do not
update Figma or source code.

Check a saved draft with the matching design dump from the original conversion:

```sh
ds-contracts review verify --review ./component-draft.review.json \
  --dump ./matching.dump.json --out ./draft-check --pinned
```

This builds a new package and runs the existing consumer check against the
supplied capture. It exits zero only for a pass; a missing browser, missing font
or failed comparison is not success. `--pinned` uses the existing Docker renderer.
The existing content checker also needs `FIGMA_TOKEN` in the process environment
for read-only Figma content checks; without it the result stays unverified.
The new directory contains the exact package, input hashes, `result.json` and
checker receipt. It must not already exist. Root and variant identities must match
the capture; this establishes neither capture freshness nor arbitrary behavior
equivalence. Older review exports that did not record system conventions must be
re-exported from their prepared directory before verification.

A CLI for inspecting contracts, generating code, and reviewing supported changes
between React and Figma. This source candidate is unpublished. Browser-backed
commands use the installed capture dependencies; the commands below use a locally
built package, not npm's older `next` release.

## Import conventions

Figma imports preserve verified color and numeric variable alias chains in the
selected native context. Numeric units require a matching variable consumer and
observed editor field: geometry and pixel text sizes use pixels; font weight and
opacity stay unitless. Missing or conflicting evidence, percent line heights, and
unsupported fields refuse. Token tiers and interaction behavior remain supplied inputs.
Malformed retained Button behavior metadata refuses the import before selecting or
packaging another component from the capture.

For headless imports of separate numeric alias graphs that share canvas names,
`captured-scalar-identity-paths` allocates distinct paths from their native IDs.
Exact bound fields and alias targets keep those identities; original names remain
in returned token provenance. This requires consistent observed numeric values and
selected contexts. Ambiguous consumers, conflicting modes or values still refuse.
It does not merge variables by name, value or historical source lineage, create
shared Figma ownership, or grant source writeback.

`captured-color-identity-paths` provides the corresponding COLOR alias allocation.
Nested instance paint hints require a fresh plugin capture carrying their actual
paint-owner path, variable ID, selected alias graph and observed solid paint.
Missing witnesses, conflicting modes, unsupported paint stacks and differing
values refuse; the referenced main's same-name color is never substituted.
Older captures remain usable without this convention under their existing limits.

For a self-contained captured family, add `captured-family-contract-scope` to the
profile's `conventions`. Contract names and dependencies then resolve within that
capture, without bundled examples or earlier workspace imports. Existing token
fallback and icon assets remain available. Native-return profiles can combine it
with `native-operation-public-names` to retain public exports; conflicting names
inside the captured family still refuse. Missing claimed dependencies also refuse.

A profile can opt into `fixed-stroke-layout-wrapper` for fixed, nonshrinking glyph
frames. This keeps the flex item outside its native stroke viewport without changing
the geometry or token references, reusing an existing neutral container on return.
Other parent styles keep their existing refusal;
this convention does not establish interaction behavior or complete native-return support.

For a checked import with inferred typography, add
`native-inferred-text-style-as-variables` to its profile conventions. The prepared
`react-to-figma --prepared <checked-output>` route carries that selection and its
profile hash into the native session. Text keeps its variable aliases; authored
text-style identities retain their existing refusal. A resumed session keeps its
original profile selection. This does not establish behavior or API equivalence.

Add `native-captured-mode-name` to retain the captured mode label on the prepared
native collection. The allocated tokens and their alias dependencies must carry
one consistent selected mode name; missing or conflicting evidence refuses before
allocation. The explicit `--mode` and brand still select values. This preserves
the label only, not original mode IDs, other modes, token tiers or collection layout.

Set `figma.tokenLineage: true` in a source `roundtrip` profile to stamp its declared
token tiers and source file/path/hash onto newly created variables. Native captures
join these records to verified alias identities as `ds-contracts-lineage` DTCG
extensions. Add `native-token-lineage` to the import profile's conventions to carry
them onto fresh prepared-native variables. Malformed or misattached records refuse.
The capture receipt separates joined lineage, observed but unjoined stamps, and
unknown entries. Unbound alternatives and direct literals outside a verified alias
graph receive no inferred lineage. Source locations are historical provenance;
they never authorize file access or writeback, nor recreate original collections.

The `native-checkable-behavior` profile convention retains an authored label-wrapped
checkbox's input, enum/text properties and toggle callback through native capture.
It refuses malformed declarations and missing or interactive dependencies. It does
not infer behavior from an unannotated design. Required text remains required in
React. Consumer checks supply authored string defaults for required text inputs;
prepared native creation still requires a passing consumer check.

The `native-text-input` convention retains one declared, label-wrapped
`input[type=text]`, its placeholder/disabled/required bindings and uncontrolled
native typing. A source profile declares `fieldBox: true` on the input frame and
`fieldPlaceholder: true` on its `input::placeholder` text part, with the same
selector and the input as parent. Pinned Chromium reads the actual placeholder;
filled, clipped, differently styled placeholders, non-left-aligned fields and
undeclared input attributes (including readonly and validation constraints) refuse. Typed-value ink may be one constant
source token: it is retained explicitly, not measured on the empty Figma field.
Controlled values, additional input types and inferred application logic are unsupported.

The `native-disclosure` convention retains one declared native button trigger,
its two-state `aria-expanded` toggle, zero-argument callback and open-state
`children` container. Source capture validates both states, fixed SVG dependencies
and an empty content host. Runtime children retain declared color/size tokens and
the captured text font; those are source-owned context, not text observed in an
empty canvas frame. Different content fonts or nondefault inherited text styles,
occupied hosts and ambiguous declarations refuse. Generated React preserves
controlled state and uncontrolled keyboard toggling; Figma remains a static state
snapshot. The public children probe checks both declared visibility states, clears
caller content, and exercises Enter/Space with uncontrolled and fixed controlled
state. Each activation must emit exactly one zero-argument callback. Missing
visible/hidden coverage, discarded content or broken interaction still fails
`children-slot-discarded`; image/text/font checks remain separate and unchanged.

## Reviewed React ↔ Figma edits: `roundtrip`

This opt-in workflow captures an existing React component with its real stylesheet,
creates native Figma variants and variables, and writes reviewed color, declared
pixel font-size and supported gap token edits back to the original JSON. It preserves aliases and SVG
dependencies; application behavior stays in React. Other layout edits, arbitrary CSS, responsive states and new
application behavior are not supported by this workflow. It is not a benchmark result.

For a label-wrapped native checkbox, `component.behaviorContract` may point to an
authored contract. The declared public inputs, native labels/defaults, fixed
dependencies and hidden-input host must match the profile. Put the authored
defaults first in the variant list. The declaration is pinned with the source;
its existing behavior metadata survives Figma capture with an opted-in import
profile. Source behavior equivalence still requires independent behavior tests.

Set `instances.<part>.replaceable` to `false` for a fixed internal dependency,
such as a state glyph. It remains a native component instance with its token
bindings, but is not exposed as an instance-swap property or imported as a public
React slot. Omitted or `true` retains instance-swap exposure. Native readback refuses
a fixed dependency that a designer subsequently exposes as an instance swap.

A fixed SVG dependency may declare `componentByAxis: {"axis":"State",
"values":{"Closed":"right","Open":"down"}}`. Each value selects a separately
declared SVG dependency; `component` must match the first captured variant. The
map must cover the complete declared axis, and every SVG must actually be observed.
Capture checks the selected drawing, and native readback refuses a changed main
component. Changing the selection map requires a fresh lineage. This carries icon
identity only; it does not infer a trigger, callback or content-slot API.

The captured contract identifies the React source file, its SHA-256 and component
export as the behavior owner. `codeOnly` lists responsibilities kept in that source.
Capture does not establish a behavior-test result or equivalence; run the component's own
interaction and accessibility checks after an edit. A changed source invalidates
an outstanding review and must be captured again.

Capture resolves build paths against the declared source root, independently of
the caller's working directory. Captured input inventories are saved in file-path
order, including imported files outside that root. Older sessions may change
preview fingerprints and input order once on explicit `refresh`; complete the
pending Figma update and regenerate source reviews afterward. Existing pinned
attachments are not rewritten. File hashes and ownership checks are preserved.
New sessions retain identical baseline bytes
when the same source and native state are restored.

Run the CLI and Figma Desktop on the same machine; the runner connects over localhost.
You need Node 20.19.4, Docker running, Figma Desktop, and a local font file for a
font also installed in Figma. Font versions affect text metrics; a family name alone
is not a fidelity guarantee. The sample uses this repository's Checkbox source,
tokens and build script. The npm tarball includes its profile, not those source
files; run these commands from this source checkout's root after `npm ci`:

```sh
npm run prep:core
npm --prefix packages/cli run build
mkdir -p private/roundtrip-install
(cd private/roundtrip-install && npm init -y)
npm pack ./packages/cli --pack-destination private/roundtrip-install
npm install --prefix private/roundtrip-install ./private/roundtrip-install/ds-contracts-cli-0.5.0-rc.3.tgz
npm run plugin:zip
unzip playground/public/ds-contracts-sync-runner-plugin.zip -d private/roundtrip-install
cp packages/cli/examples/roundtrip-checkbox.json private/roundtrip-profile.json
DS_CONTRACTS_CLI=./private/roundtrip-install/node_modules/@ds-contracts/cli/dist/cli.js
node "$DS_CONTRACTS_CLI" roundtrip --help
```

In Figma Desktop, choose **Plugins → Development → Import plugin from manifest**
and select `private/roundtrip-install/ds-contracts-sync-runner/manifest.json`.
Open your writable Figma test file and run **DS Contracts Sync Runner** from the
Development menu. This ZIP is the matching plugin build; the npm package alone
does not install it. If older development copies share this plugin name, remove
those registrations in **Manage plugins in development** and run the newly imported
copy. Keep their source folders. The Advanced tab's Diagnostics build stamp must match
the one printed by `npm run plugin:zip`; an older stamp means an older copy is running.

Edit `private/roundtrip-profile.json`: set `figma.fileKey` to that file's key from
its URL and `capture.font.file` to your local Inter font file. Create the page
named by `figma.page` (the sample uses **Contract roundtrip**) in that Figma file.
Keep the file open. The profile explicitly declares source files, token tiers,
selectors and build commands; it does not infer missing tiers. For another
library, supply a profile for that library's actual sources and stylesheet.
Only use profiles you trust: `capture.build` runs their declared local commands.

### Review a component stylesheet edit

In MCP, ask to review source changes (`review_source_changes`), then approve its
digest with `apply_source_changes`. The assistant handles capture, native patch
and readback. The equivalent CLI `roundtrip review-source --session <dir>` captures a
changed declared stylesheet separately and reports the measured before/after values.
Review those values, then use `roundtrip apply-source --session <dir> --digest <digest>`
and the existing sync handoff. The writer checks the live native baseline and patches
existing nodes; acceptance verifies the result and pins the new source preview.
This opt-in first slice supports only literal radius on observed frame parts, with
prebuilt styles and unchanged source, dependencies, variants, bindings and other
appearance fields. Unsupported changes refuse the whole proposal. `refresh` retains
its existing token-only scope. These commands do not infer application behavior.

### Prepare a profile for your component

Start from the installed `@ds-contracts/cli/examples/roundtrip-checkbox.json`.
Save a copy as `component.profile.json` and replace its declarations using your
component's source, stories, stylesheet and token files. The example is a complete
profile for its two checked Checkbox sizes; its token names and selectors belong
to that component. A profile is authored input, not an inferred design-system map.

| Fields | What to supply |
| --- | --- |
| `version`, `system`, `architecture` | Profile version `1`, your system ID/version/mode, and an optional description of its actual token roles. File names do not determine token tiers. |
| `component`, `source`, `story`, `stylesheet` | A stable component ID/name, its named React `export`, and the real source/story/style paths. `component.behaviorContract` optionally names an authored behavior contract; `codeOnly` describes responsibilities retained in React. |
| `tokens` | Each key is the token's dot-separated JSON path. Supply its file, actual `primitive`, `semantic` or `component` tier, optional CSS variable name (`css`) and Figma `scopes`. The value field defaults to `$value`; set `field` for another format. Include every alias target and alternatives you intend to select. Color and positive-pixel dimension tokens are supported. |
| `dependencies` | Name each required SVG component, its source and the selector for its rendered SVG. Optional `export`/`props` inject an exported SVG into those React props. Inline SVGs need no export. Every declared dependency must be observed during capture. |
| `instances` | Map an appearance part to its dependency's `component` ID and `colorToken`; declare `paint` (`fills` or `strokes`), width and height. Use `replaceable: false` for fixed internal glyphs. |
| `appearance.component`, `axes`, `props` | Give the design-facing component identity; map each variant axis's Figma name to a React prop and its explicit values/default. Map editable text names to React text props/defaults. Use empty arrays when absent. |
| `appearance.variants` | List unique keys, Figma axis assignments and the React `props` to render for each case. Put authored defaults first. These explicit cases define the captured set. |
| `appearance.parts` | Declare `root` and its children: `kind` (`frame`/`text`), parent, order, HTML element and a selector resolving to one element. `sizing` is `[width, height]`, each `fixed`, `fill` or `hug`. `binds` maps content such as `text` to an appearance prop; `bindings` maps supported style fields such as `fill`, `color`, `font-size` or frame `gap` to token IDs. Use `{}` for no content bindings. |
| Conditional parts | `presentWhen` lists axis conditions for an optional part. `bindingVariants` supplies conditional style bindings for a part that stays present. Each condition must match a declared variant; capture checks actual presence and values. |
| Direct text / SVG wrappers | For a parent's single direct text node, use a text part with `textNode: true`, the parent's selector, and `sizing: ["hug", "hug"]`; the parent must use `white-space: nowrap`, or the text part must explicitly declare `textMeasurement: "single-line"`. That opt-in observes one direct text node in a row flex frame without changing CSS, keeps the frame width separate from the intrinsic text width, and records the measured line height. Wrapped, clipped, ambiguous, transformed, or unsupported typography refuses; it does not enable wrapping support. Hug width with fixed text height does not survive native projection and fails acceptance. For a fixed wrapper containing exactly one SVG, `assetContainer: true` permits that wrapper without flex layout; it must match the SVG's bounds and have no padding or stroke. |
| Still sampling of a spinning SVG | Set `sampleSpin: true` on a fixed `assetContainer` part only when its actual CSS animation is a single 800 ms linear infinite rotation from `none` to `rotate(360deg)`, with no delay or other animated properties. Capture validates every animation before sampling the declared spin at its initial phase; unrelated animations are refused. The capture records that motion is not represented, and the pinned React preview keeps the original animation. This option does not attach behavior or prove returned animation equivalence. Centered text retains its measured alignment. |
| `capture.font`, `width`, `props` | Supply the real local font file/family and a weight-to-Figma-style mapping when needed, the capture width, and base React props. Install the matching font in Figma. Font-file readability alone does not establish matching metrics. |
| `capture.build`, `styles`, `inputs`, `generated` | Declare required commands as `{command, args}`. `$OUT` in arguments/styles names the capture directory. `styles` lists generated CSS to inject; `inputs` lists additional build inputs to hash; `generated` lists source-tree files the build may rewrite so failure can restore them. |
| `capture.contextCSS` | Optional CSS for required story context, such as the font setup in Storybook's preview document. Record its source file in `capture.inputs`; this is explicit capture context, not inferred component styling. |
| `figma` | Supply the writable file key, existing page name, unique component prefix and placement coordinates. Set `tokenLineage: true` to preserve declared token roles and source provenance on new variables. |

Resolve profile file paths relative to `--root`; absolute font or dependency paths
are also supported by the standalone CLI. MCP registration requires every declared
file, including fonts and dependencies, to resolve inside `--root`; copy permitted
inputs there before registration rather than linking outside it.
The `--profile` path itself is relative to the calling directory.
`stylesheet` pins provenance; it does not load CSS. CSS must be imported by your
source or listed in `capture.styles`. Add existing extra style files and build
scripts/configuration to `capture.inputs` to include them in inspection. Generated
`$OUT` styles and other build outputs are checked only when `start` runs the build.
Read the component's actual DOM and CSS to choose selectors and token bindings.
For example, the sample's `gap: var(--space-gap-sm)` corresponds to
`root.bindings.gap: "space.gap.sm"`. Its token JSON supplies the alias target and
value; the profile supplies the tier. Do not add a tier the system does not have.

Inspect before running the component:

```sh
node "$DS_CONTRACTS_CLI" roundtrip inspect \
  --profile ./component.profile.json --root /absolute/path/to/library
```

The deterministic JSON report lists declared file hashes, token alias chains and
terminal values, component dependencies, variants, selectors, build commands and
the intended Figma target. Missing declared input files, alias targets and dependency contracts
are refused by name. `declarations-valid` means these declared references passed;
the report's `unchecked` list still applies. This command creates no session and
does not run commands, import your component, start Docker, or contact Figma.
Only declared inputs are hashed here; capture discovers transitive imports later.

After reviewing the report, run `start` with the **same profile and source root**,
then `sync` as below. Capture verifies actual exports, rendered selectors, token
values and styles. Native synchronization verifies the Figma projection. Run your
component's interaction tests after edits; none of these steps infer application
behavior or establish arbitrary-component support.

The sample declares `font.control.size.sm → font.size.200 → 14px` and binds both
text parts to that semantic token. The primitive is in `tokens/primitives.tokens.json`;
the semantic alias is in `tokens/semantic.tokens.json`. Each tier is declared in the
profile; no component-level font token is invented. Font-size literals must be
positive explicit `px` dimensions. Unitless numbers, `rem`, and expressions are refused.
A size edit that also causes unmodeled reflow is refused; review its reported property.
For a first font edit, open the sample's semantic collection in Figma's Variables
table, right-click `font/control/size/sm`'s value and choose **Clear alias**. It retains `14`.
Review must propose exactly `{font.size.200}` → `14px` in the semantic JSON.
Then set that variable back to alias `font/size/200` in the sample's primitive
collection and repeat the review/apply/sync steps. This exercises alias
identity without changing text geometry. Run the component's behavior tests afterward.

The sample's frame also declares `bindings: { "gap": "space.gap.sm" }`; that token
actually supplies its CSS gap. Declare the alias and primitive inputs in the
profile's token table with dimension values in positive `px`; use `GAP` scopes.
Switch the sample's semantic `space/gap/sm` alias from primitive `space/100` (8)
to `space/150` (12), then review, apply and sync using the same commands below.
Restore the alias to `space/100` and repeat those steps to return to the baseline.
Gap edits preserve the alias chain. The return path supports one changed gap per
variant: a fixed/fill container with at most one child filling its main axis, or
a root hug container without such children. It predicts the resulting dimensions
and refuses unrelated geometry, text reflow or ambiguous nested layout changes.

```sh
node "$DS_CONTRACTS_CLI" roundtrip inspect --profile private/roundtrip-profile.json
node "$DS_CONTRACTS_CLI" roundtrip start --profile private/roundtrip-profile.json --out private/roundtrip-session
node "$DS_CONTRACTS_CLI" roundtrip sync --session private/roundtrip-session
# In the plugin: Advanced → React to Figma runner → Connect and run.
# Edit a declared color, font-size or gap variable (or its alias) in Figma, then:
node "$DS_CONTRACTS_CLI" roundtrip sync --session private/roundtrip-session
# Connect and run again; review the exact JSON edits and digest printed by the CLI.
node "$DS_CONTRACTS_CLI" roundtrip apply --session private/roundtrip-session --digest <printed-digest>
node "$DS_CONTRACTS_CLI" roundtrip sync --session private/roundtrip-session
# Connect and run to verify the return projection.
```

For code-led token changes, run `refresh`, then `sync`. Use `status` to inspect the
session and `discard` to cancel an unapplied review. If `start` fails before its
session is committed, correct the issue and repeat it. If the error says
**session committed**, retry `sync`. If port 9232 is occupied, add
`--port 9231` to `sync` and select 9231 in the plugin. If both ports are occupied
(for example, by Figma Console MCP), use `--port 9233` and select 9233 instead.
Keep existing services running. Unsupported canvas edits and
missing dependencies are refused; undo the unsupported edit and retry. A source
revision conflict requires restoring or reconciling the changed input before retrying.
If a connection drops, press Ctrl-C in the CLI, then repeat `sync` and **Connect and run**; an already completed
patch is recognized from its exact native state and is not applied again.
`read`, `review --snapshot` and `accept --snapshot` remain available for manual exchange.
The session retains the contract, source fingerprints, native snapshot and reviewed plan.
`comparison.json` reports measured properties on both sides. Intrinsic auto-size
differences are shown explicitly; synchronization does not claim pixel fidelity.
Fixed dimensions, styles, variable bindings and unsupported edits remain guarded.

A profile can declare state-specific parts with `presentWhen: [{ Value: "checked" }]`
and override a part's base token bindings with
`bindingVariants: [{ axes: { Value: "checked" }, bindings: { fill: "color.control.checked" } }]`.
Conditions match declared variant axes exactly; overlapping binding overrides refuse.
Optional parts cannot also have conditional bindings. A dependency absent in some
states must still be observed in another state, with one consistent SVG payload.
Absent elements become hidden native parts using an observed variant as a template.
Their unobserved geometry is marked **can't compare** in `comparison.json`; the CLI
reports its count separately. Native structure, bindings and template dimensions
still undergo the same projection checks. React continues to own interaction behavior.

## Library registration through MCP

`review_library_registration` accepts a declared cohort with one `shared` system,
token ownership map, font and Figma file/page. Each member supplies its `id`, selected
`tokenIds`, component `profile`, placement (`x`, `y`) and explicit `requires` member
IDs. Its profile omits the shared fields. The review returns the expanded profiles,
input hashes, prerequisite order, token consumers and all physical input-file readers.
Review those declarations and build commands, then `register_library` saves that digest
atomically. `library_status` reports the inventory and inputs changed since registration.
One MCP host shares one lazy Bridge connection between library members and top-level
generation. Member cleanup retains it; host shutdown cancels and drains the active
request before closing it. Calls remain serialized.

Registration is not capture success. `prepare_library` advances one eligible member per
call; the assistant continues while members remain pending. `library_execution_status`
shows saved outcomes and native identities. Retry a failed/interrupted member with its
`retry` ID; successful work is retained and dependents wait. Unknown writes or failed
cleanup require reconciliation, not journal deletion. Changed inputs report stale.
Preparation uses the existing source/native workflow; it does not generate React,
prove current canvas freshness, or synchronize a later shared edit across the library.
Native collections remain scoped per component; shared source ownership does not imply
deduplicated Figma variables. Existing single-component tools are unchanged.

A member may declare `references`, keyed by its frame-part names, using the
`ComponentRef` subset (`id`, `props`, `text`). Each child must also be in `requires`.
Child input readers are inherited transitively. Existing `inspect_component` reports
compact bindings to accepted child variants and a local pinned receipt; it never
accepts arbitrary session paths or native IDs. All captured caller inputs must be
explicit; omitted text does not inherit a preview fixture. `prepare_library` captures
and creates fixed references as direct instances of their accepted child mains. It checks
the original imported React export, caller props and rendering context, then native main,
properties, subtree and variable modes. Children retain their own variables and ownership;
parent rollback removes only newly created parent objects. Reads require the saved child
epoch and unchanged native state. For declared token changes, `review_library_sync` seals
the previous parent acceptance and new input epoch. `sync_library` accepts children first,
then refreshes parents in separate captures without recreating their native instances. Only
inherited paint-color changes are supported; child geometry, typography, selection and
identity changes refuse. Interrupted dispatch resumes its saved result. Parent source
writeback is limited to the owned color path described below. Canvas-led generation can retain captured child imports;
that does not establish equivalence to the original parent's API or caller slots.
Reference-bearing registrations pin the runtime before execution; incompatible older
runtimes refuse instead of ignoring the reference declarations.

Source capture also accepts a declared parent enum forwarded to a child enum, for
example `props: { density: "{density}" }`, and an explicit literal `text` override
for `children` on one bound natural-width text node. A child with one declared named
text prop can instead use `props: { label: "Overview" }`; its declared prop and unique
text part determine the value on both surfaces. Braces in text stay literal. Omitted props remain omitted, and multiple text targets refuse. Every parent variant has its own pinned child
selection; the original imported child and exact caller inputs are checked in each
occurrence. A literal override is independently rendered from the pinned child preview
and must preserve every other observed field. The raw-text path keeps its parent's width.
A separate text element is supported only as the sole direct child of one HUG/HUG root:
both surfaces must independently prove root size equals text size plus unchanged padding.
The source baseline, override and parent occurrence are checked together; native sizing
must remain automatic. Figma may mark width/height as overridden after a text property
change; those root markers require the same exact HUG proof, while active fixed sizing
and unrelated or descendant overrides refuse. Nested content, wrapping, effects,
nonstandard typography, tabs, repeated spaces and leading/trailing spaces refuse in this
path. This permits the derived root width change, without copying browser text widths
into Figma or relaxing unrelated geometry checks. Supplemental observations are sealed
in the parent capture. Native create/read preserves those selections as instances of the
exact accepted child mains. Literal text uses the declared Figma TEXT property and must
fit without changing typography, transforms, bindings or other child content. A sealed
library token review can refresh inherited paint through these exact mapped selections;
it retains instance IDs, child mains and literal text. Changed selections, geometry
and typography remain refused. `library_component` can review and apply one owned color
file from the parent canvas back to its original source. It re-reads before applying,
preserves the accepted capture, and reports `source-written-sync-required`; review and
finish `sync_library` to refresh affected children before the parent. Interrupted source
writes recover only their exact sealed bytes and dead CLI lock; unknown writes refuse.
Parent refresh retains the reviewed canvas precondition and does not repeat a successful
child update. Geometry edits, multiple source files and new caller APIs remain unsupported.
If native admission refuses, the session retains `reference-captured` without a native
handoff. `roundtrip prepare --session <dir>` retries that saved capture without rendering
again. Once preparation commits `awaiting-figma`, an interrupted artifact write recovers
through MCP `prepare_component`; repeating raw CLI `prepare` refuses that later stage.
Pending MCP handoffs retain their operation identity; uncertain writes still require
recovery of their result before another dispatch. Fixed references retain their existing path.

For source inspection of caller-composed content, a reviewed profile may opt into
`capture.storyExport: "Populated"`, naming an existing plain CSF object in `story`.
It renders that object's `render`, then the module's default `render`, then the original
component, merging default args → story args → capture props → variant props. The root
must be the original component and retain every supplied argument exactly. Original
story children and transitive input hashes are retained; each render remounts the root.
Wrappers, function stories, accessors, inherited records, decorators, loaders, play hooks,
context reads and injected dependency props refuse. Project Storybook annotations are
not loaded: this is plain CSF inspection, not a complete Storybook runtime.
`roundtrip start` saves `source-captured` with `nativeReady: false` and a preview path.
MCP `prepare_component` / `prepare_library` retain that capture but refuse native work as
`story-native-ownership-required`; dependent members remain blocked. Reopening or retrying
validates saved bytes and input pins without recapture. No Figma operation, source-bound
return or native-ready claim is produced. Use a new session for a changed profile.

For exact nested caller inspection, add `capture.callerTree: {version: 1, exports:
{"row": {source: "src/Row.tsx", export: "Row"}, "cell": {source: "src/Cell.tsx", export: "Cell"}}}`.
These are declared local source exports, not accepted native dependencies. The root uses
the profile's own component export. Every observed custom component must have one exact
export identity. Each variant saves ordered committed occurrences and nested caller inputs,
preserving omission, explicit undefined/null/false/zero and repeated children. Keys, refs,
callbacks, foreign components, getters, sparse arrays, bare root text and excessive trees refuse.
Capture compares exact DOM/style/geometry witnesses and observed assets before/after the
original screenshot and after replay through those same exports. It does not claim identical
raster bytes, behavioral equivalence or omission/default equivalence. This requires plain
`storyExport`. Without the explicit owned-context declaration below it remains source-only;
existing captures never gain native ownership on reopen.

A registered library member may additionally declare `callerContexts`: one array per parent
variant of `{path, member, variant, layout}`. Paths identify committed React occurrences;
the child variant is an explicit reviewed choice, never an inferred default. `layout`
allows only `display`, `flexDirection`, `alignItems` and `width`. `prepare_library` binds
the accepted recursive child receipts and measures/replays those occurrences automatically.
It compares the child's own baseline and the complete subtree in the measured context,
retaining original omitted props. Reopen revalidates the same source, capture and runtime
pins. Without declared ownership this remains source-only. It does not establish standalone
style or API equivalence.

Source-only contexts may select an accepted authored native-button child in its default
interaction state. The complete child declaration, source preview and dependency receipt
remain pinned; caller props stay unchanged. A transparent hit-area pseudo is checked against
that exact exported root and a separately resolved size recipe, not admitted by its tag or
appearance. Saved hidden templates remain native data; absent source DOM stays absent.
Declared raw SVGs require exact committed ownership. `paint: "monochrome"` observes one
same-token fill or stroke per SVG shape in this source-only path; native creation, updates
and return remain refused. These checks do not prove an exact pointer boundary or API equivalence.

For native reuse in a **new registration**, also set `storyOwnership: "declared-parts"`
and add `part` to each caller-context entry. Each part identifies one leaf frame in the
parent profile; every variant must cover the same parts. Ordinary scalar `references`
may coexist on different parts. The coordinator binds both kinds into one verified epoch
before capture. Complete caller replay must match the selected accepted child baseline;
no omitted prop is filled in and no variant is inferred from appearance. Native creation
and reads retain shared child mains recursively, with each child's own variable bindings.
Reviewed owned-color edits may return to one original source file through the member
apply and child-first library synchronization below. Recursive caller inputs, omitted props,
geometry, text and child identities must remain unchanged. A later parent-only token
update reuses an unchanged accepted child through its pinned dependency receipt; that
inherited snapshot cannot authorize child writes. Source-bound generated return remains
unsupported. Use a new session for changed caller contents or profiles.


Declared `capture.styles` load before bundled component/story CSS by default. If the
application loads its generated theme afterward, declare `capture.stylesOrder: "after-bundle"`
with a nonempty styles list. This explicit capture context is pinned with the profile;
it does not rebuild imported source styles or weaken token/render equality checks.
Stale declared theme output still refuses. A changed order requires a new session.

A new library session may additionally declare `capture.storyOwnership: "declared-parts"`
with that story export and registered component references. Native creation then requires
one committed original React root, every ordinary host and text leaf mapped to its actual
parent/order, and exact accepted-child identity, props and appearance. Undeclared component
boundaries (including action components), portals, raw HTML and pseudo-content refuse.
Single-line text may use observed `normal` line geometry; whitespace collapse, wrapping,
clipping, transforms, padded text leaves and ambiguous line boxes refuse. Text remains a
separate editable leaf inside its declared padded frame. The ownership observations are
bound to the saved profile, capture and registered dependency epoch before native emission.
This option never upgrades an existing source-only capture. Reopen/read/retry preserve the
saved capture. Explicitly bound owned colors may return to one original source
file through the same reviewed member apply and child-first library synchronization above.
The full original story is recaptured into a new immutable directory; original TSX,
caller inputs, geometry, text and borrowed identities must remain unchanged. A failed
native-program output resumes from that verified capture without repeating the source write.
Other style/content changes and source-bound generated return remain unsupported.
Use a new session for changed caller contents or profiles.

A source profile with exactly one variant and no axes creates one native `COMPONENT`,
without a synthetic variant property. Read and supported updates preserve that root's
identity and geometry. Source-bound import/generation of this standalone shape is
currently refused as `figma-session-import-standalone-component-not-supported`.

An interrupted referenced preparation retains its dependency receipt. Retry that member
through `prepare_library`; changed child/source/runtime pins refuse rather than silently
selecting a newer child. Completed native results are recovered through the saved dispatch.
The child is currently limited to a captured frame/text component without its own nested
references or SVG dependencies. Authored behavior contracts on parent/child, native mode
overrides and reserved native object keys refuse in this fixed-reference slice.

Use `library_component` with a registered `member`, existing `tool` name and its
`arguments` to inspect, diagnose, read/review/apply/discard changes, synchronize code,
or generate that member. Exact review digests still govern writes. Each member keeps
its original session and separate generation operations. This does not update other
readers of shared files. Preparation receipts are historical and become stale after
member operations; they are not refreshed by a member sync. Use member status and a
fresh read for current state. Failed cleanup blocks further member calls.

For a member with component references, generation accepts only its ready saved Figma
file/root. It captures the current design and its actual dependency closure into a new
package; it does not assert equivalence to the original source API. Leave
`fromRegisteredSource` and `capturedCallerInputs` unset for this path; both remain
unsupported for reference-bearing members. A changed member session refuses generation.

## Figma-first MCP generation

`generate_component_from_figma` works before source registration. Supply an operation
name, exact Figma file/node, npm package name, reviewed import `profile` and `fonts`
manifest. The assistant supplies structured inputs; the user need not edit transport
JSON. Font and license files must resolve inside `--root`. Configure `FIGMA_TOKEN`
in the host environment and keep Docker and the authorized Desktop Bridge available.
Select a local component set or a standalone main component. A variant inside a set,
an instance, a remote component or an ordinary frame is refused. Standalone components
keep their exact identity and single captured variant; no synthetic axis is added.
The action uses the existing pinned `figma-to-react --require-pass` path and writes only
a new operation directory beside `--session`, never an authored source directory.

For a prepared source component, set `fromRegisteredSource: true` to bind generation
to that registered ready source session and its exact Figma root. Also set
`capturedCallerInputs: true` when checks need original captured caller props such as
a Button label. These flags use the existing authenticated CLI path; they do not
infer behavior or pair a later returned root by name. Source, preview or target
changes refuse saved-operation reuse. Omit both flags for design-led generation.

A successful result names generated React, its package/hash, check receipt and behavior
limits. Reusing an operation verifies saved inputs/outputs without recapture. Later
canvas changes require a new operation. Explicit `retry: true` reuses a saved complete
capture in a new attempt after a refusal/interruption; modified inputs/outputs and a
live previous child refuse. Cancellation drains the owned converter and recorded Docker
resources; unresolved creation or a changed Docker daemon requires reconciliation.
Register the returned source separately before its first native return. That creates a
new linked set; only subsequent supported updates preserve that new set's identities.

## Figma → React: `figma-to-react`

A Figma component set becomes an installable React package, checked against the design.
After the [source setup](../../GETTING-STARTED.md#set-up-once), run:

```sh
node "$DS_CONTRACTS_CLI" figma-to-react --url "<figma component set link>" \
  --fonts ./fonts.json --pinned --require-pass --out ./out
```

Load `FIGMA_TOKEN` in a subshell and export it only to the command; do not print it. Omit `--fonts` only for a component without fonts.
Use the checkout or a complete maintainer-supplied kit; an npm tag is not this build.

| Flag | Meaning |
| --- | --- |
| `--url <link>` | A Figma link to the component set (with its `node-id`). Reads the set and the same-file component sets it uses. Needs `FIGMA_TOKEN`. |
| `--dump <file>` | A saved REST dump instead of a link (for example, the `dump.json` a `--url` run keeps in `--out`). |
| `--out <dir>` | Where the package and reports go. Required. |
| `--name <npm name>` | The package name. Default: `@ds-contracts-generated/<component>`. |
| `--fonts <manifest.json>` | Bundle the design's local font files and supplied notices in the React package. Its root import loads the fonts; the check installs the same archive. Checksums and declared family names are verified before fetching or writing. Required for every face the design's text draws: a missing face is refused by name before packaging (exit 3). See [font manifests](../../docs/PREVIEW.md). |
| `--profile <profile.json>` | A system profile. Its `conventions` switch on the engine rules it names; an unknown one is refused by name before any fetch. The profile's sha256 is recorded in `result.json`. |
| `--into <dir>` | Copy the generated sources (each `<Name>/` folder, `index.ts`, `tokens.css`) into a directory of your library once the run exits 0. A path there that holds other content is refused by name and nothing is written; identical files are left as they are. |
| `--allow-failures` | Exit 0 even when a variant fails; the report still says FAIL. |
| `--require-pass` | Exit nonzero for every non-pass, including incomplete verification, before copying with `--into`. Conflicts with `--allow-failures`. |
| `--from-session <dir>` | Bind the dump and capture to a ready source roundtrip or observed prepared native session. Requires `--dump`, `--capture`, `--profile` and a new output directory. |
| `--captured-caller-inputs` | With `--from-session`, check using the original pinned source's explicit string children, joined by exact native variant ID and axes. Requires the original ready source session; returned roots and unpinned sessions refuse. |

It writes `<out>/<name>.tgz` (install it with `npm install <path>`), `<out>/request.json`, `<out>/result.json` and the check's receipt and images in `<out>/check`. It is the same engine, generator and packager as the reference repo's `npm run figma:to-react`; `npm run cli:figma-to-react:smoke:check` proves the installed package reproduces that command's pinned output.

Captured caller inputs affect only the clean consumer check, never generated defaults or package bytes. This bounded path accepts text children matching the contract's existing text-control default; per-variant labels, multiple text properties and other caller props are unsupported. The receipt records the source/session/capture hashes and exact rows. Without the option, baseline behavior is unchanged.

To import a fresh selected-family export from an existing round trip:

```sh
ds-contracts figma-to-react --dump family.json --capture family.capture.json \
  --profile import-profile.json --from-session source-session \
  --fonts fonts.json --pinned --require-pass --out checked-return
```

The session must identify the same Figma file and root, with complete captured
dependencies and matching capture variants. Source sessions require unchanged
captured inputs; prepared sessions require an authenticated, completed journal.
The command retargets only the file/node IDs of an existing `figmaButton`
declaration. It preserves every other profile field and retains both profile
versions, supplied dump/capture bytes and their hashes in the output directory.
`session-import.json` records the exact session binding; it does not establish
that supplied captures are current in Figma. Use `roundtrip` to reconcile existing
authored code; this command generates a separate package.

This command generates new code. Its report and `result.json` mark behavior as
not established: a visual PASS does not prove interactions, state management or
accessibility. A profile containing `behavior`, `codeOnly`, or a complete
source/component/capture declaration is refused before generation. Use `roundtrip`
with the existing React source when that source owns behavior.

To export through the Figma companion, select one component set or variant in
Layers, then choose **Send → Export selected component JSON**. Save the unchanged
capture for `--dump`, then **Capture reference images** for `--capture`. Both use
the selected component's identity. Supply its system profile and fonts to the CLI;
the plugin's separate **Read the set & diff** path does not apply that profile.

For a new native button, an optional `figmaButton` profile entry explicitly
declares its state input. Use the exact file key and sole requested node ID from
the plugin dump; include its captured dependencies. For example:

```json
{
  "conventions": [],
  "figmaButton": {
    "fileKey": "YOUR_FILE_KEY", "nodeId": "1:2",
    "prop": { "name": "state", "type": { "enum": ["default", "disabled", "loading"] }, "default": "default",
      "bindings": { "code": { "prop": "state" }, "figma": { "kind": "VARIANT", "property": "State",
        "values": { "default": "default", "disabled": "disabled", "loading": "loading" } } } },
    "states": { "default": { "disabled": false, "busy": false },
      "disabled": { "disabled": true, "busy": false }, "loading": { "disabled": true, "busy": true } }
  }
}
```

Run `node "$DS_CONTRACTS_CLI" figma-to-react --dump dump.json --profile profile.json --fonts fonts.json --pinned --require-pass --out out` with `FIGMA_TOKEN` in the process environment.
The complete label map and default must exactly match the capture. List every
code value and its Figma label in `prop.bindings.figma.values`. This emits a native
`type="button"` with `onClick`, disabled suppression and loading `aria-busy`;
the application controls the state prop. It does not infer application behavior.
Conflicting metadata, stale domains, missing dependencies and interactive descendants
are refused. The capture stays unchanged. `behavior.owner` reports `system-profile`
or, on reimport of generated native metadata, `native-metadata`; runtime equivalence
still reads `not-asserted`. Run your own behavior tests before adopting the package.

For a prepared-library native return, use a separate return profile containing
`{"conventions":["native-operation-public-names"]}` to recover the public exports.
Omit the original target-bound `figmaButton` entry: retained native metadata supplies
the button policy. Only an exact matching operation stamp and drawn suffix qualify;
ambiguous names refuse.
This does not accept provisional contract IDs or establish behavior equivalence.
The convention is off by default to preserve existing generated imports.

The check installs the package in a clean Vite app, mounts every Figma variant and prints one line per variant:

- **PASS**: within the 5% image limit on white and on black, and every text and icon Figma draws is rendered.
- **FAIL**, with the reasons. Any FAIL exits 1 unless `--allow-failures`. The package is written either way.
- **UNVERIFIED**: nothing failed, but something could not be measured. Supplied `--capture` PNGs can support image comparison without `FIGMA_TOKEN`; content checks still remain unverified without it. Without supplied captures or a token, Figma images are unavailable too. Never shown as a pass. Keep `--require-pass` when complete verification is required.

A green check is printed only when every variant passed.

**Requirements:**

- **Node 20.19+ in the 20.x series, or 22.12+** (the check builds with Vite 7), on **macOS or Linux**. Windows is refused by name in this release.
- **npm and network access to the registry.** npx installs the CLI with `esbuild`, `typescript`, `@types/react` and `playwright-core`; the check installs `react`, `react-dom` and `vite` into its temporary app.
- **A Chromium for the check:** `npx playwright-core@1.61.1 install chromium` (the version this CLI pins; the command prints the exact line when the browser is missing). On Linux, add `--with-deps` for the system libraries. Without a Chromium the command packages anyway, prints NOT CHECKED and exits 0.
- **`FIGMA_TOKEN`**, a Figma personal access token with file read access, from the environment only. Required for `--url` and content checks. With `--dump`, it also lets the check fetch Figma's images when no matching capture was supplied.

Use `--pinned` to run the existing consumer check in the source reader's pinned
Docker browser, including its fractional font-rendering settings. This avoids
host-dependent hinted text advances. Docker and the Chromium prerequisite above
are both required; references, scoring and limits are unchanged.

**Known limit:** the reference repo's demo contracts and tokens are bundled with the engine and still inform name linking and nearest-token matching, exactly as they do in the in-repo command. A set named like a demo component can link to it. The generated package ships only the tokens its components reach.

## React → Figma: `react-to-figma`

From inside your React library (it needs Storybook 7 or later with a React framework, and Docker):

```sh
npx @ds-contracts/cli react-to-figma --out ./ds-contracts/r2f --file-key <your Figma file key> [--profile <profile.json>]
```

It builds your library's own Storybook with its own `storybook` binary and serves it on `localhost:6116`, reads every story in the pinned reader (a Playwright image run in Docker, so the references reproduce on any machine), and writes each component's contract and, with `--file-key`, the Figma programs that write it into that file. It prints one line per component: written, with its set and variant count, or refused, with every reason. A library without Storybook, with a renderer that is not React, or whose build fails is refused by name before anything is read. `--storybook <url>` reads a Storybook you already serve instead. Add `--write` to put them into Figma: the command serves the programs on `localhost:9232`; open the file in Figma Desktop and, in the ds-contracts plugin, press **React to Figma runner → Connect and run**. Every program refuses a file whose key is not `--file-key`, writes create-only (a set it already wrote is skipped) and archives or renames nothing. The plugin runs only the driver whose sha256 it pins. One line per set: written, with the nodes it created, or the program's error by name (exit 1 if any set failed; `<out>/figma-write.json` keeps the outcomes).
To return a checked `figma-to-react` output to editable Figma, run `ds-contracts react-to-figma --prepared <output-dir> --out <session-dir> --file-key <key> --write`. Keep the CLI open and paste its connection into the companion's **Build → Connect the local source workflow**, then press **Connect / resume**. Port 5181 must be free; no Docker is needed for this prepared path. Omit `--write` to prepare only; optional `--mode light|dark` and `--brand <name>` default to light/default.

The session pins the supplied request, report and archive bytes. Hashes and the supplied passing check report are consistency inputs, not independent equivalence evidence. `<session-dir>/result.json` reports native structure separately from visual, behavior and public API equivalence; public export names are not yet stable across this return.

Resume with `ds-contracts react-to-figma --resume --out <session-dir> --file-key <key> --write`, retaining the same mode/brand. This uses the retained journal even if the original output moved. After fixing a named creation refusal, add `--retry-creation` once; omit it when resuming an interrupted retry. Unknown writes are never repeated. An interrupted initial preparation requires the original, unchanged `--prepared` inputs.

```
ds-contracts figma-to-react (--url <link> | --dump <file>) --out <dir> [--name <npm name>] [--fonts <manifest.json>]
                            [--profile <profile.json>] [--into <dir>] [--allow-failures | --require-pass]
                            [--capture <file>] [--from-session <dir>] [--pinned]
                                                       # Figma component set → checked React package
ds-contracts init                                      # write ds-contracts.config.json
ds-contracts onboard <package>                         # detect → draft → stop for review
ds-contracts onboard --continue                        # capture → promote → emit → bundle
ds-contracts extract [config] [--reconcile]            # code → proposed contracts (react-tsx | cem)
ds-contracts extract --computed --config <capture.json> --harness <dir> [--out <dir>]
                                                       # real-browser computed-style capture
ds-contracts promote --config <library.json>           # reviewed capture → promoted contracts
ds-contracts generate <contracts..> --out <dir>        # contract → code (+ tokens.css beside it)
    [--target react|html|react-inline|figma-script|<registered>]
    [--tokens f,f | <dir> | slot=file,…] [--icons dir] [--stories] [--emitter <module>]
                                                       # a contract that fails to validate is refused
                                                       # BY NAME; the rest are written; exit 1 with the list
ds-contracts figma <contracts..> --out <dir>           # contract → Figma sync scripts
ds-contracts figma bundle <contracts..> --out <file>   # contracts + tokens → ONE self-contained
    --tokens <base.dtcg.json[,minted.dtcg.json]>       # CONTRACTS-BUNDLE JSON (paste it into the
    [--modes <light.json[,dark.json]>] [--name <col>]  # plugin's Build tab; deterministic bytes)
                                                       # --tokens takes generate's layered grammar too
                                                       # (a directory, primitives=…,semantic=…,brand.<name>=…)
ds-contracts migrate <paths..> [--check]               # schema 16 → 17 codemod (bindings.figma.*);
                                                       # --check names any v16 spelling and writes nothing
ds-contracts figma push <file> --code <CODE>           # send a CONTRACTS-BUNDLE to the plugin bridge
ds-contracts figma receive --out <dir> [--apply]        # receive a proposal; no writes without --apply
ds-contracts diff [config]                             # parity referee — exit 0 clean · 1 drift · 2 error
ds-contracts propose-pr <file> --repo owner/name [--dry-run]
                                                       # open a contract change as a reviewable PR
```

- **Emitter plugins**: `--emitter <module>` dynamic-imports a module exporting an `Emitter` (`default`, `emitter`, or an `emitters` array) and registers it via `registerEmitter()` before generation; `--target <its-name>` then emits through it.
- **propose-pr token discipline**: the fine-grained GitHub token comes from `--token`, `DS_CONTRACTS_GITHUB_TOKEN`, or `GITHUB_TOKEN`; it is used in memory for the run and never persisted or logged. `--dry-run` prints the exact REST plan with no token and no network.
- **`extract --computed`** degrades with a named message (exit 3) when `playwright-core` or its Chromium is absent; every other verb works without a browser.
- **Prop/DOM collisions**: a prop or slot named like a DOM attribute (`content`, `title`, `color`, …) is `Omit<>`-ed from the React base attrs type and named in the emitted header; a prop that is an `HTMLElement` member gets no web-components accessor (the attribute is still observed and rendered). The rule lives in `@ds-contracts/core`.
- **Schema 17**: every Figma-only field lives under `bindings.figma` (`representation`, `statePreviews`, `anchors`; `slot.bindings.figma.property`). A v16 document is refused by name with the new spelling and `ds-contracts migrate` in the message.

## Release status

These versions are the **universal-contract** envelope. Recipe-IR is not
exported here and never shipped as an npm RC; publish of a recipe surface is
deferred. The npm `next` tag carries `@ds-contracts/cli@0.5.0-rc.1` (pre-pivot).
This source tree is ahead at `0.5.0-rc.3` (the first with `figma-to-react`) and
remains unpublished. npm `latest` remains on the stable line; installing
without an exact version does not install this source.

Evaluate the published candidate without moving the stable tag:

```sh
npm exec --package=@ds-contracts/cli@0.5.0-rc.1 -- ds-contracts --help
```

From a checkout, build and run the staged source directly:

```sh
npm --prefix packages/cli run build
node packages/cli/dist/cli.js --help
```

For an end-to-end trial before publication, use the complete maintainer-supplied
kit or the [source start guide](../../GETTING-STARTED.md). A CLI tarball alone is
not a matching four-package distribution or a Figma companion installation.

See the repository [release process](../../docs/27-release-process.md) for pack
verification, publication approvals, provenance expectations, and rollback.

### Synchronize a shared source change

After one reviewed member token apply (or a declared local token edit), call
`review_library_sync` with a new stable `operation` name. It reports changed
physical files and every registered reader that needs refreshing. A shared file
can affect more members than one token's declared consumers. Review that scope,
then call `sync_library` with the returned `operation` and `digest` until its
status is `synchronized`. Each call advances at most one member. On a known
failure, repeat with `retry` set to that member ID; completed members retain their
accepted native identity and are not recreated. `library_sync_status` reads the
saved progress. Unknown native writes and cleanup failures refuse retry.
For dependent paint refresh, a confirmed pre-write canvas revision conflict is
saved as a failed member. Restore the reviewed canvas values and explicitly retry
that member; timeouts and ambiguous or partial writes remain uncertain.

This uses the existing token-refresh path. Known non-token source changes refuse
before epoch acceptance; finish their existing source-review workflow first.
Unsupported token values still refuse in the engine; an incompatible accepted
epoch requires a new session rather than silently replacing partial work.
The epoch pins all declared current inputs, imported capture inputs, runtime,
and outside prerequisite receipts. Restore those inputs before retrying a stale
epoch; do not silently replace partial work. An incomplete epoch blocks other
member operations except inspection/status, including `read_component_changes`
because that read replaces session review receipts. A later edit or restoration
uses a new reviewed operation after completion. Historical completion does not
check later canvas edits. Source apply happens once; synchronization does not
repeat it or merge separate native variable collections.
