# Try this with an existing design system

Start with **one component on a test page**. This guide uses the current source
checkout. A maintainer-supplied feedback ZIP has its own pinned README and packages;
follow that README instead of mixing the two distributions.

| What you have | Start here | What you get |
| --- | --- | --- |
| React source and its real styles/tokens | [Code first](#2a-start-with-react-source) | Editable Figma variants and reviewed, limited token writeback |
| A Figma component set | [Design first](#2b-start-with-a-figma-component-set) | A separate generated React package and comparison workspace |
| Existing React and Figma libraries | Code first | A new linked projection; existing unrelated sets are not automatically paired |

The CLI manages captures, identity and reviewed changes; the companion reads and
writes Figma; the local workspace displays supplied evidence and contract drafts.
There is no background two-way sync or automatic source-profile authoring.

## 1. Install the tools once

Use macOS for the same-machine Figma Desktop workflow below. You need Git, Node
**20.19.4**, npm, Docker running, Figma Desktop, registry access and at least **50 GB
free** on the working disk. Install the exact fonts used by your component in Figma
and retain their local files. Linux supports CLI checking; Windows is not supported
by this CLI path. Your existing React project must also have its own dependencies
installed using that project's package manager.

If you use nvm, select Node with `nvm install 20.19.4` and `nvm use 20.19.4`.
The shell blocks below use **bash**; run `bash` after selecting Node if needed.

```bash
git clone https://github.com/southleft/ds-contracts-poc.git
cd ds-contracts-poc
```

Alternatively, use **Code → Download ZIP** on the
[repository](https://github.com/southleft/ds-contracts-poc), unzip it, and change
into that folder. Keep this checkout separate from your design-system repository.

```bash
node --version                      # must print v20.19.4
npm ci
npm --prefix packages/schema run build
npm --prefix packages/core run build
npm --prefix packages/cli run build
npm --prefix packages/emitter-web-components run build
npx playwright-core install chromium
npm run plugin:zip
export DS_CONTRACTS_HOME="$PWD"
export DS_CONTRACTS_CLI="$PWD/packages/cli/dist/cli.js"
node "$DS_CONTRACTS_CLI" roundtrip --help
```

These absolute paths let you run the CLI from your own project without installing
an older npm release. Keep this terminal open. In a new terminal, set both variables
again to this checkout's absolute paths.

In Figma Desktop, choose **Plugins → Development → Import plugin from manifest…**
and select **`figma-sync/plugin-dist/manifest.json`** in this checkout. Do not select
the manifest in `figma-sync/plugin/`: that is the unbuilt stub. Run **DS Contracts
Sync Runner** and compare its Advanced diagnostics engine stamp with the build
output. Rebuild the four packages and companion together after updating the checkout.

Prepare a working folder for profiles, captures and results; keep these private
and out of commits. Use new output directories for each import or verification.

```bash
export DS_TRIAL="$DS_CONTRACTS_HOME/private/my-system-trial"
mkdir -p "$DS_TRIAL"
cd "$DS_TRIAL"
```

## 2A. Start with React source

Use a test branch of your existing library. First confirm that the chosen component
renders correctly in its own app or Storybook. Prefer a small component whose
visual states, tokens and SVG dependencies you can enumerate.

```bash
export DS_SOURCE="/absolute/path/to/your-design-system"
cp "$DS_CONTRACTS_HOME/packages/cli/examples/roundtrip-checkbox.json" source-profile.json
```

**Edit `source-profile.json` before running it.** The copied file describes this
repository's Checkbox, not yours. Follow the
[profile field guide](packages/cli/README.md#prepare-a-profile-for-your-component):

- Replace source/story/stylesheet paths and the named React export. Paths resolve
  against `DS_SOURCE`. Declare real build commands and CSS inputs; naming a
  stylesheet does not load it. Build commands execute locally, so review them.
- List each variant's actual React props, DOM parts/selectors and fixed/fill/hug
  sizing. Put defaults first. Declare SVG dependencies and conditional parts.
- Map supported visual bindings to the real token JSON paths, files, tiers and
  alias targets. Include alternative values you want to select. Do not invent
  token tiers or assume all CSS is writable.
- Set the local font file/family/style mapping. In `figma`, set your test file's
  key (after `/design/` in its URL), an existing blank page name, a unique prefix
  and placement. Set `tokenLineage: true` to retain declared token provenance.

Create that page in a file you may edit and keep it open. Then inspect declarations:

```bash
node "$DS_CONTRACTS_CLI" roundtrip inspect --profile source-profile.json --root "$DS_SOURCE"
```

`declarations-valid` means the declared references passed. It does not test rendering.
Read the report's `unchecked` list. Correct named missing files/aliases before capture:

```bash
node "$DS_CONTRACTS_CLI" roundtrip start --profile source-profile.json --root "$DS_SOURCE" --out source-session
node "$DS_CONTRACTS_CLI" roundtrip sync --session source-session --port 9233
```

While sync waits, use **Advanced → React to Figma runner**, select **9233**, and
click **Connect and run** in the companion. Inspect the new editable variants and
variables. Read `source-session/comparison.json`: differences and unobserved fields
are explicit, including intrinsic sizing differences. `synchronized` is not a
blanket pixel-fidelity claim. Check readiness:

```bash
node "$DS_CONTRACTS_CLI" roundtrip status --session source-session
```

### Make one change and bring it back

On the generated test board, change one declared color token alias to another
valid declared primitive. Start another sync and click **Connect and run** again:

```bash
node "$DS_CONTRACTS_CLI" roundtrip sync --session source-session --port 9233
```

Read the printed plan and `source-session/plan.json`: file, token path, old value,
new value and digest. Only if those are the intended edits, apply that exact digest:

```bash
node "$DS_CONTRACTS_CLI" roundtrip apply --session source-session --digest PASTE_REVIEWED_DIGEST
node "$DS_CONTRACTS_CLI" roundtrip sync --session source-session --port 9233
```

Click **Connect and run** to finish readback. Check your source diff and rerun the
component's own interaction/accessibility tests. Supported writeback covers declared
colors, positive-pixel font sizes and constrained gap tokens/aliases; arbitrary
layout and application logic remain outside it. To restore, reverse that alias
in Figma and repeat review → apply → sync, then check the source returns to baseline.

| Your decision | Command and consequence |
| --- | --- |
| Reject an unapplied design change | `node "$DS_CONTRACTS_CLI" roundtrip discard --session source-session`; undo the canvas edit separately, then sync. Discard does not undo Figma. |
| Send an intentional code token edit | From a ready session, run `node "$DS_CONTRACTS_CLI" roundtrip refresh --session source-session`, then sync and connect. |
| Inspect current state | `node "$DS_CONTRACTS_CLI" roundtrip status --session source-session` |

Each sync serves one operation. Restart sync before the next Connect. If 9233 is
occupied, use free port 9231 or 9232 on both sides; do not stop unrelated services.
If a connection drops, stop that waiting CLI with Ctrl+C and retry the same sync.
If source or canvas changed after review, reconcile the named conflict; do not reuse
an obsolete digest or delete the session to bypass it. See the
[recovery reference](packages/cli/README.md#reviewed-react--figma-edits-roundtrip).

To see authored React, generated React and captured Figma together, continue below
using the **exact newly linked component set**, adding the two session flags noted.

## 2B. Start with a Figma component set

Use a test copy of one component set and its required local dependencies in a file
you can inspect. Retain variable bindings, modes, variant properties, text and icon
instances. Do not detach instances or flatten layers to conceal a refusal.
Keep production originals intact. A Figma-only import requires no React source session.

1. Select the component set (or one of its variants) in Layers.
2. In the companion, choose **Send → Export selected component JSON**. Download
   the complete family as `component.family.json` into `DS_TRIAL`; retain the
   captured dependency sets. Resolve missing/remote dependencies before proceeding.
3. Without editing or changing selection, choose **Capture reference images**.
   Save `component.capture.json` in the same folder. Re-export both after edits.
4. Create `import-profile.json` with
   `{"conventions":["captured-family-contract-scope"]}` to resolve component names
   within this family. This is separate from a React source profile. Read the
   [import conventions](packages/cli/README.md#import-conventions) for options your
   system needs. For a source projection stamped with `tokenLineage`, also include
   `"native-token-lineage"`. A button's explicit state policy is documented in the
   [import profile reference](packages/cli/README.md#figma--react-figma-to-react).
   Do not paste a source profile or guess behavior from appearance.
5. Create `fonts.json` using the [font manifest example](docs/PREVIEW.md#check-with-your-fonts).
   Include every drawn face's local file, actual family, weight/style and SHA-256
   (`shasum -a 256 /path/to/font.woff2`), plus distribution notices. Paths in the
   manifest resolve from its folder. A fontless component may omit `--fonts`.

Create a Figma personal access token with file-content read permission in your
Figma account settings. The following bash subshell prompts without echoing it
and limits it to this command. It is used for read-only content checks:

```bash
(
  read -r -s -p 'Figma read token: ' FIGMA_TOKEN; printf '\n'
  export FIGMA_TOKEN
  node "$DS_CONTRACTS_CLI" figma-to-react --dump component.family.json \
    --capture component.capture.json --profile import-profile.json \
    --fonts fonts.json --pinned --require-pass --name @trial/my-component --out prepared
)
```

**Continuing from code first?** Add `--from-session source-session` to that import.
The ready session, file/root and captured variants must match. This creates a
separate generated package; it does not replace your original React implementation.

Read `prepared/result.json` and its `check/` evidence. Keep `--require-pass`:
FAIL, missing fonts and UNVERIFIED are not acceptance. Supplied PNGs allow image
comparison without a token, but content checks remain unverified. Correct the named
issue and retry with a new `--out` directory. A visual pass does not prove behavior.

## 3. Open the workspace and try the package

```bash
node "$DS_CONTRACTS_CLI" review --prepared prepared --capture component.capture.json \
  --fonts fonts.json --out component.review.json
node "$DS_CONTRACTS_CLI" review serve
```

For a fontless component, omit `--fonts fonts.json` from the review export too.
Open the printed local URL and load `component.review.json`. Build the generated
preview, choose variants and exercise its props. The Figma image is a saved capture;
the check badge reports the supplied prior result. Rebuilding is not verification.

For a code-first session, add **`--source-session source-session` to the review
export**, before starting the server. It attaches pinned authored source only for
that original Figma root and variant IDs. A later generated/native return is not
the same source attachment. Authored preview starts stopped; **Run authored
component** uses Docker and captured original props. Generated props/drafts are separate.

Choose **Download review draft**, reopen it, or **Restore captured contract** in
the workspace. These actions do not write code or Figma. To verify an actual
downloaded draft, use the same token-prompt subshell around:

```bash
node "$DS_CONTRACTS_CLI" review verify --review /path/to/downloaded.review.json \
  --dump component.family.json --out draft-check --pinned
```

For adoption, use a test branch of your React app with CSS Modules support, then
`npm install /absolute/path/to/prepared/<actual-generated-filename>.tgz`.
Read that package's README and type declarations for its actual export and props;
import its public entry so fonts/tokens load. Run your app's own tests. Generated
code is a candidate to review, not an automatic merge into an existing component.

## 4. Tell us what happened

Keep the tool revision (clone: `git -C "$DS_CONTRACTS_HOME" rev-parse HEAD`; ZIP:
record its download date/source), Node version, profile, named refusal or check result,
and before/after screenshots. Share one sentence each: where you got stuck, what
you expected, and whether the reviewed change was useful. Remove tokens and private
source/design data before sharing. Existing-machine rehearsals have passed; your
own component and a fresh desktop are still trials, not promised coverage.
