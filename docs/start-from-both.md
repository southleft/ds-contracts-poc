# Start from both

You have React components and a Figma library that roughly match. Neither was made from
the other. This page takes you from an empty terminal to one component paired with its
existing set, a report you can read, and a first sync that settles what the two sides
say differently.

Other starts: [only code](start-from-code.md), or
[only a Figma library](start-from-figma.md).

## What does not work yet

Read this first. This is the hardest start, and the one with the most work by hand.

- **Pairing is by hand.** The tool never pairs a component with a set because they have
  the same name. You write the set's id into the contract. Then you say, prop by prop
  and part by part, what belongs to one side only.
- **A first pairing agrees on nothing.** Every value the two sides say differently is a
  conflict, and nothing is written for it until you name the side that wins. Expect a
  long first report.
- **`sync --apply` writes to your library.** It adds to a paired set what code has and
  the set lacks: properties, variants, layers, variables. It removes nothing. Pair
  against a duplicate of your library file first, and read every `Figma:` line of a dry
  run before you add `--apply`.
- **Everything multiplies.** The look is compared over every combination of options and
  states. Props of both sides multiply unless the contract keeps a prop on one side.
  The limit is 6,000 combinations for a component.
- **The root has to be the set's own layer.** A set whose variants wrap the component in
  another frame does not line up with the component's own element.
- **Not carried:** Figma's own slots that hold more than one thing, instances of components that have no
  contract in the folder, states beyond hover, active, focus-visible and disabled, transitions, and most parts moved or scaled in their
  place.
- **Two systems in one Figma file can meet on a variable's name.** A variable is found
  by name alone.
- **Your styles stay yours.** A value that Figma wins is written to code where it stands
  in the component's own stylesheet, script or utility classes, and a render shows that
  nothing else moves. A value from a library or a theme is a `By hand` line.
- **Nothing is on npm.** You build the CLI and the plugin from this repository.

## What you need

- Node 20.19 or newer, and pnpm to build this repository.
- Chrome, Chromium or Edge. The tool renders your components in one, headless.
- The Figma desktop app, and a duplicate of your library file that you can edit.
- Your project: React components in TypeScript, one a file, with their props typed.
  Each has to render alone, outside your app. A theme or a provider can be given.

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

In Figma, with the duplicate of your library open: Plugins, Development, Import plugin
from manifest, and pick `beta/plugin/manifest.json`. Then run it: Plugins, Development,
DS Contracts. Leave its window open. It says "Waiting for dsc". The plugin answers for
the file it was started in, and only there.

## 2. Say where things are

```bash
npx dsc init "src/components/*/*.tsx"
```

The command writes `dsc.config.json` and lists what the file does not say yet. Open it.
For this start the `figma` keys matter most: they say how your library names things, so
that the tool does not expect its own names.

| Key | What to write |
|---|---|
| `figma.file` | The link to the duplicate of your library. |
| `figma.page` | A page for sets the tool draws itself. Paired sets stay where they are. |
| `figma.labelCase` | How a name in code becomes a label in Figma. `sentence`: `fullWidth` is "Full width". `title`: "Full Width". `same`: the label is the name, letter for letter. Pick what most of your library does. |
| `figma.stateProperty` | The name of the variant property your sets keep their states in, exactly as written. |
| `figma.stateDefault` | The label of that property's resting option. |
| `figma.stateLabels` | Your labels for the states where `labelCase` does not give them: `{ "active": "Pressed", "disabled": "Disable" }`. |
| `figma.variables` | Which variable stands for which token, where the variable's code syntax in Figma does not name the token. A star stands for the rest of the name: `{ "Spacing/*": "space-*", "Colors/Neutral/*": "gray-*" }`. |
| `figma.fonts` | The family Figma draws for one it does not have: `{ "-apple-system": "Inter" }`. |
| `figma.collection` | The variable collection new variables are made in. Leave it out and the tool makes no variable in your library. |
| `code.styles` | The stylesheets every component needs: tokens, a reset, a built CSS file. |
| `code.ignore` | Patterns for files the first pattern finds that are no components: stories, tests, index files. |
| `code.wrapper` | The theme or provider your components need around them: `"src/theme.tsx#Theme"`. |
| `code.disabledProp` | The true/false prop that disables your components, where it is not `disabled`. |
| `code.attributes` | Props no set needs: HTML attributes, class names, props that hand a CSS property through. Named here, a prop is left out of every contract. |
| `code.props` | Props a package declares that the set should have. A component that takes a library's props type as it is gets none of them until they are named here: `["tone", "size"]`. The report names them. |
| `code.modes` | Your further looks, such as dark, by the name of the mode in Figma and how your code shows it: `{ "Dark": ".dark" }`. Each token then has its own value in each. |
| `code.width` | The width to show a component at when it is as wide as what holds it, such as `"320px"`. |

Do not set `code.create` here. With it, sync wants to write a new component for every
contract that names none.

A variable and a token meet in one of three ways: the variable's code syntax in Figma
says `var(--space-2)`; or `figma.variables` names the token; or the variable's own name
gives it, with `-` for each `/`. A value Figma holds as a variable that code has no
token for is compared by what the variable is worth, and the report says so:

```
Figma: 14 values that Figma holds as a variable code has no token for (…) are compared by what the variable is worth there
```

## 3. Write a contract from code

Start with one small component that has a set in your library: two or three props, none
with more than ten options. A badge is a good first, unless it comes in twenty colors.

```bash
npx dsc generate src/components/Badge/Badge.tsx
```

It writes `contracts/badge.contract.json` from the component: its props, its states,
its parts and its look. The contract's name is the component's. To give it the name
your set has, say so: `Badge.tsx#Badge=Tag`. A name is letters and digits, a letter
first.

Check the count of combinations before you go on. If the report says the component
has too many, name props under `code.attributes`, delete the contract and its copy in
`contracts/.base/`, and generate again.

## 4. Pair it with its set

```bash
npx dsc status Badge
```

Where your library has a set with exactly the contract's name, the report says where it
is and what to write:

```
Figma already has a set named "Badge" (page "Components", node 12:34). To pair with it, add "nodeId": "12:34" under bindings.figma in contracts/badge.contract.json. Until then nothing is written to Figma for it.
```

Do that. The top of the contract then reads:

```json
"bindings": {
  "figma": { "nodeId": "12:34" },
  "code": { "file": "src/components/Badge/Badge.tsx", "export": "Badge" }
},
```

Sync adds the file's key beside it at the first write.

**A set with another name** (a space, a mark, another word) gets no such line. Its id
comes from reading the library once, into a folder of its own, as
[start from Figma](start-from-figma.md) does in its steps 1 to 3: `dsc generate --from
figma` writes a contract for each set on a page, and each has the set's `nodeId`. That
reading is worth having anyway. It shows, for every set, its properties with their
labels and the names of its layers, which is what the next steps ask of you. Keep that
folder apart from your project and write nothing from it.

Leave out `nodeId`, and sync will draw a new set for the component on `figma.page`,
beside your library's own.

## 5. Read the first report

```bash
npx dsc status Badge
```

Read it from the top. Nothing is written by `status`.

1. **The first line.** `Figma: connected to "…"` names the file that answered. If it
   says `Figma was not read: the plugin is open on another file`, every count below is
   of the contract against code alone. Bring the right file's tab into view, run the
   plugin there, and run the command again.
2. **"Needs attention".** What stops this component: a conflict, a set that is gone, too
   many combinations, a line `By hand`. A conflict of a first pairing starts with the
   value each side has:

   ```
   padding-right of root (size=2): the contract has "6px", Figma has "5.6px"
   ```

   and ends with `say different things and have not agreed on it before. Nothing is
   written for it until they agree.`

3. **"Facts".** One line a component: `Badge: 212 differ, 1480 match, 96 can't compare`
   (numbers as an example). Count values from this line. A line under "Needs attention"
   can stand for one combination or for thousands.
4. **"Can't compare".** What a side could not say as one plain value, with the reason.
5. **"Not carried".** What the tool saw on a side and a contract does not hold. A layer
   of the set that no part stands for is here:

   ```
   Figma: layer "checkbox-container" has no part in the contract
   ```

The command ends with code 1 while anything differs.

Sort what differs into three heaps before you change anything:

- **Names.** The same thing under two names: a property, an option, a layer.
- **One side only.** A prop, an option or a part that one side has and the other has
  no use for.
- **Real differences.** A padding, a color, a radius that the two sides do say
  differently. These are the reason you are doing this.

Steps 6 and 7 clear the first two heaps by declaring them in the contract. Step 8
settles the third.

## 6. Declare the props

Open the contract. Each change below is one you make by hand; the tool writes none of
them by itself. Run `npx dsc status Badge` after each.

**The same prop under another label.** The contract expects the label that `labelCase`
gives. Where your set says something else, write it:

```json
{ "name": "variant", "type": { "enum": ["solid", "soft", "outline"] }, "default": "soft",
  "bindings": {
    "figma": { "kind": "VARIANT", "property": "Style", "values": { "soft": "Soft (default)" } },
    "code": { "prop": "variant" }
  } }
```

`property` is the property's name in the set, with any mark or emoji it has. `values` gives a label to each option
whose label in the set is not the one `labelCase` gives. Until you do this, the two are
read as two props: one missing in Figma and one found only there.

**The words of a text.** A contract made from code rests at words the tool made up
(`"default": "children"`), and the set has words of its own. No `--prefer` settles
that one. Write the set's words as the prop's `default`.

**A prop only code has.** Keep it in code:

```json
{ "name": "asChild", "type": "boolean", "default": false, "only": "code",
  "bindings": { "code": { "prop": "asChild" } } }
```

Figma is never given it, and no variant is made for it. If a prop is of no use to any
set, name it under `code.attributes` in the setup file instead.

**A property only the set has.** Add it to the contract and keep it in Figma:

```json
{ "name": "iconStart", "type": "boolean", "default": false, "only": "figma",
  "bindings": { "figma": { "kind": "BOOLEAN", "property": "iconStart" } } }
```

The report then says, under "Not carried":

```
iconStart: the contract keeps this prop in Figma alone, so code is not given it
```

**Options only one side has.** Keep them there, by name:

```json
"only": { "code": ["purple", "cyan"], "figma": ["brand"] }
```

The option the prop rests at has to be on both sides.

**A true/false prop your set draws as a variant.** Write `"kind": "VARIANT"` under its
`bindings.figma`.

## 7. Declare the parts

The contract's parts came from the component's elements. Each is looked for in the set
as a layer with the part's name, under its parent part's layer.

**A layer with another name, or deeper down.** Name it. With a `/` it is a path down
from the parent part's layer:

```json
"label": {
  "text": { "prop": "children" },
  "bindings": { "code": { "selector": "span" }, "figma": { "layer": "Content/Label" } }
}
```

A part that has no `bindings` in the contract gets them with the `figma` line alone.

**A part only code has** (a wrapper element, a focus ring drawn with `::after`). Keep
it in code, with every part under it:

```json
"before": { "only": "code", "styles": { … }, "bindings": { "code": { "selector": "::before" } } }
```

The report says:

```
Figma: before: the contract keeps this part in code alone, so Figma is not given it
```

Without that line in the contract, sync makes a layer for the part in your set.

**A layer only the set has** needs nothing. It stays in the set, and "Not carried"
names it.

**Too many combinations.** If the report says

```
it has 20736 combinations of options and states (in code …, in Figma …), and the limit is 6000
```

keep more props on one side, or write a reach at the top of the contract, after
`"name"`:

```json
"reach": 2,
```

The contract then holds the combinations with at most two props away from rest. The
others are not compared and not written. Nothing is added to a set that has
combinations beyond the reach.

## 8. Settle what is left, and sync

What is left under "Needs attention" should now be real differences. For each, one
side is right. Decide which, for the whole component:

- **Code is right.** The set will be changed to what code says.
- **Figma is right.** The contract takes the set's values. In code, each is a `By hand`
  line, or a value the tool changes in the component's own files.

Run without `--apply` first:

```bash
npx dsc sync Badge --prefer code
```

Read "Would write". Every line that starts with `Figma:` is a change to your library:

```
Would write
  Badge
    write contracts/badge.contract.json
    Figma: draw or change the look of 12 variants
    record what the sides agree on (contracts/.base/badge.json)

Nothing was written. Run dsc sync --apply to write these changes.
```

If a line adds a property, a variant or a layer you did not expect, or a prop to your
component (`src/…: add prop …`), go back to steps 6 and 7: something is still
undeclared. If a line says a family `is not a font this
Figma file can use`, name it under `figma.fonts`.

Bring the Figma window to the front. Then:

```bash
npx dsc sync Badge --apply --prefer code
```

or `--prefer figma`. The report says `settled conflicts over N values for code
(--prefer code)` and what it wrote. What the sides now agree on is recorded in
`contracts/.base/badge.json`. Commit that file with the contract.

Where the two sides are each right in places, settle in two passes: change the values
that should lose on their own side first (in the stylesheet, or in Figma), then run
with `--prefer` for the rest.

```bash
npx dsc status Badge
```

`1 component: all in agreement` and code 0 say the two sides agree on everything the
tool reads. From here on a change on either side is one sync away from the other, as in
[start from code](start-from-code.md), steps 6 to 8.

Then the next component. The setup file is done; steps 3 to 8 repeat.

## 9. Look at the set

Open the set beside the component in a browser, on the same background, variant by
variant. "0 differ" does not count what stands under "Not carried" and "Can't compare",
and it does not look at anything a part kept on one side shows. The "Pictures" section
does look: it compares a picture of each variant with the browser's, and names a set that
looks different, also because of a part kept on one side.

## When a set does not look like its component

1. **Read the top of the report.** `Figma was not read` and `Figma could not read it:
   Unable to establish connection to Figma after 10 seconds` both mean the counts are
   not about Figma. Bring the file's tab, and the page the set is on, into view.
2. **Read "Not carried" and "Can't compare" for the component.** A layer with no part,
   an instance, an effect or a blend mode named there is outside the comparison. The
   two sides can differ there with "0 differ".
3. **Look for a part kept on one side.** What `"only": "code"` or `"only": "figma"`
   keeps apart is not compared. That is what you asked for, and it is where the
   difference is.
4. **Check the reach.** A variant that is wrong only with several props away from rest
   may be beyond what the contract holds.
5. **Check the variables.** `the variable for {muted} is worth #6b7280 there and code's
   token #f5f5f5` under "Not carried" says a variable and a token of one name have
   drifted apart. The tool changes neither.
6. **Check the setup.** A missing `code.wrapper` or `code.styles` makes code look bare,
   and then code "wins" with the wrong look.
7. If none of that explains it, it is a fault in the tool. Report it:
   [CONTRIBUTING.md](../CONTRIBUTING.md) says what to send.
