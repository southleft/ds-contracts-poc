# 0067: what a beta user is given

Date: 2026-12-10. The agent's call, under the goal for a private beta (step 4). Not
read by the owner yet.

## What was wrong

The tool runs only from this repository: `pnpm dsc` in a folder under it, and the
plugin from `packages/plugin`. A person outside the project has no way to put it
beside their own components.

## Decision

1. `pnpm pack:beta` makes one folder, `beta/`, which git ignores:
   - `dsc-cli-<version>.tgz`: the CLI as an npm package, made by `npm pack` from
     `packages/cli` (its `bin` and its built `dist`, with core bundled in). A person
     installs it in their project with `npm install -D <the file>` and runs
     `npx dsc`. Its run-time packages (TypeScript 6.0.x, esbuild, ws) come from the
     registry at install.
   - `plugin/`: `manifest.json` and the built `dist`, to import in Figma (Plugins,
     Development, Import plugin from manifest).
   - `README.md`: `docs/beta-guide.md`, the one page that says how.
2. **Nothing is published.** No registry, no Figma community page. The package stays
   `private` in its `package.json`, so `npm publish` refuses it. The owner hands the
   folder over as he sees fit.
3. The package keeps the name `@dsc/cli` and gets the version `0.1.0`. Both are the
   owner's to change before anything is published.
4. No new `dsc` command, and no new package: rule 2 stands.

## Why not the others

- **Publish to npm, even under a tag.** Outward-facing and hard to take back; the
  owner's call, and not needed for three people.
- **Install from the GitHub repository.** It is private, and the plugin and the CLI
  have to be built first.
- **A single file with everything bundled.** TypeScript's compiler and esbuild's
  binary do not bundle well, and esbuild's is another file for each machine.

## What it does not do

- It does not check the person's machine: Node 20.19 or newer, and Chrome, Chromium
  or Edge, are named in the guide.
- The plugin is a development plugin in Figma: it has to be imported once on each
  machine, and run from the Development menu.
