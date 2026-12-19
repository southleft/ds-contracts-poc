# Releasing

How a version of the tool is numbered, written down and released. Releases are the
project lead's to publish ([GOVERNANCE.md](../GOVERNANCE.md)). Everything up to that
point is prepared by whoever does the work.

## What is released

| Package | What a user gets | Where |
|---|---|---|
| `@dsc/cli` | The `dsc` command, with core bundled into it | A `.tgz` on the GitHub release, to install with npm |
| `@dsc/plugin` | The Figma plugin, with core bundled into it | A `.zip` on the GitHub release, to import in Figma |
| `@dsc/core` | Nothing on its own yet | Bundled into the other two |

The three packages have **one version number** and move together. The CLI and the plugin
of one version are made to work with each other, and with no other.

All three are marked `private` in their `package.json`, so nothing can be published to
npm by mistake. Publishing to npm and to the Figma Community comes later (see the end of
this page).

## The version number

The tool follows [semantic versioning](https://semver.org): `major.minor.patch`.

- **Patch** (`0.1.0` to `0.1.1`): a fix. A component that read wrong reads right. Nothing
  a user wrote has to change.
- **Minor** (`0.1.0` to `0.2.0`): something new that a user can use, such as a new key
  in the setup file or a new reading. After 1.0, nothing that worked stops working.
- **Major** (`1.0.0` to `2.0.0`): something that worked stops working, or has to be
  changed by the user.

While the version is `0.x`, a change that breaks something is a **minor** step, not a
major one. That is how semantic versioning treats a beta.

A new reading changes contracts that already exist: they report a difference after the
update, which `dsc sync --prefer code` settles. Such a change is at least a minor step,
and its change log entry says what a user will see and how to settle it.

### The plugin protocol

The CLI and the plugin say a number to each other when they connect: `PROTOCOL` in
[`packages/core/src/protocol.ts`](../packages/core/src/protocol.ts). The CLI turns away a
plugin with another number. So a new protocol number breaks every plugin people have
installed, until they install the plugin of the same version.

- Change `PROTOCOL` whenever a message between the CLI and the plugin changes shape.
- A pull request that changes it needs a changeset that moves the packages by **minor**
  (while `0.x`) or **major** (from 1.0). CI checks that.
- The change log entry says the plugin has to be installed again, and names the new
  number.

The format version (`"contract": 1` in each contract) is another number, and changes
far more rarely. See [GOVERNANCE.md](../GOVERNANCE.md).

## Step by step

### 1. With each change: a changeset

A pull request that changes what a user gets adds a changeset:

```bash
pnpm changeset
```

It asks which packages changed and how much (patch, minor or major), and for a sentence
or two for the change log. It writes a small file into `.changeset/`. Commit it with the
change. A pull request that changes only tests or documents needs none.

### 2. When it is time: the version

On an up-to-date `main`, a maintainer runs:

```bash
pnpm changeset version
```

That reads every file in `.changeset/`, works out the new version, writes it into the
three `package.json` files, adds an entry to each package's `CHANGELOG.md`, and removes
the changeset files. Read the entries, put them in plain words where they need it, and
open a pull request called "Release 0.2.0" (with the real number). Merge it once CI is
green.

### 3. The draft release

On GitHub: Actions, **Release**, Run workflow, on `main`. It checks that the three
versions agree and that no changeset is left waiting, runs every check and every test,
packs the CLI and the plugin, and makes a **draft** release called `v0.2.0`, with the two
files and the CLI's change log entry as its notes.

A draft is seen only by maintainers. It has no tag yet.

### 4. Publishing

The project lead reads the draft, tries the two files, and presses **Publish release**.
GitHub makes the tag `v0.2.0` on the commit the workflow ran on. That is the release.

## Later: npm and the Figma Community

Neither is set up, and both are the project lead's to decide. What each will take:

- **npm.** Pick a name the project can own. No package is published under `@dsc` today,
  but the scope has to be the project's own before it is used. Rename `@dsc/cli` to it, take out `"private": true`, and publish once by hand with
  `npm publish --access public` from `packages/cli` after `pnpm build`. After that the
  Release workflow can publish too, with npm's trusted publishing from GitHub Actions, so
  no token is stored. Core is bundled into the CLI and is not published.
- **Figma Community.** Publishing gives the plugin an id of Figma's, in place of
  `ds-contracts-dev` in its manifest. Today the manifest allows the CLI's address only
  for a plugin in development (`devAllowedDomains`), and asks for
  `enablePrivatePluginApi`: both have to be settled for a published plugin. The CLI
  takes a connection only from the plugin's window (`ORIGINS` in
  `packages/cli/src/bridge.ts`), so try the published plugin against the CLI before it
  is announced.
