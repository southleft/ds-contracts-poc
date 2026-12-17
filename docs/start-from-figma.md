# Start from Figma

You have a Figma library and no code for it. This page takes you from an empty terminal
to contracts read from your component sets, and a first React component and stylesheet
written from each contract.

Other starts: [only code](start-from-code.md), or
[both code and a Figma library](start-from-both.md).

## What does not work yet

Read this first. This start is the youngest of the three.

- **What is written is a first draft of a component.** It has the set's props, its
  parts as elements, and a stylesheet. It has no behavior: no handlers, no focus
  management, no roles. Every box is one tag and every text another (you choose them
  once, for all components). Where a `button` or a link fits, you change the tag by
  hand.
- **Layers that get no part.** A contract's parts are frames, texts and drawings of one
  color, and instances of sets that have a contract in the same folder: the new component
  uses those components. So make the contracts of the small ones (Button, Badge) first. An
  instance of any other component, a drawing of more than one color, a hidden
  drawing, and a layer with a blend mode get no part. The report names them. The
  component is written without them.
- **A picture on a frame** is written beside the new component and shown by its stylesheet,
  up to 4 MB. One you change in the set later is a line to do by hand.
- **Figma's own slot** (a frame a designer fills, as in a card) becomes a prop that takes an
  element where it holds one instance whose set has a contract, and so does an instance with
  an instance swap on it. A slot with more in it, or nothing, is written at the size it has
  in the set, and the component takes no children there.
- **Two properties with one name.** Marks and emoji in front of a label are dropped in
  code, so a true/false property `text` and a text property `✏️ text` are one name. The
  first is carried. The other is named under "Not carried", and the words are then
  fixed in the component. Rename one of them in the set to carry both.
- **Variables with modes** (light and dark): a token written with a new component gets
  one value, the one the layer has when it is read. Write the other look into your
  stylesheet, name it in the setup file (`"code": { "modes": { "Dark": ".dark" } }`), and
  from then on both values are kept in step.
- **Four states only:** hover, active, focus-visible and disabled. Other states of a
  set (selected, read only) are not carried as states.
- **Large sets need a line by hand** (`"reach"`, step 4). The tool does not write it
  for a contract read from Figma.
- **Fonts.** A family your machine does not have is laid out in another font by the
  browser. The report's first lines say so, and what is measured from letters reads
  can't compare.
- **`sync --apply` can write to the Figma file too**, where the contract and the set
  differ. Work on a copy of your library until you know what a run writes. Run
  `dsc sync` without `--apply` first, and read every line that starts with `Figma:`.
- **Nothing is on npm.** You build the CLI and the plugin from this repository.

## What you need

- Node 20.19 or newer, and pnpm to build this repository.
- Chrome, Chromium or Edge. The tool renders each component it writes in one,
  headless, to check the stylesheet against the contract.
- The Figma desktop app, and your library file, or better a duplicate of it, that you
  can edit. The tool reads component sets and single components. It reads auto layout
  best: a frame with no auto layout is read at its size in pixels, and its direction,
  gap and padding read can't compare.
- A folder for the code. It can be empty.

## 1. Build and install

In a clone of this repository:

```bash
pnpm install
pnpm pack:beta
```

The second command ends with `made beta/: …`. The folder `beta/` now holds
`dsc-cli-0.1.0.tgz` (the CLI) and `plugin/` (the Figma plugin).

Make the project the components will be written into:

```bash
mkdir my-system && cd my-system
npm init -y
npm install react react-dom
npm install -D typescript @types/react @types/react-dom
npm install -D /path/to/ds-contracts/beta/dsc-cli-0.1.0.tgz
mkdir src
```

Write three small files. `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "lib": ["ES2022", "DOM"],
    "jsx": "react-jsx",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true
  },
  "include": ["src"]
}
```

`src/css.d.ts`, so that TypeScript knows a CSS Module:

```ts
declare module "*.module.css" {
  const classes: Record<string, string>;
  export default classes;
}
```

`component.template`, the shape every new component is written in. The tool fills the
four places in double braces:

```
// {{Name}}: written by dsc from this system's template (component.template). It is yours from here on.
import styles from "./{{Name}}.module.css";

export type {{Name}}Props = {
  {{props}}
};

export function {{Name}}({
  {{params}}
}: {{Name}}Props) {
  return (
    {{markup}}
  );
}
```

The template is yours. Change it to your system's own conventions before the first
component is written.

In Figma, with your file open: Plugins, Development, Import plugin from manifest, and
pick `beta/plugin/manifest.json`. Then run it: Plugins, Development, DS Contracts.
Leave its window open. It says "Waiting for dsc". The plugin answers for the file it
was started in, and only there. If no window opens, the file was still loading: run the
plugin again.

## 2. Say where things are

```bash
npx dsc init "src/*/*.tsx"
```

The pattern says where components will be. The command writes `dsc.config.json`. It
says `code.components: finds no file`, which is right for now.

Open the file and make it say this, with your own values:

```json
{
  "config": 1,
  "idPrefix": "my-system",
  "contracts": "contracts",
  "code": {
    "components": ["src/*/*.tsx"],
    "tsconfig": "tsconfig.json",
    "disabledProp": "disabled",
    "styles": [],
    "create": {
      "template": "component.template",
      "file": "src/{Name}/{Name}.tsx",
      "styles": "src/{Name}/{Name}.module.css",
      "box": "div",
      "text": "span",
      "tokens": "src/tokens.css"
    }
  },
  "figma": {
    "file": "https://www.figma.com/design/…",
    "page": "Components",
    "labelCase": "sentence",
    "stateProperty": "State",
    "stateDefault": "Default"
  }
}
```

The keys that matter for this start:

| Key | What to write |
|---|---|
| `figma.file` | The link to your Figma file, copied from the browser or from Share. |
| `figma.page` | The page your component sets are on, exactly as Figma names it. Only sets on this page are read. A library with a page for each component is read a page at a time: change this key, read, change it again. |
| `figma.stateProperty` | The name of the variant property your sets keep their states in, exactly as written: `State`, `state`. |
| `figma.stateDefault` | The label of that property's resting option: `Default`, `Rest`. |
| `figma.stateLabels` | Your labels for the states, where they are not "Hover", "Active", "Focus visible" and "Disabled": `{ "active": "Pressed", "disabled": "Disable" }`. |
| `figma.labelCase` | How a label in Figma becomes a name in code. `sentence`: "Full width" becomes `fullWidth`, and the option "Extra large" becomes `extra-large`. `title` is the same for "Full Width". `same` keeps every label as it is. |
| `code.create.template` | The template file. |
| `code.create.file` | Where a new component is written. `{Name}` is the component's name. It has to be a place the pattern under `code.components` finds. |
| `code.create.styles` | Where its stylesheet is written. It has `{Name}` in it and ends in `.module.css`. Leave the key out and no stylesheet is written; the template then must not import one. |
| `code.create.box`, `code.create.text` | The tag every box and every text is written as. |
| `code.create.tokens` | A stylesheet for tokens. A variable a set uses, that your code has no token for, is written there once, under `:root`, with what the variable is worth. The variable `Spacing/2` becomes the token `--Spacing-2`. Leave the key out and such a value is a `By hand` line. |

If the state property is not named right, the set's states are read as an ordinary
prop with options. The component then has a prop for hover and no `:hover` style.

## 3. Read the sets

Bring your file's tab into view in Figma, on the page named in `figma.page`. Figma does
not load a page of a file whose tab is in the background.

```bash
npx dsc generate --from figma
```

This reads every set on the page. To read some, name them:
`npx dsc generate --from figma Chip "Text Field"`. It changes nothing in Figma and
writes no code. For each set it writes a contract and the first agreed copy:

```
Figma: connected to "My library".

Needs attention
  Chip
    Code has no component for it yet. dsc sync --apply writes src/Chip/Chip.tsx from component.template.

Written
  Chip
    wrote contracts/chip.contract.json
    recorded what the sides agree on (contracts/.base/chip.json)

Facts
  Chip: 0 differ, 214 match, 0 can't compare

1 component: 1 waiting on you
```

The numbers here are an example of the form. The command ends with code 1, because a
component is waiting on you.

Now read "Not carried" and "Can't compare" in that report. This is where the tool says
how much of the set did not come across:

```
Figma: 1 of the 9 layers of its default variant got no part: "icon" (it is not a frame, a text or a drawing of one color)
```

If the report begins `Figma was not read`, or says `Figma could not read it: Unable to
establish connection to Figma after 10 seconds`, bring the file's tab and that page
into view, run the plugin there again, and run the command again.

A set that already has a contract is left alone. A contract is never made again by the
tool.

## 4. Read each contract, and cut a large one

Open `contracts/chip.contract.json`. Check:

- **`props`.** Each variant property is a prop with options, each true/false property
  a `boolean`, each text property a `text`. The names come from the set's labels.
  Rename nothing here by hand yet.
- **`states`.** The states the set has. If it is empty and the set has states, fix the
  state keys in the setup file, delete the contract and its copy in `contracts/.base/`,
  and read the set again.
- **`anatomy`.** The parts, from the layers of the set's default variant. Their names
  become class names in the stylesheet.

A set with many variant properties has more combinations than the tool can render. Over
6,000 combinations of options and states the component is blocked, with a line that
starts `it has … combinations of options and states`. Well under that, a run already
takes minutes. For such a set, write a reach into the contract, after `"name"`:

```json
"name": "Button",
"reach": 2,
```

The contract then holds the combinations with at most two props away from rest, each in
every state. The others are not read and not written. The report says so once:

```
the contract holds 499 of its 624 combinations of options and states: those with at most 3 props away from rest ("reach": 3)
```

## 5. Write the components

One component first. Without `--apply`, nothing is written:

```bash
npx dsc sync Chip
```

Read "Would write". A line that starts with `Figma:` is a write to your Figma file. For
a contract just read from the set there should be none. A line such as

```
write src/tokens.css: 12 tokens code does not have, with what the variables in Figma are worth (…)
```

lists the tokens that will be written. Then:

```bash
npx dsc sync --apply Chip
```

```
Written
  Chip
    wrote contracts/chip.contract.json
    wrote src/tokens.css: 12 tokens code did not have, with what the variables in Figma are worth (…)
    wrote src/Chip/Chip.tsx: a new component, from component.template. Its boxes are <div> and its texts <span>, as the setup file says. Where another element fits (a button, a link), change the tag by hand.
    wrote src/Chip/Chip.module.css: 96 values of the look written from the contract, each read back from a render; 0 left By hand
    recorded what the sides agree on (contracts/.base/chip.json)
```

The tool writes the component, renders it in the browser, and keeps a line of the
stylesheet only where the render reads back the contract's value. What it could not
bring about is counted as `left By hand`, and each such value has a `By hand:` line
under "Needs attention" with the part, the field and the value. Write those into the
stylesheet yourself.

No component imports `src/tokens.css`. Import it once, where your app starts. Without
it every component is bare.

A component, a stylesheet and a token are each written once. From then on they are
yours, and the tool treats them as it treats any code: see
[start from code](start-from-code.md), steps 6 and 7, for how a change travels after
that.

Then the rest, one at a time or all at once:

```bash
npx dsc sync --apply
npx dsc status
```

`status` writes nothing. It ends with `N components: all in agreement` and code 0 when
code, the contracts and Figma say the same on everything the tool reads.

## 6. Look at each component

Render each new component in a page of your own, beside its set in Figma, on the same
background, in each variant. "0 differ" does not say they look the same. The report's
"Pictures" compares a picture of each variant and names a set that looks different; a
faint difference still takes your eye.

Then make the component real:

- Change tags where another element fits: the root of a button to `button`, a link to
  `a`. Keep the `className` and the `data-` attributes on the element; the contract
  finds its parts by them.
- Add behavior, roles and handlers. None of that is in a contract, so none of it
  changes a report.
- Add what got no part: drawings of more than one color, and instances of sets that have no
  contract.

Run `npx dsc status` after. A change that moved the look shows as a difference in code.

## When a component does not look like its set

1. Read the first lines of the report. A line about a font your machine does not have
   explains every text that is in another face, or a little wider or narrower. Install
   the font, or accept it. The token for the family holds the one name the variable
   has. Give it a fallback in `src/tokens.css` (`"SF Pro", sans-serif`); the report
   still agrees.
2. Read "Not carried" for the component. A layer that `got no part` is not in the
   component at all. A blend mode or an effect named there was left out. "A change inside
   it that no property of it says" means the set shows an instance changed by hand: give
   its component a property for that, and the change is carried.
3. Read the `By hand:` lines. Each is a value the stylesheet does not have yet.
4. Check the states. A component with no hover style, whose set has one, was read with
   the wrong `figma.stateProperty` or `figma.stateLabels`.
5. Check the reach. Combinations beyond it were never read. A variant that looks wrong
   only with three props set, in a contract with `"reach": 2`, is outside what the
   contract holds.
6. A box that should stretch and does not: the set's frame has a fixed size there. The
   contract says what the set says. Change the set, or the stylesheet, and sync.
7. If none of that explains it, it is a fault in the tool. Report it:
   [CONTRIBUTING.md](../CONTRIBUTING.md) says what to send.
