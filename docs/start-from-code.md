# Start from code

You have React components and no Figma library for them. This page takes you from an
empty terminal to contracts for a few components, their component sets drawn in Figma,
and one change carried each way.

Other starts: [only a Figma library](start-from-figma.md), or
[both code and a Figma library](start-from-both.md).

## What does not work yet

Read this first. It saves an hour.

- **React and TypeScript only.** One component a file, with its props typed.
- **A component has to render alone.** The tool mounts each component in a headless
  browser, outside your app. One that needs a router, a store or data to show anything
  reads as empty. A theme or a provider can be given (`code.wrapper`).
- **"0 differ" is not a look.** It says both sides agree on what the tool reads. What
  stands under "Not carried" and "Can't compare" in a report is not drawn, or is drawn
  as Figma starts it. The report then compares pictures and names the sets that look
  different ("Pictures"). A faint difference still takes your eye.
- **Not carried at all:** transitions and animations, most parts that are moved or
  scaled in their place (`transform`), grids with items that span cells, filters, blend
  modes, masks and clip paths.
- **Four states only:** hover, active, focus-visible and disabled. A library whose
  scripts mark its states with attributes (`[data-hovered]`) gets no states until the
  setup file names the attributes (`code.states`), and no line says a state is
  missing.
- **Your styles stay yours.** When a designer changes a value in Figma, the tool writes
  it to code where it stands in the component's own stylesheet, script or utility
  classes, and a render shows that nothing else moves. A value from a library or a theme
  comes as a `By hand` line that names the file and the value.
- **Nothing is on npm.** You build the CLI and the plugin from this repository.

## What you need

- Node 20.19 or newer, and pnpm to build this repository.
- Chrome, Chromium or Edge. The tool renders your components in one, headless.
- The Figma desktop app, and a file you can edit. Use a new, empty file for the first
  try. The tool writes to that file and to no other.
- Your project: React components in TypeScript, with a `tsconfig.json`.

## 1. Build and install

In a clone of this repository:

```bash
pnpm install
pnpm pack:beta
```

The second command ends with `made beta/: …`. The folder `beta/` now holds
`dsc-cli-0.1.0.tgz` (the CLI) and `plugin/` (the Figma plugin).

In your project:

```bash
npm install -D /path/to/ds-contracts/beta/dsc-cli-0.1.0.tgz
```

In Figma, with your file open: Plugins, Development, Import plugin from manifest, and
pick `beta/plugin/manifest.json`. Then run it: Plugins, Development, DS Contracts.
Leave its window open. It says "Waiting for dsc".

The plugin answers for the file it was started in, and only there. The CLI and the
plugin talk on your own machine, on port 9410. Nothing is sent anywhere else.

## 2. Say where things are

```bash
npx dsc init "src/components/*/*.tsx"
```

The pattern says where your components are. The command writes `dsc.config.json` and
lists what the file does not say yet:

```
wrote dsc.config.json
  idPrefix: "my-system", from this folder's name. Every contract's id starts with it
  code.components: finds 24 files
  code.styles: empty. Name the stylesheets every component needs, such as the tokens
  code.wrapper: not set. A system that needs a theme or a provider around every component names it there
  code.attributes: not set. Props that are attributes and no text that is shown (an address, a class name, an id) are named there
  figma.file: empty. Figma is not read until it names the file
Then: dsc generate
```

Open the file. These keys matter for this start:

| Key | What to write |
|---|---|
| `figma.file` | The link to your Figma file, copied from the browser or from Share. |
| `figma.page` | The page the sets are drawn on. It is made if it is not there. |
| `figma.collection` | The variable collection new variables are made in, such as `"Tokens"`. It is made if it is not there. `dsc init` does not write this key. Without it no variable is made: tokens are drawn as plain values, and the report says `no variable collection is declared (figma.collection), so new tokens are written as plain values`. |
| `code.styles` | The stylesheets every component needs, the ones your app loads once: tokens, a reset, a built CSS file. A component's own imported styles need no line. A pattern works: `"dist/assets/*.css"`. |
| `code.tsconfig` | The tsconfig your components are in. A new Vite project has three, and it is `tsconfig.app.json`. |
| `code.wrapper` | The theme or provider your components need around them, as file and export: `"src/theme.tsx#Theme"`. Without it they are rendered bare, and nothing tells you. |
| `code.disabledProp` | The true/false prop that disables your components, where it is not `disabled`. |
| `code.attributes` | Props Figma need not have. See step 3. |
| `code.props` | Props a package declares that the set should have. A component that takes a library's props type as it is gets none of them until they are named here: `["tone", "size"]`. The report names them. |
| `code.slots` | Props that take a component, each with the id of the contract to show in it: `{ "startIcon": "ui.icon" }`. In Figma the layer can be switched off and its component swapped. |
| `code.modes` | Your further looks, such as dark, by the name of the mode in Figma and how your code shows it: `{ "Dark": ".dark" }`, `{ "Dark": "[data-theme=dark]" }` or `{ "Dark": "(prefers-color-scheme: dark)" }`. Each token then has its own value in each. |
| `code.width` | The width to show a component at when it is as wide as what holds it (an input, a card), such as `"320px"`. |
| `code.ignore` | Patterns for files the first pattern finds that are no components: stories, tests, index files. |
| `code.plugins` | A script that exports your build's own esbuild plugins, if your styles go through a step of their own before a browser sees them (Sass, PostCSS, styles compiled from scripts). |

Tokens need no key. A token is a CSS custom property in a stylesheet you named under
`code.styles`. A value that comes from `var(--space-2)` is carried as the token
`{space-2}`, and becomes a variable in Figma, in the collection named under
`figma.collection`.

A key the tool does not know stops every command, with the list of keys it has.

## 3. Write the first contracts

Start with five small components: a badge, a button, a checkbox, an input, a card.

```bash
npx dsc generate src/components/Badge/Badge.tsx
```

It renders the component in every combination of its options, writes
`contracts/badge.contract.json`, and reports what it read. The report has
`wrote contracts/badge.contract.json` under "Written". Under "Not carried" it lists
what it saw and does not carry, such as:

```
onClick: a function, which only code can express
```

A file with more than one export, or a default export, needs the export said, and can
be given a name: `Badge.tsx#Badge`, `Badge.tsx#default=Badge`.

A component that does not render gets no contract. Its line starts `no contract is
written for it:` and says why. Put that right in the setup file and run the same
command again.

**Cut the props Figma need not have.** A Figma set has a variant for every combination
of its options. A component with `color`, `radius` and `size` as props can need
thousands. Name such props, and props that are HTML attributes, under `code` in the
setup file:

```json
"attributes": ["color", "radius", "asChild", "href"]
```

Props named there are left out of every contract. Code keeps them and Figma never sees
them. To leave a prop out of one component only, write the component's file and a
colon before it: `"src/Card.tsx:bg"`. After a change here, delete the contract and its
copy in `contracts/.base/`, and generate again. That is the one time a contract is
made again: before anything was agreed with Figma.

A contract made again knows nothing of what you wrote into the old one (a `"kind"`, an
`"only"`, a `"reach"`), and no line says so. Copy those over before you draw its set.

Open a contract and read it. It is yours to edit. [The format](spec.md) says what each
line means.

## 4. Draw the sets in Figma

Bring the Figma window to the front. Figma draws slowly in the background, and a draw
can then run out of time. Then:

```bash
npx dsc sync
```

This writes nothing. It shows what would be written:

```
Figma: connected to "My system".

Would write
  Badge
    Figma: create the component set "Badge": 12 variants, 2 more properties
    Figma: then draw the look of the new variants
    Figma: create variable color-neutral-bg = #f1f5f9
    …

Nothing was written. Run dsc sync --apply to write these changes.
```

Read the number of variants of each set. Over a hundred or so, go back to step 3 and
cut props. If a line says a family `is not a font this Figma file can use`, name the
family Figma should draw in its place before you go on:
`"figma": { "fonts": { "-apple-system": "Inter" } }`.

```bash
npx dsc sync --apply
```

This writes. Each set is drawn on the page named in `figma.page`, with a variable for
each token it meets. Expect about a second for each variant. The contract gets the
set's id under `bindings.figma`, and what the sides now agree on is recorded in
`contracts/.base/`. Commit that folder with the contracts.

If the file already has a variable with a token's name, the layer is bound to it,
whatever it is worth. The tool changes no variable.

```bash
npx dsc status
```

This writes nothing. It says where everything stands:

```
Facts
  Badge: 0 differ, 165 match, 1 can't compare

5 components: all in agreement
```

The numbers here are an example of the form.

## 5. Look at each set

The report has done the first look: once the values of a component agree, it lays a
picture of each variant in Figma beside the browser's. "Pictures" says how many look the
same, and a set that does not is named near the top:

```
Looks different (the facts agree, and the pictures do not)
  Alert
    5 of 5 variants: every combination. Look at the set beside the component; "Not carried" and "Can't compare" below may say why.
```

Then look yourself, once: open each set in Figma next to the component in your browser,
on the same background. The run that drew a set says how much it could not carry, right under the line for
the set:

```
Look at it beside the component: 3 values could not be compared and 2 things are not carried (both listed below). "0 differ" does not count them.
```

Where a set looks wrong, the reason is nearly always a line under "Not carried" or
"Can't compare". See "When a set does not look like its component" below.

## 6. Change code

Change a style of one component: a padding, a color, a corner. If your stylesheet is
built, build it first. The tool reads the built stylesheet. Then:

```bash
npx dsc sync --apply
```

The contract takes the change, and Figma is redrawn where it applies.

## 7. Change Figma

In Figma, change something on every variant of a set: select them all and give them
another corner radius. Then run `npx dsc sync --apply` again. The contract takes the
change.

In code, the tool changes the value where it stands in files that only this component
uses: its stylesheet, its own script, or a utility class in it. It writes only where a
render shows that nothing else moved. The report then says `now uses 6px in place of
--radius-full` or `now uses px-5 in place of px-4`, with the file and the line. Where the
value comes from a library or a theme, the report has a `By hand` line that says what to
change. Make that change, sync once more, and everything agrees again.

If you style with utility classes, say in the setup file how a class says a value of
one's own (for Tailwind `"classes": ["{name}-[{value}]", "[{property}:{value}]"]`, under
`code`), and build your styles before the next run where the report asks for it.

## 8. Keep it in step

- `npx dsc status` says where things stand. It exits with 0 when everything agrees,
  with 1 when anything differs or could not be read, and with 2 for a mistake in the
  command or the setup file.
- `npx dsc check` compares code with the contracts and needs no Figma. It is the one
  to run in CI.
- `npx dsc sync` shows what would be written. `npx dsc sync --apply` writes it.
- Sync removes nothing by itself. A prop or an option one side dropped is held until
  you run with `--allow-delete`.

## When a set does not look like its component

1. Read the first lines of the report. If it begins `Figma was not read`, the counts
   are of the contract against code alone. Bring your file's tab into view, run the
   plugin there again, and run the command again.
2. Read "Not carried" and "Can't compare" for that component. Each line names a part
   and says what was seen. That is usually the answer: the thing is outside what a
   contract carries, and the set was drawn without it.
3. Check the setup. A component rendered without its theme looks bare
   (`code.wrapper`). A component that fills is drawn as wide as what is in it unless a
   width is declared (`code.width`). A missing stylesheet (`code.styles`) reads as no
   style at all.
4. Check for these, which the report says in its first lines:
   - `with no words for label…`: the component shows something else in the place of a text
     it is not given, so no property can show and hide it. The set is drawn with sample
     words. (A text whose element is only left out has a property, `Show label`.)
   - A prop whose plain look is none of its words (a badge with no `tone`) gets one more
     word, `none`, which leaves the prop out. The set rests at it. Only where `none` is a word
     of the prop already does the report say `left out, status looks like none of its
     options`: give the prop a default in code, or name it under `code.attributes`.
5. If a true/false prop changes the look and the set does not show it, write
   `"kind": "VARIANT"` under that prop's `bindings.figma` in the contract and sync. The
   set then has a variant for it.
6. If the report says `Conflict: … have not agreed on it before` after you updated the
   tool, a new reading found something in code the contract took from Figma before.
   `npx dsc sync --apply --prefer code` settles it for code.
7. If none of that explains it, it is a fault in the tool. Report it:
   [CONTRIBUTING.md](../CONTRIBUTING.md) says what to send.
