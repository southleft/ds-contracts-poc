# One component, through MCP

Start with an existing React component and a Figma test page. Ask your assistant to
send the component to Figma, show a design change, then apply the reviewed change
back to its source. The tools manage captures, programs and return files internally.
AI coordinates the work; the existing deterministic engine performs every conversion.

This is a one-component workflow with a reviewed source profile, not automatic
pairing of arbitrary libraries. Keep your source on a test branch and use a Figma
file you may edit. An existing unrelated Figma set is not automatically linked.

## Set up once

You need Node **20.19.4**, Docker running, Figma Desktop, the component's exact fonts,
its installed project dependencies, and at least **50 GB free**. The live rehearsal
uses macOS. A fresh desktop and an outside user's own component remain trials.

Download or clone [this repository](https://github.com/southleft/ds-contracts-poc), then run this setup in its folder:

```bash
npm ci
npm run prep:core
npm --prefix packages/cli run build
npm --prefix packages/emitter-web-components run build
mkdir -p private/mcp-tools
npm --prefix private/mcp-tools install --no-save figma-console-mcp@2.5.0 @modelcontextprotocol/sdk@1.32.2
```

Have your assistant prepare and review a profile using the
[component profile guide](packages/cli/README.md#prepare-a-profile-for-your-component).
Give it the source directory, component/story, real tokens, font files and the URL
of an editable Figma test file. It must declare actual variant props, parts, sizing
and writable token bindings. Build commands execute locally: review those too.
The supplied Checkbox profile is an example, not a profile for every component.

Register one MCP server in your host. For Codex, add this entry to its MCP settings
(`~/.codex/config.toml`), replacing the four paths. Use absolute paths throughout:

```toml
[mcp_servers.component]
command = "/absolute/path/to/node"
args = ["/absolute/path/to/ds-contracts-poc/packages/cli/dist/cli.js", "mcp", "--profile", "/absolute/path/to/source-profile.json", "--root", "/absolute/path/to/design-system", "--session", "/absolute/path/to/private/component-session", "--figma-server", "/absolute/path/to/ds-contracts-poc/private/mcp-tools/node_modules/figma-console-mcp/dist/local.js"]
startup_timeout_sec = 60
tool_timeout_sec = 300
```

The server starts its own pinned Figma Console MCP backend. In Figma Desktop,
import `~/.figma-console-mcp/plugin/manifest.json` as a development plugin after the
MCP server starts. Open **Figma Desktop Bridge** in the registered file and create
the blank page named in your profile. Keep the bridge open during the workflow.
Do not register the same session in two running hosts. See
[Codex MCP settings](https://developers.openai.com/codex/mcp/) and the
[Desktop Bridge setup](https://github.com/southleft/figma-console-mcp#-desktop-bridge-plugin-recommended-connection).

## Use it in conversation

1. **“Inspect this component, then send it to our Figma test page.”**
   The assistant calls `inspect_component` and `prepare_component`. Inspect checks
   declarations; prepare captures real React and creates editable native variants.
2. Change one declared token alias on that Figma board. Then ask:
   **“Show me what changed and which source file it would update.”**
   `read_component_changes` returns the exact file, token, before/after and digest.
3. **“Apply that reviewed change and verify the return to Figma.”**
   `apply_component_changes` takes that digest, rechecks Figma, updates supported
   source tokens, recaptures React and patches the same native component in place.
4. **“Show the current status.”** `component_status` reports the saved session.
   To reject an unapplied proposal, ask to discard it. Discard does not undo Figma.

No JSON copying, repeated terminal commands or manual Connect clicks are needed
between these steps. To restore, reverse the alias in Figma and repeat review/apply.
Source behavior stays in React; inspect it in your own app and run its own tests.
Supported edits are declared colors, positive-pixel font sizes and constrained gaps.
A synchronized result is not a blanket fidelity pass: unobserved fields stay explicit.

## If a step stops

Ask for status first. A saved successful response can resume without repeating its
write. An uncertain Figma write is refused, not retried blindly. Keep the session
and request reconciliation; do not delete its journals. Later canvas edits need
discard and a fresh review. Code-led token edits use the CLI refresh/sync path;
other source/profile changes need deliberate re-registration. Cancellation does
not roll back committed edits. A forced stop may leave a sibling `.mcp-lock`
directory; remove that lease only after verifying no host or operation still runs.

For **Figma-only imports**, generated packages, the comparison workspace and manual
CLI recovery, use the [CLI reference](packages/cli/README.md). Those are separate
paths; this MCP slice returns supported edits to the registered original source.
Share the tool revision, named refusal, source diff and before/after images with
feedback. Remove credentials and private source/design data before sharing.
