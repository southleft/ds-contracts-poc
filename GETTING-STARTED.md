# One component, through MCP

Ask your assistant to generate React from a Figma component, or link existing React to Figma.
AI coordinates; deterministic tools manage conversion, captures and return files.

Use a test branch and an editable Figma file. Register one component with your assistant; unrelated sets are not automatically linked.

## Set up once

On macOS, use Node **20.19.4**, Docker, Figma Desktop, the component's exact fonts,
its installed dependencies and **50 GB free**. Fresh desktops/own components remain trials.

Download or clone [this repository](https://github.com/southleft/ds-contracts-poc), then run this setup in its folder:

```bash
npm ci
npm run prep:core
npm --prefix packages/cli run build
npm --prefix packages/emitter-web-components run build
npx playwright-core install chromium
mkdir -p private/mcp-tools
npm --prefix private/mcp-tools install --no-save figma-console-mcp@2.5.0 @modelcontextprotocol/sdk@1.32.2
```

On Linux engine hosts, use `npx playwright-core install --with-deps chromium` instead;
it installs the clean-consumer browser and required system libraries. Docker supplies
the separate pinned source-capture browser. Diagnostics do not launch either browser.

Give your assistant the project directory, Figma component URL and exact font/license files.
For existing React, also supply the component/story and token files.
It will collect declarations through MCP; you do not need to write a profile JSON file.
The [profile reference](packages/cli/README.md#prepare-a-profile-for-your-component) explains
the required props, parts, sizing and token bindings. Review any local build commands.

For Codex, register one server in `~/.codex/config.toml`, replacing the absolute paths:

```toml
[mcp_servers.component]
command = "/absolute/path/to/node"
args = ["/absolute/path/to/ds-contracts-poc/packages/cli/dist/cli.js", "mcp", "--root", "/absolute/path/to/design-system", "--session", "/absolute/path/to/design-system/.ds-contracts/component-session", "--figma-server", "/absolute/path/to/ds-contracts-poc/private/mcp-tools/node_modules/figma-console-mcp/dist/local.js"]
startup_timeout_sec = 60
tool_timeout_sec = 300
env_vars = ["FIGMA_TOKEN"]
```

For checked Figma-to-React generation, provide a Figma token with file read access
in the environment that **launches Codex**; `env_vars` forwards it to this server.
An export in another terminal does not update an already-running desktop app.
Restart the connection after configuring it. Never paste the token into chat or
commit it. Without it, generation refuses before capture with
`generation-figma-token-required-for-content-checks`; React-to-Figma setup can proceed.

For a Figma-first loop, keep `--session` inside `--root`, as above, so returned source
files can be registered in the same project. Keep the session directory out of Git.

The server connects its pinned Figma backend when needed. A first generation or
registered `diagnose_component` call starts it and prepares its plugin files. Then import
`~/.figma-console-mcp/plugin/manifest.json` in Figma Desktop. Open **Figma Desktop Bridge**
in the intended file and create the blank page named during registration. Keep the bridge open.
Use one host per session. Ask `registration_requirements` to confirm the configured
project/session before registering anything. See [Codex setup](https://developers.openai.com/codex/mcp/) and
[Desktop Bridge setup](https://github.com/southleft/figma-console-mcp#-desktop-bridge-plugin-recommended-connection).

## Start from Figma

Ask **“Generate a checked React package from this component for my project.”**
The assistant calls `generate_component_from_figma` with the component URL's file/node,
a new operation name, package name, reviewed import conventions and exact font/license
files and hashes inside the configured project. This needs no source registration.
Configure `FIGMA_TOKEN` deliberately in the MCP host environment for content checks;
the tool never searches dotenv files. Docker and the open Bridge are also required.

The result gives the new React source directory, package and check receipt. Only passing
checks copy the source. Mount it in your app and test the interactions you actually need;
visual checks do not establish equivalence to an original React implementation.
Use a new operation name to capture later canvas edits. Reusing the same name checks and
returns saved work; an explicit retry reuses the saved capture after a failed attempt.
Keep failed attempts for diagnosis. Changed declarations or saved outputs refuse.

To send that React back, register its actual generated files, declared variants, parts
and token bindings using the steps below. The first return creates a **new linked Figma
set** on your test page; it does not replace the original import. Subsequent supported
updates preserve the new linked set's identities.

## Start from React, then repeat the loop

Start with **“Register this component for our Figma test page.”** The assistant calls
`registration_requirements`, prepares a declaration from the real inputs, and calls
`review_component_registration`. Review the source, variants, fonts, token ownership,
build commands and target; `register_component` saves that exact reviewed digest.
Reopening the same MCP session resumes the registration. Existing reviewed profiles
can still be supplied with `--profile` instead.

Then ask **“Check the connection and tell me what needs fixing.”** `diagnose_component`
identifies this host/session, its actual Bridge port and connected files, Docker and
the target page/fonts. It reports prerequisites; capture and behavior still need checks.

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
5. **“Sync my declared code token changes to the linked Figma component.”**
   `sync_component_from_code` refreshes the source, checks the existing native state,
   updates the same nodes and verifies the result. Unsupported source changes refuse.
6. **“Show the current status.”** `component_status` reports the saved session.
   To reject an unapplied proposal, ask to discard it. Discard does not undo Figma.

No JSON, terminal commands or Connect clicks between steps. Reverse the alias and
repeat review/apply to restore; test behavior in your app. Edits cover declared colors,
positive-pixel font sizes and constrained gaps. Unobserved fields are never passes.

## If a step stops

Ask for status first. For connection or prerequisites, ask `diagnose_component`;
if a new host is still being discovered by an already-open Bridge, retry after discovery.
A reported port conflict identifies the owned host and other instances; reconnect only
your host with an available `FIGMA_WS_PORT` from **9223–9232**, preserving the session
and other services. The pinned Bridge does not discover ports outside that range.
Omit this setting to use automatic selection. A saved successful response can resume without repeating its
write. An uncertain Figma write is refused, not retried blindly. Keep the session
and request reconciliation; do not delete its journals. Later canvas edits need
discard and a fresh review. Code-led token edits use `sync_component_from_code`;
literal frame radius edits use the reviewed source tools above. Other source/profile
changes still need deliberate re-registration. Cancellation does
not roll back committed edits. A forced stop may leave a sibling `.mcp-lock`
directory; remove that lease only after verifying no host or operation still runs.

Generation cancellation waits for its owned converter and recorded Docker resources to
drain. A forced stop or uncertain resource creation can require reconciliation; it never
stops unrelated services or assumes an interrupted run passed.

For package installation, the workspace and manual recovery, use the
[CLI reference](packages/cli/README.md).
