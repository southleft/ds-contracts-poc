# DS Contracts: a first hour

A contract file sits between a React component and its Figma component set. Change
either one, run `dsc sync`, and the other follows, for everything both can express.
This page takes you once around that loop with five of your own components. The
tool draws their sets in Figma from your code; pairing with sets you already have is
early and is not what this page does.

This is a private beta. It writes to the Figma file you name and to your project's
`contracts` folder, and to nothing else. Use a Figma file made for the try.

## What you need

- Node 20.19 or newer, and Chrome, Chromium or Edge (the tool renders your
  components in one, headless).
- The Figma desktop app, and a file you can edit.
- React components in TypeScript, one a file, with their props typed.
- This folder: `dsc-cli-0.1.0.tgz`, `plugin/`, and this page.

## 1. Install (5 minutes)

In your project:

```bash
npm install -D /path/to/dsc-cli-0.1.0.tgz
```

In Figma, with your file open: Plugins, Development, Import plugin from manifest,
and pick `plugin/manifest.json` from this folder. Then run it: Plugins, Development,
DS Contracts. Leave its window open; it says "Waiting for dsc". The plugin answers
for the file it was started in, and only there. If a report begins `the plugin is
open on another file`, or `Figma was not read` from `status` or `sync`, bring your file's
tab into view and run the plugin from the menu again. `dsc generate` reads code only: its
report always begins `Figma was not read: dsc generate reads code`, and it needs no plugin.

## 2. Say where things are (10 minutes)

```bash
npx dsc init "src/components/*/*.tsx"
```

The pattern is where your components are. The command writes `dsc.config.json` and
lists what the file does not say yet. Open it and fill in:

- `figma.file`: the link to your Figma file, copied from the browser or Share.
- `code.styles`: the stylesheets every component needs, the ones your app loads
  once (tokens, a reset, a built CSS file). A component's own imported styles need no
  line. A build that names its stylesheet anew each time (Vite:
  `dist/assets/index-Cz34osGf.css`) is named by a pattern: `"dist/assets/*.css"`.
- `code.tsconfig`: the tsconfig your components are in. A new Vite project has
  three, and it is `tsconfig.app.json`; the tool says so if the first try names the
  wrong one.
- `code.wrapper`: if your components need a theme or a provider around them,
  the file and export of it, like `"src/theme.tsx#Theme"`. Without it they are
  rendered bare, and nothing tells you their look is not the one in use.
- `code.disabledProp`: the name of the true/false prop that disables your
  components, where it is not `disabled` (`"disabledProp": "isDisabled"`).
  Disabled is then a state of the set, beside hover and focus, and no property
  of its own with a variant for every state.
- `code.define`: values your build puts in place of a name (`__DEV__`, a package's
  version), like `"define": { "PACKAGE_VERSION": "1.0.0" }`. The tool says
  `is not defined` and names this key when one is missing.
- `code.svg`: `"component"` if your build makes a component of every `.svg` file a
  script imports (svgr). An import that ends in `?react` needs no line.
- `code.classes`: if you style with utility classes, how a class says a value of one's
  own. For Tailwind: `"classes": ["{name}-[{value}]", "[{property}:{value}]"]`. With it
  a change in Figma to a value that no class of yours has is written too.
- `code.plugins`: if your build does something of its own to a file before a
  browser sees it (styles written in scripts and compiled, as vanilla-extract
  does), a script in this folder that exports those steps as a list of esbuild
  plugins, like `"plugins": "dsc.plugins.mjs"`. In it:
  `export default [vanillaExtractPlugin()]`.
  Stylesheets your build runs through PostCSS (mixins, nesting, a preset's
  functions) need it too, or the browser drops the lines it does not know
  without a word; `dsc init` says so where it finds a `postcss.config` file.
  For a setup file that lists its plugins by name, with `postcss` installed:

  ```js
  // dsc.plugins.mjs
  import { readFile } from "node:fs/promises";
  import { createRequire } from "node:module";
  import postcss from "postcss";

  const require = createRequire(import.meta.url);
  const steps = Object.entries(require("./postcss.config.cjs").plugins).map(([name, options]) => require(name)(options));
  const run = async (args) => {
    const out = await postcss(steps).process(await readFile(args.path, "utf8"), { from: args.path });
    return { contents: out.css, loader: args.path.endsWith(".module.css") ? "local-css" : "css" };
  };
  export default [{ name: "postcss", setup: (build) => build.onLoad({ filter: /\.css$/ }, run) }];
  ```

  Stylesheets in Sass (or Less) need it as well: without it the tool stops at
  the first one and names this key. With your own `sass` (or `sass-embedded`)
  installed:

  ```js
  // dsc.plugins.mjs
  import { compileAsync } from "sass";

  const run = async (args) => {
    const out = await compileAsync(args.path, { loadPaths: ["node_modules"] });
    return { contents: out.css, loader: args.path.endsWith(".module.scss") ? "local-css" : "css" };
  };
  export default [{ name: "sass", setup: (build) => build.onLoad({ filter: /\.scss$/ }, run) }];
  ```

  A value that is a Sass variable is a plain value by the time a browser sees
  it, so it is drawn as one; a `var(--name, …)` in your Sass is a token, with
  the name's variable in Figma. The same script is the place for any other
  step of your build: types written in `.js` files (Flow) are taken out there,
  with your own tool for it, in an `onLoad` for those files.
  A designer's change of a style is written to your Sass, Less or PostCSS file as it is
  to a plain stylesheet. Where your components import no stylesheet and one page stylesheet
  brings each in (`badge.css` beside `badge.tsx`), say so in the setup file with
  `"sheet": "{file}.css"` under `code`, or no change is written to them. A value that is a Sass variable there becomes the new value or
  token in that one place; the variable itself is never changed.
  A library that writes your stylesheet at build time from what your pages
  use (Panda CSS, through PostCSS) has styles only for the variants some page
  uses. The tool mounts every variant, and one with no styles is read and
  drawn as the bare element, with "all in agreement" and no line that says
  so. Have the library write every variant before you read: in Panda's setup
  file, `staticCss: { recipes: "*" }`.
- `code.states`: for a library whose scripts mark hover, press and focus with
  an attribute and not with `:hover` (React Aria's `[data-hovered]`), the
  attribute for each state, like `"states": { "hover": "data-hovered",
  "active": "data-pressed", "focus": "data-focused", "focus-visible":
  "data-focus-visible" }`. Without it such a library's contracts have no
  state, its sets are drawn at rest, and no line says a state is missing.
  A library that shows its focus ring only once a key was pressed marks the page
  for it (Reshaped's `data-rs-keyboard` on `<html>`): set that mark in your
  wrapper's file, as `document.documentElement.setAttribute("data-rs-keyboard",
  "")`. The page the tool reads in is never typed into.
- `code.serve`: for a library whose scripts fetch files from your app as they
  run (Grafana's icons, from `public/build/img/icons/`), the start of each such
  address and the folder of your project with those files, like `"serve": {
  "public/build/img/icons/": "node_modules/@grafana/ui/dist/public/img/icons/" }`.
  The tool takes nothing from the web or a server: without it, a report begins
  with a line naming what a component's scripts asked for, and its set lacks it.
- `code.ignore`: patterns for files the first pattern finds that are no components
  (stories, tests, index files).
- `code.width`: the width to show a component at when it is as wide as what holds
  it (an input, a card), like `"320px"`. Without it such a set is drawn as wide as what is in it, which can be 1px.
- `code.modes`: your dark look, or any other beside the one at rest, by the name its
  mode has (or is to have) in Figma and how your code shows it: `"modes": { "Dark":
  ".dark" }`, an attribute (`"[data-theme=dark]"`), or `"(prefers-color-scheme: dark)"`.
  Each token's value is then kept in step in each of them. Left out, only the values of
  the look at rest are.
- `figma.page` and `figma.collection`: the page the sets are drawn on and the
  collection their variables go to. The tool makes both if they are not there.

## 3. Five contracts from code (10 minutes)

Start small: a badge, a button, a checkbox, an input, a card.

```bash
npx dsc generate src/components/Badge/Badge.tsx
```

It writes `contracts/badge.contract.json` and reports what it read. A component that
does not render gets no contract: the line says why (a value the build puts in, a
theme around it), and after the setup file is put right the same command writes it. "Not carried"
lists what the tool saw and does not carry; "Can't compare" what it could not read.
Do the same for four more. A file with more than one export, or a default export,
needs the export said, and can be given a name: `Badge.tsx#Badge`,
`Badge.tsx#default=Badge`, `Badge.tsx#Badge=MyBadge`. The name is the set's in Figma and the
contract's file (`my-badge.contract.json`). A line `default of label (code: required in code, so it
has no default)` needs nothing from you: the set shows the sample text.

The reader's browser page takes nothing from the web. A report that begins `The font … comes
from the web` means the system's stylesheet loads its font from a server: write a stylesheet of
your own that declares the same family, weights and styles with `@font-face` from font files in
your project (a font package in `node_modules` has them), name it under `code.styles`, delete the
contracts and their copies in `contracts/.base/`, and generate again.

A prop that takes content (`label`, `helperText`, `children`) becomes a text
property in Figma, shown with a sample text made from its name. A prop meant for an
icon or another component gets that text too, until you say what goes in it: make a
contract for the icon first, and name the prop under `code.slots` in
`dsc.config.json`, like `"slots": { "startIcon": "ui.icon" }`. In Figma the icon can
then be switched off and swapped. To draw it as a slot of Figma's own, which takes anything,
write `"open": true` beside the prop's `"kind"` under `bindings.figma` in its contract and sync.
Or leave the prop out with `code.attributes` (below).

A field with both a `value` and a `placeholder` is drawn with its value. To draw it empty, with
its placeholder, name `value` under `code.attributes` (below) before you generate.

A prop the component does not declare itself is not read: `checked` on a checkbox
built on an `<input>`, or a prop that comes from a package the component wraps. To
have one in the set, name it under `code.props` in `dsc.config.json`, like
`"props": ["checked"]`: it is then read on every component that has it.

**Cut the props Figma need not have.** A Figma set has a variant for every
combination of its options. A component with `color`, `radius` and `size` as props
would need thousands. In `dsc.config.json`, name such props under `code.attributes`:

```json
"attributes": ["color", "radius", "asChild", "href"]
```

Props named there are left out of every contract: code keeps them, Figma never sees
them. To leave a prop out of one component and keep it in the others, write the
component's file and a colon before it, as `dsc generate` is given the file:

```json
"attributes": ["href", "src/FormCheck.tsx:children", "src/Card.tsx:bg"]
```

Here `children` stays the label of every other component, and `bg` the color of
every other one. A component with so many combinations that the browser does not get through
them in time gets no contract: its line lists the props that have options, with how
many, and its true/false props. Name some of them here and generate again. To keep a prop out of Figma for one component only, write `"only": "code"` on
that prop in its contract instead: the contract still holds it, and no variant is
made for it. To keep only some of its options out of Figma (thirteen of sixteen
colors), name them: `"only": { "code": ["purple", "cyan"] }`. Also name props that are HTML attributes (`href`, `type`, `inputMode`, `as`):
one with eight options makes `generate` take minutes instead of seconds. After a
change here, delete the contract and its copy in `contracts/.base/`, and generate
again.

**Give a picture component its picture.** A component that shows nothing without
an attribute (an avatar without the address of its picture) is drawn as an empty
frame. Say what the attribute is mounted with, under `code` too:

```json
"samples": { "src": "src/samples/face.png" }
```

The path of a picture file in your project is given as the picture; any other
value is given as text. Every component that has the prop gets it.

**A component that shows no content** (a separator, a spacer) can still get a
`children` text property, because React lets any element take children. Delete that
prop and its text part from the contract; the tool does not bring it back.

## 4. Draw them in Figma (10 minutes)

Bring the Figma window to the front (Figma draws slowly in the background), then:

```bash
npx dsc sync
npx dsc sync --apply
```

The first shows what would be written, with the number of variants of each set;
over a hundred or so, go back to step 3 and cut props. The second writes. Each set is drawn on the
page named in `figma.page`, with a variable for each token it meets. Expect about a
second for each variant. If sync says `Figma cannot follow yet: a set has every
combination of its properties`, go back to step 3 and cut props. If the first says a font
is not one this Figma file can use, name the family to draw instead before
the second: `"figma": { "fonts": { "-apple-system": "Inter" } }`.

If the file already has a variable with a token's name, the layer is bound to it,
whatever it is worth. Where that is not what your token is worth, "Not carried"
says so: `the variable for {muted} is worth #6b7280 there and code's token
#f5f5f5`. The tool changes no variable; change it in Figma, or the token in code.

```bash
npx dsc status
```

says where everything stands: counts of match, differs and can't compare for each
component. Nothing is written by it.

**Now look at each set next to the component in your browser.** "0 differ" says the
two sides agree on everything the tool reads. What stands under "Not carried" and
"Can't compare" is not drawn, or is drawn as Figma starts it. So the report also
compares pictures, once a component's values agree: "Pictures" says how many variants
look the same as the component, and a set that does not is named near the top, under
"Looks different". Nothing is written because of it. Words in a font one side lacks are
left out, and a faint difference passes, so one look of your own is still worth it.
Where a set looks wrong, the reason is nearly always a line under those two.
The run that draws a set says how many such lines it has, right under the line
for the set: `Look at it beside the component: …`.

## 5. Change code (5 minutes)

Change a style of one component: a padding, a color, a corner. If your styles are
built (Tailwind), build first: the tool reads the built stylesheet. Where git
passes over that stylesheet (`dist` in your `.gitignore`) and you forget, the tool
says `was made before ... was last changed. Build the stylesheet again` and reads
no look. Where the built stylesheet is committed, or there is no git, it cannot
tell, and a class with no style in it yet reads as the style being gone. Then:

```bash
npx dsc sync --apply
```

The contract takes the change and Figma is redrawn where it applies.

## 6. Change Figma (10 minutes)

In Figma, change something on every variant of a set: select them all and give them
another corner radius. Then run `npx dsc sync --apply` again. The contract takes
the change, and the tool changes the value in code where it stands in files that only
this component uses: its stylesheet, its own script (a style object, a template), or a
utility class in it. It tries each place first and writes only where a render shows
that nothing else moved. The report then says `now uses 6px in place of --radius-full`
or `now uses px-5 in place of px-4`, with the file and the line. With utility classes,
build your styles before the next run where the report asks for it. A value that comes
from a library or a theme is yours to change: the report has a `By hand` line that says
what. Make that change, sync once more, and everything agrees again.

## What to tell us

- Where you got stuck, and what the tool said at that moment. Copy the report.
- What the drawn sets get wrong next to your real components.
- Everything under "Not carried" that you would need.

## Known rough edges

- Styles are read from what a browser renders, so the tool needs your components to
  render without your app: no data fetching, no router, no required context beyond
  the wrapper.
- A change in Figma to a value that code takes from a library or a theme, and not
  from the component's own files, comes back as a `By hand` line.
- A change in Figma to one variant alone gets a declaration, a rule or a class of its
  own in the component's files, where a render shows that nothing else moves. Where
  something would, the change is yours to make, and the report says what it would have
  moved. For Tailwind, `code.classes` has to be in the setup file. Styles written in a
  script get the line in the object or the template that is for that variant. Where the
  script has none, because it works its sizes or colors out, the change is yours to make.
- A text is drawn with its prop's name as its words. In a small box (the initials of
  an avatar) that is too long, and the set looks different from the component. Give the
  text property real words in Figma, or as the prop's `default` in the contract, and
  sync.
- Two design systems in one Figma file clash on set names and variable names. Use
  one file a system.
- A set that differs after its first draw, with nothing changed by you, is a bug we
  want to hear about.
- A prop that puts another element around the parts, or moves them (an `inline`
  form field), gives parts twice: the ones at rest and the ones the prop brings.
- An icon that one option of a prop brings (a check when it is finished) is drawn
  in the variants that have it, where a class of its own tells it from the
  elements beside it. One icon element that changes its drawing with a prop is
  drawn as the one at rest.
- After an upgrade of the tool that reads more of your code, a contract can
  report a conflict that says the contract and code "have not agreed on it
  before": the contract took Figma's value while code had no word. Run
  `npx dsc sync --apply --prefer code` once for that component.
- After an upgrade that reads a new field of the look (a text's trim to its
  capitals, `text-box`; a part's turn, `rotate`), status says `values only in
  code and Figma; sync adds them to the contract` for every component. `npx dsc
  sync --apply` records them once, and changes neither your code nor the set.
- A part that is turned (a tick or a chevron made of a box with two borders) is
  drawn turned where it is out of the layout (`position: absolute`), and in a row
  or a column where it is turned by 180 degrees, or is a square turned by 90. Its `top`
  and `left` in the contract are those it has before the turn, about its
  middle, with its margin in them, so they can read other numbers than your
  stylesheet has. A part scaled to nothing (`scale(0)`) is hidden in the set,
  and so is one moved wholly out of a box that clips it (the fill of a switch
  that is off). Any other scale is listed under "Not carried".
- A part that stays in its row and is moved from its place there (the knob of a
  switch moved by `translate`, or by `top` on `position: relative`) is drawn
  where it stands before the move. The move is listed under "Not carried", not
  in the first lines: look at such a set before you trust its count.
- A library that gives every component a prop for each CSS property and
  declares them in your project (Panda's `styled-system`) gets a line under
  "Not carried" for each, several hundred a component. What matters there are
  the lines that start with a part's name (`root:`) or name a prop of your
  own.
- A token with a dot in its name (`--space-0\.5`) is the variable `space-0_5` in
  Figma. Its code syntax there keeps the dot, without the backslash.
- A reversed row (`flex-direction: row-reverse`) is a row in the set, with its
  layers in the order they stand in. A set drawn before this build has frames
  with no auto layout there, and they stay that way. To draw it again: delete
  the set in Figma, delete its contract and the copy of it in `contracts/.base/`
  (what you wrote into the contract by hand goes with it), then `dsc generate`
  for the component and `dsc sync --apply`.
- A part that is `position: absolute` with no `top`, `left`, `right` or
  `bottom` gets the `top` and `left` the browser laid it out at, in pixels: the
  contract then has numbers your stylesheet does not.
- A text prop shows the words under its `default` in the contract: the prop's
  name, where code states none. Where the name does not fit (the initials in an
  avatar), write other words there and sync: your component is then shown with
  your words too. That matters where code picks a look by what the words are
  (larger letters for two initials than for a name, a circle around one letter):
  until you write words of your own, such a look is read with a long sample
  text. The words hold for every variant of the set.
- A text that may be left out (`hint?: string`, or `hint = ''`), where your
  component then leaves its element out, is two properties in the set: the
  words, and `Show hint`, which shows and hides the layer. The set shows every
  such text at first; a designer turns it off on an instance, or you turn it
  off in the set for all. In the contract it is a prop of its own whose name in
  code is `hint?`. Your component gets no such prop: it is whether it is given
  a hint. A contract made before 2026-12-14 has none, and its report says
  `with no words for hint, its default in code, it renders other elements than
  with words`: delete the contract and its copy in `contracts/.base/`, and
  generate again.
- The same line stands in a report where your component shows something else in
  the place of the words it is not given. No property can say that. Name the
  text under `code.attributes` to draw the component without it.
- Where such a text also changes the look of what is around it (an error under
  a field with a red border), the set has that look with the property on or off,
  and "Not carried" says what it changes. Write `"kind": "VARIANT"` under the
  `bindings.figma` of `showError` in the contract to draw both.
- A prop your component looks different without than with any of its options
  (`status?: "warning" | "error"`, where no status is a look of its own) gets a
  line in the report's first lines too (`left out, status looks like none of its
  options`). A contract has no word for a prop that is left out, so the set
  rests at the prop's first option: every variant has a warning's color. Name
  the prop under `code.attributes` to draw the component without it, delete the
  contract and its copy in `contracts/.base/`, and generate again. Where another
  component needs the same prop, name it for the one alone
  (`"src/Card.tsx:bg"`).
- A true/false prop that changes more than whether one part shows (a card
  that, while it loads, has a skeleton in place of its text) is listed under
  "Not carried" with what it changes, and with `to carry what it changes, make
  it a variant in the contract`. Change `"kind": "BOOLEAN"` to `"kind":
  "VARIANT"` under that prop's `bindings.figma` in the contract and sync: the
  set gets twice its variants, the part the prop shows is drawn in the half
  that has the prop on, and a text your component leaves out there is hidden.
- A part that is one drawing at rest and another with a prop on (a check, and a
  bar where a checkbox is indeterminate) has a drawing for each in a new
  contract. A contract made before that shows it once as a conflict (`code has
  another drawing`): `dsc sync --apply --prefer code` settles it and draws them.
- A font weight the font does not have in Figma (`Menlo has no style for weight
  300`) keeps a set at "differs" after every sync, with the same line again.
  Where the family is one you named in `figma.fonts`, name one Figma has at
  that weight instead: Arimo stands for Arial at every weight from 400 to 700.
- A text that fills the height of its row is drawn as high as its words, and a
  part out of the layout that is held to the middle or to one side has a fixed
  size: neither follows its box when you resize the set by hand in Figma.
- A component that is not displayed at all in one of its states is drawn shown
  there; "Not carried" says so.
- A library whose scripts mark hover, press and focus with an attribute
  (`[data-hovered]`, `[data-pressed]`, as React Aria does) gets no state until
  its setup file names the attributes (`code.states`, above): its sets are
  drawn at rest, and no line says a state is missing. A class a script adds,
  or what it draws on a press, is not seen.
- A component that shows something else when it is given content (a spinner that
  hides behind its children) can come out empty: its report says `the component
  rendered nothing`.
- A font your stylesheets name with no `@font-face` (a licensed family, or an icon
  font from a package) is missing in every render: each report starts with a line
  that says so. Import the package's stylesheet in your wrapper, or write the
  `@font-face` yourself. Where your system has one face for many weights (`font-weight:
  400 800`), copy that declaration rather than one a weight.
- An icon font's glyphs (Material Symbols) are drawn as their ligature words in the
  set, in the family Figma has. Which glyph an option shows is listed under "Not
  carried": look at such a set beside your component.
- A package your components import that you cannot install (an internal one) can be
  stood in for by a small script under `code.plugins` that resolves the import to a
  file of your own.
