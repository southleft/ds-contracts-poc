# Start from the starter

You have no design system yet, or you want to see the loop on components that work before you point the tool at
your own. The folder `starter/` in this repository is a design system to clone and use: twenty React components,
from a button to a page of settings, with their stylesheets, their tokens and their contracts. They are the
components of the playground on the docs site, the same code and the same look, so what you tried there is what
you get here. This page takes them into a Figma file of your own and carries one change across.

Other starts: [code](start-from-code.md), [only a Figma library](start-from-figma.md), or
[both code and a Figma library](start-from-both.md).

## What is in it

| Level | Component | What it is | Variants in Figma |
|---|---|---|---|
| Atoms | Avatar | A person in two letters, with a dot for who is online | 15 |
|  | Badge | A word or two that says what state a thing is in | 10 |
|  | Button | One action: three variants, three sizes, full width or not, and its states | 90 |
|  | Checkbox | One yes or no, with its words beside it | 6 |
|  | Switch | Turns one thing on or off, at once | 8 |
|  | Tag | One of several choices a person can select | 6 |
| Molecules | Alert | A message that stays until it is dismissed | 4 |
|  | MenuItem | One line of a menu, with its shortcut | 6 |
|  | Person | Who somebody is: an avatar, a name and a line about them | 5 |
|  | SettingRow | A setting in words, and the switch that turns it on | 6 |
|  | Stat | One number, and how it moved since the last time | 3 |
|  | TextField | A label, a box to type in, and a hint or what is wrong | 8 |
|  | Toast | A message that comes and goes, with one thing to do about it | 3 |
| Organisms | Comment | What somebody wrote, who they are, and what to do with it | 2 |
|  | NavBar | The top of every page: the name, three places and who is signed in | 3 |
|  | PlanCard | One plan, what it costs, and the button to choose it | 2 |
|  | SignInForm | Two fields, a checkbox and one button | 6 |
| Patterns | BillingPage | A page of a workspace: the bill, two numbers and two plans | 2 |
|  | SettingsPage | A page of settings, with fields, switches and one way to save | 6 |
|  | TeamPage | The people in a workspace, and what each may do | 1 |

A component further down is made of those above it: a Comment has a Person, which has an Avatar. In Figma each is an
instance of the other's set, so a change to the Avatar reaches every page that shows one.

Each is a folder under `starter/src`: the component (`Button.tsx`) and its CSS Module (`Button.module.css`). The
tokens are in `starter/src/tokens.css`, the font is Inter. Button, Badge, Alert and Toast are the ones the tool is
tested on (`fixtures/ui`), byte for byte, so they use more of what the tool carries than a product needs: a sheen, a
dashed border, gradients, a picture. The contracts are in `starter/contracts`, with the copy
the sides last agreed on in `starter/contracts/.base`. The docs site's Components page shows each component live,
in every variant, beside its set and its contract.

## What you need

- Node 20.19 or newer, and pnpm.
- Chrome, Chromium or Edge. The tool renders the components in one, headless.
- The Figma desktop app, and a new, empty Figma file of your own. The tool writes to that file and to no other.

## 1. Clone and build

```bash
git clone https://github.com/southleft/ds-contracts.git
cd ds-contracts
pnpm install
pnpm build
```

`pnpm build` makes the CLI and the Figma plugin. The starter is part of the repository's workspace, so
`pnpm install` gave it React and the `dsc` command.

## 2. Check it

```bash
cd starter
pnpm dsc status
```

The report starts:

```
Figma was not read: figma.file in dsc.config.json is empty. Contracts are compared with code only.

Facts
  Alert: 0 differ, 1196 match, 1 can't compare
```

and ends with `20 components: all in agreement (contracts and code only)`. Each contract says what its code says.
The values that can't be compared are the defaults of texts that code requires, such as a button's words: code has
none to give.

## 3. Name your Figma file

In Figma, make a new design file. Copy its link (Share, Copy link) and put it in `starter/dsc.config.json`:

```json
"figma": {
  "file": "https://www.figma.com/design/AbC123/My-design-system",
```

Then import the plugin: Plugins, Development, Import plugin from manifest, and pick
`packages/plugin/manifest.json` in this repository. Run it: Plugins, Development, DS Contracts. Leave its window
open. It says "Waiting for dsc". The CLI and the plugin talk on your own machine, on port 9410.

## 4. Draw the sets

Bring the Figma window to the front: Figma draws slowly while it is behind another window.

```bash
pnpm dsc sync            # says what it would draw
pnpm dsc sync --apply    # draws it
```

The first command lists, for each component, a line such as
`Figma: create the component set "Button": 90 variants, 1 more property`, and the variables it makes from
`tokens.css`. The second draws the twenty sets on the page "Starter", the smallest first, so that each page and form
is made of instances of the sets above it, with every color, size and space bound to its variable. It writes into
each contract where its set is. A set of ninety variants takes Figma a minute or two. Then:

```bash
pnpm dsc status
```

says `20 components: all in agreement`, and holds each set beside its component as pictures.

## 5. Change one side

Change the room inside a badge in code. In `src/Badge/Badge.module.css`, under `.md`:

```css
padding: var(--space-1) var(--space-2);
```

```bash
pnpm dsc sync Badge
```

```
Differs (dsc sync --apply settles these)
  Badge
    padding-right of root (size=md): the contract has "{space-3}", code has "{space-2}", Figma has "{space-3}". Changed in code; sync writes "{space-2}" to the contract and Figma.
    padding-left of root (size=md): the contract has "{space-3}", code has "{space-2}", Figma has "{space-3}". Changed in code; sync writes "{space-2}" to the contract and Figma.
```

`pnpm dsc sync --apply Badge` writes it to the contract and draws the five medium badges again. Change something in
Figma instead (a badge's fill to another variable, say), and the same two commands write it to the stylesheet.

## 6. Make it yours

- Change `tokens.css`: a token's new value goes to its variable on the next sync.
- Take out what you do not need: delete its folder in `src`, its line in `src/index.ts`, its contract and its copy in
  `contracts/.base`, and its set in Figma. Take out a page before the components it is made of.
- Add a component: write `src/Name/Name.tsx` and `src/Name/Name.module.css`, then `pnpm dsc generate src/Name/Name.tsx`
  and `pnpm dsc sync --apply Name`.
- Take it out of this repository: copy `starter/` to a folder of its own, run `pnpm pack:beta` here, and in the copy
  replace the `@dsc/cli` line of `package.json` with `npm install -D /path/to/ds-contracts/beta/dsc-cli-0.1.0.tgz`.
  Then run `npx dsc` where this page says `pnpm dsc`.
