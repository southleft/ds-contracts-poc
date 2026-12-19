# DS Contracts

**One small file that keeps a React component and its Figma component set in step.**

A design system component lives twice: once in code, once in Figma. Each side changes,
and nothing tells the other. A contract is a JSON file that sits between the two and
says what they have in common: the props, the states, the parts, and what each part
looks like in every variant.

[![Watch the DS Contracts trailer (2 minutes 30 seconds)](https://ds-contracts-trailer.pages.dev/poster-v2.jpg)](https://ds-contracts-trailer.pages.dev/trailer-v2.mp4)

*The trailer, 2 minutes 30 seconds, with sound and captions.*

**[Read the docs](https://dscontracts.pages.dev)** · **[Try the playground](https://dscontracts.pages.dev/playground/)**: a component, its contract and its Figma set side by side in your browser, nothing to install.

```mermaid
flowchart LR
  code["React component"] <--> contract["Contract (JSON)"] <--> figma["Figma component set"]
```

Change any one of the three and run `dsc sync`. The other two follow, for everything
both sides can express. What they cannot both express is named in the report and left
alone.

This repository holds:

- **The contract format**, as a draft candidate specification: [docs/spec.md](docs/spec.md).
- **One implementation of it**: `dsc`, a command line tool, and a Figma plugin, in public beta.

The format is a candidate. It is not a standard, and it will change. The tool is young:
see [what it covers](#what-it-covers) before you point it at a library you care about.

[Start](#three-ways-to-start) ·
[The format](docs/spec.md) ·
[A first hour with it](docs/beta-guide.md) ·
[How it works](docs/design.md) ·
[Decisions](docs/decisions/)

## What it changes for your team

A design system team keeps its two libraries alike by hand. A designer redlines a change, an
engineer copies it from a screenshot, and now and then someone audits both to find what
slipped. With a contract between them, that work becomes a report and one command.

- **A designer changes a padding or a color in Figma.** `dsc sync --apply` writes it into
  the contract and into the component's own stylesheet, where a render in the browser shows
  that nothing else moves. It reaches code as a diff to review, not a redline to copy. Where
  it cannot be written safely, as for a style that comes from a library, the report says
  what to change by hand.
- **An engineer adds a variant or a prop.** The contract gets it, and the Figma set gets
  the new variants, drawn as the component renders them, bound to the system's variables.
- **A pull request changes how a component looks.** `dsc check` in CI compares code with
  the contracts and fails where they no longer agree, naming the value, the part and the
  variants. Design hears of it before it ships.
- **You take over a library that has drifted.** `dsc status` lists every value where Figma
  and code disagree, part by part and variant by variant. Where the values agree, it lays a
  picture of each Figma variant beside the browser's and names the sets that still look
  wrong.

Designers keep working in Figma and engineers in code. The contract is a small JSON file in
the repository, read in review like any other.

Before this beta, the tool was set up from an empty folder, with the beta guide alone, on
more than fifty open source design systems, styled every common way: plain CSS, CSS
Modules, Sass, Tailwind, styled-components, Emotion, vanilla-extract and Panda. Each taught
it something, and every set it drew was checked as a picture beside the browser. Yours may
still find something new. The report names it.

## What it looks like

This is part of the contract the tool writes for the Badge in
[`fixtures/ui`](fixtures/ui/src/Badge). A name in braces is one of the system's own
tokens, and `when` holds only what changes from the resting look.

```json
{
  "contract": 1,
  "id": "ui.badge",
  "name": "Badge",
  "props": [
    {
      "name": "size",
      "type": { "enum": ["sm", "md"] },
      "default": "md",
      "bindings": {
        "figma": { "kind": "VARIANT", "property": "Size" },
        "code": { "prop": "size" }
      }
    }
  ],
  "anatomy": {
    "root": {
      "styles": {
        "gap": "{space-1}",
        "padding-right": "{space-3}",
        "background-color": "{color-neutral-bg}"
      }
    }
  },
  "when": [
    { "if": { "size": "sm" }, "set": { "root": { "padding-top": "0px" } } }
  ]
}
```

Change the Badge's padding in its stylesheet from one token to another, and the report
says so, side by side:

```text
Differs (dsc sync --apply settles these)
  Badge
    padding-right of root (size=md): the contract has "{space-3}", code has "{space-2}". Changed in code; sync writes "{space-2}" to the contract.
    padding-left of root (size=md): the contract has "{space-3}", code has "{space-2}". Changed in code; sync writes "{space-2}" to the contract.

Facts
  Badge: 10 differ, 1065 match, 1 can't compare
```

Two lines, ten values: each line holds for all five tones. `dsc sync --apply` then
writes the contract and redraws those variants in Figma. A change a designer makes in
Figma is reported the same way. It goes into the contract, and into the stylesheet
where the tool can show that nothing else moves. Elsewhere it is a line that says what
to change by hand.

## What it does

- **Reads a React component**: its props, their options and defaults from the types,
  and its look from a render of every combination of its options in every state.
- **Reads a Figma component set** through the plugin: its properties, its variants and
  the layers of each.
- **Compares** both with the contract, fact by fact. A fact is one value at one
  address, such as the gap of the root in the small primary variant under hover. Each
  is a match, differs, or can't compare.
- **Merges** changes three ways against the last copy the sides agreed on. A change on
  one side travels to the others. Two different changes to one fact are a conflict,
  and nothing is written for it until a person names the side that wins.
- **Draws and updates component sets** in Figma from a contract: variants, properties,
  layers, auto layout, fills, borders, radii, shadows, text, and a variable for each
  token.
- **Writes a first component and stylesheet** from a contract read from Figma, from a
  template of your own.
- **Is deterministic.** No model takes part in reading, comparing or writing. The same
  input gives the same bytes. What the tool knows about your system is declared in
  `dsc.config.json` or in the contracts, never guessed.
- **Never regenerates a contract.** Changes are merged in fact by fact, so what you
  wrote by hand stays.

Five commands:

| Command | What it does |
|---|---|
| `dsc init <patterns>` | Writes a first `dsc.config.json`. The patterns say where the components are. |
| `dsc generate [files]` | Writes a contract for each component that has none. With `--from figma [names]`, for the component sets on the Figma page. |
| `dsc status [names]` | Compares contracts, code and Figma. Writes nothing. |
| `dsc sync [names]` | Shows what would change. `--apply` writes it. `--prefer contract\|code\|figma` settles conflicts for that side. `--allow-delete` lets it remove props, options and states. |
| `dsc check [names]` | Compares code with the contracts only. For CI. |

`status`, `sync` and `check` end with code 0 when everything agrees, 1 when anything
differs, is blocked or waits on you, and 2 for a mistake in the command or the setup
file.

## Install

You need Node 20.19 or newer, pnpm, Chrome, Chromium or Edge, and the Figma desktop
app.
There is no npm package or Figma Community plugin yet, so you build both from this
repository.

```bash
git clone https://github.com/southleft/ds-contracts.git
cd ds-contracts
pnpm install
pnpm pack:beta
```

That makes `beta/`, with the CLI as a package (`dsc-cli-0.1.0.tgz`) and the plugin as a
folder (`plugin/`). Then, in your own project:

```bash
npm install -D /path/to/ds-contracts/beta/dsc-cli-0.1.0.tgz
```

In Figma, with your file open: Plugins, Development, Import plugin from manifest, and
pick `beta/plugin/manifest.json`. Run it from the same menu (DS Contracts) and leave
its window open. The CLI and the plugin talk on your own machine, on port 9410.
Nothing is sent anywhere else.

Use a Figma file made for the try, or a duplicate of your library. The tool writes to
the file named in your setup file and to no other.

## Three ways to start

Pick the one that matches what you have. If you have neither yet, start from the starter:
the playground's twenty React components with their contracts committed (`starter/`), ready to draw into a
Figma file of your own. Its page: [docs/start-from-the-starter.md](docs/start-from-the-starter.md).

### You have code and no Figma library

Contracts are written from your components, and the sets are drawn from the contracts.

```bash
npx dsc init "src/components/*/*.tsx"      # then fill in dsc.config.json
npx dsc generate src/components/Badge/Badge.tsx
npx dsc sync                               # shows what would be drawn
npx dsc sync --apply                       # draws the set
npx dsc status
```

Full page: [docs/start-from-code.md](docs/start-from-code.md).

### You have a Figma library and no code

Contracts are read from your sets, and a first component and stylesheet are written
from each contract. This is the youngest path: what comes out is a first draft with no
behavior.

```bash
npx dsc init "src/*/*.tsx"                 # then fill in dsc.config.json, with code.create
npx dsc generate --from figma
npx dsc sync Chip                          # shows what would be written
npx dsc sync --apply Chip                  # writes src/Chip/Chip.tsx and its stylesheet
npx dsc status
```

Full page: [docs/start-from-figma.md](docs/start-from-figma.md).

### You have both, and they roughly match

A contract is written from a component and paired by hand with the set that exists.
You declare what belongs to one side only, then name the side that wins where they
differ. This is the most work by hand, and `sync --apply` writes to your library: do
it on a duplicate first.

```bash
npx dsc init "src/components/*/*.tsx"      # then fill in dsc.config.json
npx dsc generate src/components/Badge/Badge.tsx
npx dsc status Badge                       # says where the set is; add its nodeId to the contract
npx dsc status Badge                       # the first report: read it top down
npx dsc sync Badge --prefer code           # shows what would change; or --prefer figma
npx dsc sync Badge --apply --prefer code
```

Full page: [docs/start-from-both.md](docs/start-from-both.md).

## What it covers

React and TypeScript on the code side, Figma on the design side, and the parts of a
component that both can express. What the tool sees and leaves out is named in the
report.

| | Kept in step |
|---|---|
| **Interface** | Options, true/false props and text props, with their defaults |
| **States** | Hover, active, focus-visible and disabled. A selected, loading or invalid look comes along as the prop that sets it |
| **Layout** | Rows, rows that wrap, columns and grids: size, gap, padding, alignment and order |
| **Look** | Color, type, borders, corners, shadows, gradients, pictures and icons |
| **Nested components** | A Button inside a Card is an instance of the Button's set, with the variant your code gives it. Made in Figma first, the new component imports and uses your Button |
| **Icons and slots** | A prop that takes a component is a layer in Figma that can be switched off and swapped |
| **Tokens** | Matched by name, with a Figma variable made where one is missing. A new value goes from either side to the other, in light and in dark |

**Stays in code:** transitions, animations and media queries. A component is read at
rest, in each state, at a width you declare.

**Your code stays yours.** When a change in Figma wins, the tool writes it into your
code only where a render shows that nothing else moves: a value in the component's own
stylesheet or script, or one utility class for another. For a style that comes from a
library or a theme, the report says what to change by hand. Variables you already have
in Figma are never renamed or deleted.

**To get a good result:**

- **Read the "Pictures" line of the report.** Once a component's values agree, the tool
  also lays a picture of every variant in Figma beside the browser's, and names each set
  that still looks different. "Not carried" and "Can't compare" usually say why.
- **Pick components that render on their own.** Each is mounted in a headless browser,
  outside your app. A theme or a provider can be given. A router, a store or data
  cannot yet.
- **Name your states if scripts set them.** A library that marks hover as
  `[data-hovered]` needs those attributes in the setup file (`code.states`). Without
  them its states are missing, and the report does not say so.
- **Use one Figma file for each system,** and keep it open and in view while a set is
  drawn.
- **Start with a few components.** The tests run on four small ones of ours, so your
  first run is the real test of your system.

## Where things are

| Path | What it is |
|---|---|
| [docs/spec.md](docs/spec.md) | The contract format, apart from the tool. Draft candidate. |
| [docs/beta-guide.md](docs/beta-guide.md) | A first hour with the tool, step by step. |
| [docs/design.md](docs/design.md) | How the tool works, what it carries, and its known limits. |
| [docs/decisions/](docs/decisions/) | Numbered records of each decision. |
| `packages/core` | The format, facts, compare, merge and planning. Pure TypeScript. |
| `packages/cli` | The `dsc` command, the React reader and writer, the bridge to the plugin. |
| `packages/plugin` | The Figma plugin. |
| `starter` | The playground's twenty components and their contracts, to clone and use. |
| `fixtures/ui`, `fixtures/ui-tailwind` | Four small components the tests run on. |

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) says how to run the tests, the rules a change has
to keep, and how to report a set that does not look like its component. Issues, ideas and
pull requests are open to anybody. [GOVERNANCE.md](GOVERNANCE.md) says how decisions are
made, [docs/proposing-changes.md](docs/proposing-changes.md) how to propose a change to
the format, and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) how we treat each other.

## How it compares

DS Contracts works on whole components, in both directions, and keeps working after the
first draw. It sits beside the tools a team already has.

| If you use | It | DS Contracts adds |
|---|---|---|
| Figma Code Connect | Links a Figma component to its code, so Dev Mode shows a real snippet | A comparison of what the two look like, value by value, and a change carried from one to the other |
| Tokens Studio, Style Dictionary | Keeps token values in one place and turns them into code and Figma variables | The components that use the tokens: their props, variants, states, layout and parts |
| Chromatic, Percy and other visual tests | Compares a component with its own earlier screenshots | A comparison with its Figma set, and the change carried to the side that did not make it |
| [Spectacular](https://spectacular.systems) | Records Figma components as specifications and generates code from them | A component and a set that both exist, kept in step from then on |

Spectacular, by Nathan Curtis, is the place to look if your design system lives in Figma and
you want specifications, documentation or new code from it.

## License

[MIT](LICENSE): the contract format, the CLI and the plugin.
