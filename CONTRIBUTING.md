# Contributing

Issues, ideas and pull requests are open to anybody. What you contribute is under the
project's license, [MIT](LICENSE).

DS Contracts is kept small on purpose. Read this page before you open a pull request.
The design is in [docs/design.md](docs/design.md) and the contract format in
[docs/spec.md](docs/spec.md). Who decides what is in [GOVERNANCE.md](GOVERNANCE.md), and
everybody who takes part keeps the [code of conduct](CODE_OF_CONDUCT.md). A security
problem goes to [SECURITY.md](SECURITY.md), not to an issue.

## Run it

You need Node 20.19 or newer, pnpm, and Chrome, Chromium or Edge. The tests render
components in a browser, so without one the CLI tests fail.

```bash
pnpm install
pnpm build       # bundles the CLI and the plugin into their dist folders
pnpm test        # unit and fixture tests; no Figma needed
pnpm typecheck
pnpm size        # the line cap
```

TypeScript is pinned to 6.0.x. The React reader uses the compiler API.

To try the CLI by hand, run it from a folder that has a `dsc.config.json`:

```bash
cd fixtures/ui && pnpm dsc status
```

The tests never reach Figma. A change to the plugin, or to anything that writes to
Figma, also needs a run against a real file: `pnpm loop`, with the Figma desktop app
open on a file of your own that `fixtures/ui/dsc.config.json` names, the plugin
running in it, and the Figma window in front. Do not commit that change to the setup
file.

## The rules that bind a change

1. **One of each.** One contract format, one reader and one writer per side, one
   plugin, one transport, one CLI. A change that replaces one deletes the old one in
   the same change.
2. **Five commands, three packages.** `generate`, `status`, `sync`, `check`, `init`;
   `core`, `cli`, `plugin`. A new command or package is a change to the project's
   scope. Open an issue first.
3. **The line cap.** `pnpm size` must pass. It counts the source lines in
   `packages/*/src`, `packages/cli/bin` and `scripts/`. A change that goes over the cap
   needs the maintainers' yes before it is written. Look for lines to take out first.
4. **Nothing measured is committed.** The repository holds source, tests, fixtures and
   documents. No reports, captures, screenshots or scoreboards.
5. **A gap gets a name before it gets code.** Something the tool does not handle is
   first reported by the tool as `not carried` or `can't compare`, or listed in
   `docs/design.md` under "Known limits the tool does not report". Code comes after.
6. **A decision record before code.** A change to what a user sees, or to the
   contract format, starts with a numbered record in `docs/decisions/`: what was seen,
   what is decided, what it does not do. The record is written before the code.
7. **No side surfaces but two.** A documentation site and a playground
   ([0160](docs/decisions/0160-a-docs-site-and-a-playground.md)). No dashboard, hosted
   service, second emitter or benchmark. Pictures are compared in one place
   ([0162](docs/decisions/0162-pictures-beside-the-facts.md)).
8. **Deterministic, declared, never guessed.** No model in reading, comparing or
   writing. The same input gives the same bytes. Engine code never names a design
   system or a component: what the tool knows about a system is in its
   `dsc.config.json` or its contracts.
9. **Plain words.** American English, short sentences. A report says what is broken
   first. A result on the fixtures is never called proof.

## A change to how something is read

- A change to how CSS is read starts with a row in `packages/cli/test/cases.test.ts`:
  one small component a row.
- `fixtures/ui` and `fixtures/ui-tailwind` are the same four components. A test holds
  that they give the same facts, so a change to the look of one is made in both.
- A new reading changes contracts that already exist. Say in the pull request what an
  existing contract will report after your change, and how a user settles it.
- A change to the format changes [docs/spec.md](docs/spec.md) in the same pull request.
  How to propose one is in [docs/proposing-changes.md](docs/proposing-changes.md).

## A change a user will notice

Add a changeset to the pull request:

```bash
pnpm changeset
```

Pick how much the change moves the packages: patch for a fix, minor for something new or,
while the version is `0.x`, for something that breaks. A change to `PROTOCOL` in
`packages/core/src/protocol.ts` is always minor or more, and CI holds that. Then write a
sentence or two for the change log, in plain words. How releases are made is in
[docs/releasing.md](docs/releasing.md).

## Report a set that does not look like its component

"0 differ" says the two sides agree on what the tool reads. It does not say the drawn
set looks like the component. A set that looks wrong is the most useful report there
is. Open an issue with:

1. The whole report of the run that drew the set, or of `dsc status` for that
   component. The first lines, "Not carried" and "Can't compare" matter most.
2. The component's source and its styles, or the smallest component you can make that
   shows the same thing.
3. The component's contract file.
4. What differs, in a sentence: which part, in which variant, and how. A picture of
   the set beside the component in a browser helps; put both on the same background.
   Attach it to the issue. It does not go into the repository.
5. How the system is styled (CSS Modules, a utility stylesheet, styles in scripts),
   your `dsc.config.json` without the Figma link, and the commit of this repository
   you built from.

Take anything private out first. A report is public.
