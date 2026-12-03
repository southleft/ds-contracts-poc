# One component, through MCP

Ask your assistant to send a React component to Figma and bring a reviewed edit back.
AI coordinates; deterministic tools manage conversion, captures and return files.

Use a reviewed source profile, a test branch and an editable Figma file; unrelated sets are not automatically linked.

## Set up once

On macOS, use Node **20.19.4**, Docker, Figma Desktop, the component's exact fonts,
its installed dependencies and **50 GB free**. Fresh desktops/own components remain trials.

Download or clone [this repository](https://github.com/southleft/ds-contracts-poc), then run this setup in its folder:

```bash
npm ci
npm run prep:core
npm --prefix packages/cli run build
npm --prefix packages/emitter-web-components run build
mkdir -p private/mcp-tools
npm --prefix private/mcp-tools install --no-save figma-console-mcp@2.5.0 @modelcontextprotocol/sdk@1.32.2
```

Give your assistant the source directory, component/story, tokens, fonts and Figma URL.
Have it prepare and review a profile with actual props, parts, sizing and token bindings
using the [profile guide](packages/cli/README.md#prepare-a-profile-for-your-component).
Review its local build commands. The Checkbox example must be adapted to your component.

For Codex, register one server in `~/.codex/config.toml`, replacing the absolute paths:

```toml
[mcp_servers.component]
command = "/absolute/path/to/node"
args = ["/absolute/path/to/ds-contracts-poc/packages/cli/dist/cli.js", "mcp", "--profile", "/absolute/path/to/source-profile.json", "--root", "/absolute/path/to/design-system", "--session", "/absolute/path/to/private/component-session", "--figma-server", "/absolute/path/to/ds-contracts-poc/private/mcp-tools/node_modules/figma-console-mcp/dist/local.js"]
startup_timeout_sec = 60
tool_timeout_sec = 300
```

The server starts its pinned Figma backend. After it starts, import
`~/.figma-console-mcp/plugin/manifest.json` in Figma Desktop. Open **Figma Desktop Bridge**
in the registered file and create the profile's blank page. Keep the bridge open.
Use one host per session. See [Codex setup](https://developers.openai.com/codex/mcp/) and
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
4. **“I edited the component stylesheet. Show the Figma update.”**
   `review_source_changes` renders a separate candidate and shows measured radius
   changes. After review, `apply_source_changes` takes the digest and updates the
   same native nodes. This first slice needs prebuilt styles; other source changes
   are refused without overwriting the accepted capture.
5. **“Show the current status.”** `component_status` reports the saved session.
   To reject an unapplied proposal, ask to discard it. Discard does not undo Figma.

No JSON, terminal commands or Connect clicks between steps. Reverse the alias and
repeat review/apply to restore; test behavior in your app. Edits cover declared colors,
positive-pixel font sizes and constrained gaps. Unobserved fields are never passes.

## If a step stops

Ask for status first. A saved successful response can resume without repeating its
write. An uncertain Figma write is refused, not retried blindly. Keep the session
and request reconciliation; do not delete its journals. Later canvas edits need
discard and a fresh review. Code-led token edits use the CLI refresh/sync path;
literal frame radius edits use the reviewed source tools above. Other source/profile
changes still need deliberate re-registration. Cancellation does
not roll back committed edits. A forced stop may leave a sibling `.mcp-lock`
directory; remove that lease only after verifying no host or operation still runs.

For **Figma-only imports**, generated packages, the workspace and manual recovery,
use the [CLI reference](packages/cli/README.md); MCP returns edits to registered source.
