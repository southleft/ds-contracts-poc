# DS Contracts: the contract format

**Draft candidate. Format version 1 (`"contract": 1`). Written 2026-12-13.**

This page describes the contract file apart from the tool in this repository. It says
what the file holds, what each field means, how each value is written, and what a
program has to do to read and write it in a way other programs can rely on. The tool
here is one implementation. Where this page and the code in `packages/core/src`
disagree, that is a fault in this page: open an issue.

This is a draft. Nothing in it is frozen. The parts most likely to change are listed
under "Open in this draft" at the end.

## 1. What a contract is

A design system component lives twice: as a component in code and as a component set
in a design file. A contract is one JSON file that states, in neutral words, what the
two have in common:

- the component's props, their options and their defaults;
- the states it can be in;
- the parts it is made of;
- what each part looks like in every combination of options and states;
- where each side keeps its own copy, and under what names.

A contract holds only what both sides can express. A click handler or a loop is not in
it, so changing one changes nothing in the contract.

The format has two sides in this version. The binding keys name them: `code` and
`figma`. A side is read by a **reader** and changed by a **writer**. The contract
stands in the middle.

### Words used on this page

| Word | Meaning |
|---|---|
| side | One of the places a component lives: `code` or `figma`. |
| prop | A named input of the component that both sides can show: a choice of options, true/false, or text. |
| option | One value an enum prop can take. |
| state | One of `hover`, `active`, `focus-visible`, `disabled`. The resting state is called `default`. |
| combination | One option for every enum prop, and `true` or `false` for every true/false prop drawn as a variant. |
| part | A named piece of the component: a box, a text or a drawing. |
| field | One style property of a part, such as `gap` or `color`. |
| the look | Every field of every part in every combination and state. |
| token | A named design value, written `{name}`. |
| at rest | The value a field has when nothing is there, such as `0px` for a padding. |
| fact | An address and a value: the unit that is compared and merged. |
| last agreed copy | A record, kept beside the contract, of what the sides last agreed on. |

"Must" on this page states a requirement for a conforming program. "May" states a
freedom.

## 2. The file

- One contract per component, in a file named `<stem>.contract.json`.
- The stem is the component's name in lower case ASCII letters and digits, with a dash
  between its words: `IconButton` gives `icon-button`. A name with no ASCII letter or
  digit gives no stem and cannot have a contract.
- Two contracts whose file names differ only in case are one file on some systems. A
  writer must refuse to make the second.
- The content is JSON, encoded as UTF-8, ending in one line break.
- A key this page does not define, at any level, is the author's own (an owner, a
  note). A reader must accept it and a writer must keep it.

A shortened contract:

```json
{
  "contract": 1,
  "id": "ui.button",
  "name": "Button",
  "bindings": {
    "figma": { "fileKey": "…", "nodeId": "12:34" },
    "code": { "file": "src/Button/Button.tsx", "export": "Button" }
  },
  "props": [
    { "name": "variant", "type": { "enum": ["primary", "secondary", "ghost"] }, "default": "primary",
      "bindings": { "figma": { "kind": "VARIANT", "property": "Variant" }, "code": { "prop": "variant" } } },
    { "name": "children", "type": "text", "default": "Children",
      "bindings": { "figma": { "kind": "TEXT", "property": "Children" }, "code": { "prop": "children" } } }
  ],
  "states": ["hover", "active", "disabled"],
  "anatomy": {
    "root": {
      "styles": { "flex-direction": "row", "gap": "{space-2}", "padding-top": "{space-2}",
                  "background-color": "{color-action-primary-bg}", "width": "hug", "height": "hug" },
      "parts": {
        "children": {
          "text": { "prop": "children" },
          "styles": { "color": "{color-action-primary-fg}", "font-size": "{font-size-sm}" },
          "bindings": { "code": { "selector": "span" } }
        }
      }
    }
  },
  "when": [
    { "if": { "variant": "primary", "state": "hover" },
      "set": { "root": { "background-color": "{color-action-primary-bg-hover}" } } }
  ]
}
```

## 3. Top-level fields

| Key | Required | Value |
|---|---|---|
| `contract` | yes | The number `1`: the format version. |
| `id` | yes | A non-empty string that names the component among all contracts of a system. By convention `<prefix>.<stem>`. Two contracts of one system must not share an id. |
| `name` | yes | A non-empty string: the component's name. It is neutral. Each side keeps its own names under `bindings`. |
| `description` | no | Free text. |
| `bindings` | yes | An object. Where each side keeps the component. See below. It may be empty. |
| `props` | yes | A list of props. It may be empty. |
| `states` | yes | A list of states, each one of `hover`, `active`, `focus-visible`, `disabled`, none twice. It may be empty. |
| `reach` | no | A whole number, 1 or more. How far the contract reaches. See section 6. |
| `anatomy` | no | An object with one key, `root`: the parts. See section 7. |
| `when` | no | A list of rules: where the look changes. See section 10. |

### `bindings`

| Key | Value |
|---|---|
| `bindings.code` | `{ "file": …, "export": … }`. The component's file, as a path inside the system's folder, and the name it is exported under. Both are needed when the key is there. Left out: the contract names no component in code. |
| `bindings.figma.fileKey` | The design file the set is in. |
| `bindings.figma.nodeId` | The component set's id in that file. Left out: the contract is paired with no set. |
| `bindings.figma.stateProperty` | The name of the set's state property, where it is not the system's declared one. |
| `bindings.figma.stateDefault` | The label of the state property's resting option, where it is not the system's declared one. |
| `bindings.figma.states` | An object from a state to its label in the set, for each state whose label is not the one the system's naming rule gives. |

A contract is paired with a set by its node id and by nothing else. A program must
never pair a contract with a set because the two have the same name. Two contracts
must not name the same node: a program that writes refuses both.

## 4. Props

Each entry of `props` is an object.

| Key | Required | Value |
|---|---|---|
| `name` | yes | A non-empty string, used once in the contract. The neutral name. |
| `type` | yes | `"boolean"`, `"text"`, `{ "enum": [...] }` with at least one option, or `{ "slot": "ui.icon" }`. Each option is a non-empty string, listed once, with no line break or other control character in it. A slot names another contract by its `id`. |
| `default` | no | For an enum, one of its options. For true/false and for a slot, `true` or `false`. For text, a string: the words the prop is shown with. |
| `only` | no | Keeps the prop, or some of its options, on one side. See below. |
| `visual` | no | `true` or `false`. `false` marks a prop that shows nothing (an `aria-label`). It is a note for a person. It changes no comparison. |
| `description` | no | Free text. |
| `bindings.code.prop` | no | The prop's name in code. Left out: the contract's name. With `?` after a text prop's name: whether that text is given. See below. |
| `bindings.figma.kind` | no | `VARIANT` for an enum, `TEXT` for text, and `BOOLEAN` or `VARIANT` for true/false and for a slot. |
| `bindings.figma.property` | no | The property's name in the set. Left out: the name the system's naming rule gives. |
| `bindings.figma.values` | no | For an enum only. An object from an option to its label in the set, for each option whose label is not the one the naming rule gives. No label is used for two options. |
| `bindings.figma.open` | no | For a slot only: `true` draws it as a slot of Figma's own, which takes anything, in place of an instance swap. |
| `bindings.figma.swap` | no | For a slot only. The name of the instance swap in the set. Left out: the name the naming rule gives the prop's name with `Swap` after it. |

**The option a prop rests at** is its default where that is one of its options, and
its first option otherwise. A true/false prop rests at its default, and at `false`
where none is stated.

**A true/false prop drawn as a variant.** A true/false prop is a true/false property
in the set. With `"bindings": { "figma": { "kind": "VARIANT" } }` it is a variant
property with two options instead. Such a prop takes part in the combinations, and a
rule can name it: `"if": { "fullWidth": "true" }`. Use it where switching the prop
changes the look.

**A slot** is a prop that takes a component, such as an icon. `{ "slot": "ui.icon" }` names
the contract it is shown with. Everywhere a true/false prop is asked for, a slot will do:
it is true where something is in it and false where nothing is. In the set it is a
true/false property that shows the layer, and an instance swap on that layer. Which
component is swapped in where the component is used is no fact of the contract.

**Whether a text is given.** A true/false prop whose `bindings.code.prop` is the name of a text
prop in code with `?` after it (`hint?`) says whether the component is given that text. It is no
prop of the component's. True, code is given the words; false, the text is left out. What it shows
at first is the contract's and Figma's to say, and so are the words: no default of code's is held
against either. It takes the type `"boolean"`, and the text prop it names must be in the contract.

```json
{ "name": "hint", "type": "text", "default": "Hint" },
{ "name": "showHint", "type": "boolean", "default": true, "bindings": { "code": { "prop": "hint?" } } }
```

**A prop named `state`** takes no part in the look: rules use that word for the state. A prop
that is called `state` in code is called `stateProp` in a contract the tool writes, with its
name in code in its bindings.

### `only`: a prop kept on one side

- `"only": "code"` or `"only": "figma"` says the prop is that side's alone. The other
  side is never given it and has no name for it.
- `"only": { "code": ["purple", "cyan"], "figma": ["brand"] }` keeps options on a
  side. It is allowed on an enum only. Each option named must be an option of the
  prop, must be named on one side only, and must not be the option the prop rests at:
  both sides need that one.

A side that lacks a prop shows the look with the prop at rest. The look is then laid
out over each side's own combinations, never over the product of the two. A rule whose
`if` names something kept in code together with something kept in Figma holds in no
combination, and makes the contract invalid.

`only` is a person's statement. A program must not write it on its own.

## 5. States

The list is closed: `hover`, `active`, `focus-visible`, `disabled`. The resting state
is not listed. It is written `default` where a rule or an address needs a word for it.

In the set, the states are one variant property whose resting option stands for
`default`. In code, `disabled` is a prop, and the other three are what the component
shows under the pointer, under a press and under keyboard focus.

A state is listed in a contract only where it changes something the look carries.

## 6. Combinations and reach

A **combination** gives one option to every enum prop and `true` or `false` to every
true/false prop drawn as a variant. The look is stated for each combination in each
state: the resting state and every state the contract lists.

A combination is written as text this way: each prop as `name=option`, the props
sorted by name, joined by commas. With no such prop it is `-`.

```
size=sm,variant=primary
```

A `%`, a `,` or an `=` inside a name or an option is written as `%` and its two hex
digits (`%25`, `%2C`, `%3D`).

**`reach`.** A component with many props has more combinations than anyone can read or
draw. `"reach": 2` says the contract holds the combinations in which at most two props
are away from rest, each in every state. The others are not in the contract: a
conforming program must not read, compare, draw or fill in anything there. Left out,
the contract holds every combination.

A prop is away from rest when it is at another option than the one it rests at. The
steps are counted in what code has: an option that only Figma has (`only`) is no step.

## 7. Parts

`anatomy.root` is the component's own element in code and its own layer in a variant.
A part may hold more parts under `parts`, by name, and each of those may hold parts of
its own.

A part's name is letters, digits, `_` and `-`, and it is used once in the whole
contract. The root's name is `root`.

| Key | Value |
|---|---|
| `text` | Makes the part a **text**. Either `{ "prop": "children" }`, naming a text prop of the contract that fills it, or a non-empty string: the words it always shows. A text has no parts. |
| `svg` | Makes the part a **drawing**: the markup of one `svg` element that stands on its own. A drawing has no parts and no `text`. |
| `component` | Makes the part a **component**: the `id` of another contract, which the part is an instance of. It has no parts, no `text` and no `svg`. Not allowed on the root, and not this contract's own `id`. |
| `texts` | On a component only: an object from the name of a text prop of the other contract to what it says: `{ "prop": "actionLabel" }`, naming a text prop of this contract, or the words. |
| `slot` | On a component only: the name of the prop of this contract the component is given through, whose type is a slot with the same contract. Left out: this component always has it. |
| (none of `text`, `svg`, `component`) | The part is a **box**. |
| `visible` | `{ "prop": "dismissible" }`, naming a true/false prop of the contract: the part is shown where the prop is true. With `"always": { "type": ["badge"] }` beside it, naming one enum prop and options of it (or a true/false prop that the component set has variants for, with `"true"` or `"false"`), the part is also shown in those options whatever the true/false prop says. Left out: always shown. |
| `only` | `"code"` or `"figma"`: the part, and every part under it, is on that side alone. The other side is not asked about it and is not given it. The contract still holds its look. Not allowed on the root. A person's statement; a program must not write it on its own. |
| `styles` | An object from a field to its value: what the part looks like to start with. |
| `bindings.code.selector` | Where the part's element is under its parent part's element. One step to a child. See below. |
| `bindings.figma.layer` | The layer's name under the parent part's layer. Left out: the part's name. With a `/` in it, it is a path down from that layer, unless a layer there has the whole name, slashes and all. |
| `parts` | More parts, on a box only. |

**A selector step** is one of:

- a tag, a class, or both, with any number of classes: `span`, `.icon`, `span.icon`;
- any of those with a place among elements of its tag: `span:nth-of-type(2)`;
- `::before` or `::after`: what a stylesheet puts before or after the element's
  content;
- `::placeholder`: the words a field shows while it is empty;
- a mark of the form `[data-scope="Name"][data-part="part"]`.

The first child that fits is the part's element. A text with no selector is its parent
part's own text. A drawing with no selector is its parent's own element.

## 8. The look's fields

A field is carried by a kind of part. A contract that gives a part a field its kind
does not carry is invalid. Field names are CSS property names where CSS has one.

### A box carries

| Field | Value | At rest |
|---|---|---|
| `flex-direction` | `row` or `column` | none |
| `justify-content` | `flex-start`, `center`, `flex-end`, `space-between`, `space-around`, `space-evenly` | none |
| `align-items` | `flex-start`, `center`, `flex-end`, `baseline` | none |
| `gap` | a length, which may be below zero, or a token | `0px` |
| `flex-wrap` | `nowrap`, `wrap`: whether the items of a row go on to a next line | `nowrap` |
| `row-gap` | a length or a token: the room between two lines of a row that wraps, or two rows of a grid | `0px` |
| `grid-template-columns` | `none`, or the columns of a grid, with a space between them, each a number of shares (`1fr`), `auto` or a length. Its items fill its cells in their order, a row at a time | `none` |
| `z-order` | `auto`, or the names of all the box's parts, each once, with a space between them, in the order they are drawn, bottom first | `auto` |
| `padding-top`, `padding-right`, `padding-bottom`, `padding-left` | a length or a token | `0px` |
| `width`, `height` | `hug`, `fill`, a length or a token. A length is the whole box, with its paddings and borders. | none |
| `min-width`, `min-height` | a length or a token | `0px` |
| `max-width`, `max-height` | `none`, a length or a token | `none` |
| `shown-width` | `none`, a length or a token: the width a component that fills is shown at. On the root only, and only where the root's `width` is `fill`. | `none` |
| `top`, `right`, `bottom`, `left` | `auto`, a length, which may be below zero, or a token. `top` and `left` can also be `center`. | `auto` |
| `background-color` | a color or a token | `transparent` |
| `background-image` | `none` or a list of backgrounds. Never a token. | `none` |
| `border-top-width`, `border-right-width`, `border-bottom-width`, `border-left-width` | a length or a token | `0px` |
| `border-color` | a color or a token | `transparent` |
| `border-top-color`, `border-right-color`, `border-bottom-color`, `border-left-color` | `auto` (the border's color), a color or a token | `auto` |
| `border-style` | `solid`, `dashed` or `dotted` | `solid` |
| `border-top-left-radius`, `border-top-right-radius`, `border-bottom-right-radius`, `border-bottom-left-radius` | a length or a token | `0px` |
| `outline-width` | a length or a token | `0px` |
| `outline-color` | a color or a token | `transparent` |
| `outline-offset` | a length, which may be below zero, or a token | `0px` |
| `overflow` | `visible` or `hidden` | `visible` |
| `box-shadow` | `none` or a list of shadows. The color of one can be a token, and so can each of its lengths; the whole value cannot. | `none` |
| `opacity` | a number from 0 to 1, or a token | `1` |
| `rotate` | degrees clockwise, such as `45deg`. Never a token. | `0deg` |
| `display` | `shown` or `none` | `shown` |

### A text carries

| Field | Value | At rest |
|---|---|---|
| `color` | a color or a token | none |
| `font-family` | the first family name, or a token | none |
| `font-size` | a length or a token | none |
| `font-weight` | a whole number from 1 to 9999, or a token | none |
| `font-style` | `normal` or `italic` | `normal` |
| `line-height` | `normal`, a length or a token | none |
| `letter-spacing` | a length, which may be below zero, or a token | `0px` |
| `text-transform` | `none`, `uppercase`, `lowercase`, `capitalize` | `none` |
| `text-decoration-line` | `none`, `underline`, `line-through` | `none` |
| `text-align` | `left`, `center`, `right`, `justify` | none |
| `line-clamp` | `none`, or the number of lines after which the text is cut off with an ellipsis | `none` |
| `text-box` | `normal`, or `cap alphabetic`: the text's box is cut to the height of its capitals | `normal` |
| `width`, `height` | as for a box | none |
| `top`, `right`, `bottom`, `left` | as for a box | `auto` |
| `opacity` | as for a box | `1` |
| `display` | as for a box | `shown` |

### A drawing carries

| Field | Value | At rest |
|---|---|---|
| `color` | a color or a token: the text color at the drawing, which its shapes that say `currentColor` take | none |
| `drawing` | `auto`: the part's own markup. Or the markup of another `svg` element: the drawing the part is in the combinations a rule names | `auto` |
| `width`, `height` | as for a box | none |
| `top`, `right`, `bottom`, `left` | as for a box | `auto` |
| `opacity` | as for a box | `1` |
| `rotate` | as for a box | `0deg` |
| `display` | as for a box | `shown` |

### A component carries

| Field | Value | At rest |
|---|---|---|
| `prop:<name>` | an option of that enum prop of the other contract, or `true` or `false` for a true/false prop. For a slot of it: `false` for nothing, `true` for the component the slot is shown with, or the `id` of another contract, whose component is in it. A rule can change one only where the part's own `styles` have it. | none |
| `state` | `default`, or one of the other contract's states | `default` |
| `color` | `own`, a color or a token. Only where the other contract has a drawing that takes the text color (`currentColor`), and the part's own `styles` say it: the color around the component. `own`: the one the other contract gives that drawing. | always said |
| `width`, `height` | `own`, `hug`, `fill`, a length or a token. `own`: as large as the other contract has its component. | none |
| `top`, `right`, `bottom`, `left` | as for a box | `auto` |
| `display` | as for a box | `shown` |

What the instance looks like is the other contract's, and is not said again.

### What some fields mean

- **`width` and `height`.** `hug`: as large as what is in the part. `fill`: as large as
  the room its box gives it.
- **`top`, `right`, `bottom`, `left`.** All four `auto`: the part is in its box's
  layout. A distance on any side: the part is out of the layout, held that far from
  that side of the part it is in, measured from the inside of the border. `center` on
  `top` or `left` holds the part to the middle along that pair; the other side of the
  pair is then `auto`.
- **`border-color`** is the color most sides that have a line have, the first such on
  a tie, counting from the top around to the right. A side of another color says so in
  its own field.
- **`display: none`** says the part is not displayed and takes no room.
- **`rotate`** is a turn about the part's middle. The sides of a turned part are those
  it has before the turn, and so are its sizes. A part in the layout that is turned by 90
  degrees takes the room it then covers.
- **`z-order: auto`** is the order of the parts in the contract.

## 9. How a value is written

Each value has one written form, so that the same look gives the same text from every
reader. A reader must give values in this form. A value a person writes another way
that means the same is read in the one form.

| Kind | Written as | Also read as |
|---|---|---|
| A length | pixels with at most two decimals: `8px`, `0.5px`, `-4px` | `8.0px` |
| A number | at most two decimals: `0.5`, `1` | `.5` |
| A color | `#rrggbb` in lower case; with alpha `#rrggbb/50%`, the alpha a whole percent; with no alpha at all `transparent` | `#2563EB`, `#abc`, `#2563eb/100%` |
| A token | `{name}`: braces around a name with no brace in it | |
| A word | exactly one of the words the field lists | |

**A shadow list** is `none`, or shadows joined by `, `. Each is `x y blur spread color`
with four lengths and a color or a color token (`0px 1px 2px 0px {shadow-color}`), and
`inset ` in front of an inner one. The name of such a token has no space and no comma. The blur is not
below zero. The first one listed is drawn on top.

```
0px 0px 0px 1px #0f172a/4%, 0px 4px 12px 0px #0f172a/16%
```

**A background list** is `none`, or backgrounds joined by `, `, the top one first. They
lie over `background-color`. Each is one of:

- A gradient along a line: `linear-gradient(160deg, #ffffff/16% 0%, transparent 100%)`.
  First the angle in degrees as CSS counts it, below 360, or a corner the line runs to
  (`to top right`, `to bottom right`, `to bottom left`, `to top left`). Then two or
  more colors, each with its place as a percent from 0 to 100. What a stylesheet places
  outside that is cut at the edge, with the color the gradient has there.
- A gradient around the middle of the box that reaches its corners:
  `radial-gradient(#ffffff/60% 0%, transparent 100%)`. It states no shape, size or
  place.
- A picture: `url(src/Alert/pattern.png#<hash>) repeat`. The hash is the SHA-1 of the
  file's bytes, as 40 hex digits. After it comes `cover`, `contain` or `repeat`, or the
  size the picture is drawn at and the place it stands at, as percents of the box with CSS's
  meaning (`100% 147.49% at 50% 0%`), for one that fills the box in another way. The
  path before the `#` is for a person and for a writer that needs the file. Two sides
  compare a picture by its hash alone. A path must not hold a `#`, a quote or a
  backslash.

## 10. Rules: where the look changes

A part's `styles` say what it looks like to start with. Each entry of `when` changes
that in some combinations.

```json
{ "if": { "size": "sm", "state": "hover" }, "set": { "root": { "padding-top": "{space-1}" } } }
```

- `if` is an object. Each key is an enum prop of the contract with one of its options,
  or a true/false prop drawn as a variant with `"true"` or `"false"`, or `state` with
  `default` or one of the contract's states. The rule holds in a combination and state
  where every entry holds. An empty `if` holds everywhere.
- `set` is an object from a part's name to fields and values. In a rule, a value may
  also be `null`: it says the combination has no value for that field, whatever
  `styles` or an earlier rule gives.
- **Later rules win.** For one field of one part in one combination and state, the
  value is that of the last rule that holds there and sets the field. Where no rule
  does, it is the value in the part's `styles`.

A program that has to put a value into the rules must change as little as it can: edit
a value in place where that is enough, and otherwise add one rule with the least
specific `if` that fits. It must not tidy or fold a person's rules.

## 11. Tokens

A token is written `{name}`. The name is the design value's name as code has it. In
CSS that is the custom property's name without its two dashes: `--space-2` is
`{space-2}`.

- **In code**, a field has a token's name only where the value comes from that custom
  property and from nothing else. A value that merely equals a token's value, or is
  computed from one, is a plain value.
- **In the design file**, a variable stands for a token. Which token it stands for is
  declared: by the variable itself where it names the custom property, or by the
  system's setup, or by its own name with `-` for each `/`.
- **Tokens are never guessed.** A program must not turn a plain value into a token
  because the two are equal.

Some fields never are a token: `background-image`, `box-shadow` (only a color or a length in it can be), `rotate`, and every
field whose value is one of a list of words.

## 12. What is left unsaid

A contract is meant to be read and edited by a person. A field whose value is its
resting value is therefore left out of a part's `styles`. The tables in section 8 give
each field's resting value. A field with none there is always written.

- **In `styles`**, a field at rest is left out.
- **In a rule**, a field at rest is still written: a rule that sets a resting value
  over something else has to say it.

What a field that is left out means depends on what the sides have agreed on:

- Where the last agreed copy holds the field for that part, leaving it out says **"at
  rest"**.
- Where it has never held it, the field has **no value yet**, and the sides fill it.
  This is the case for a contract written by hand, a part added by hand, and a field
  that joined the format after the contract was written.

So taking a line out of `styles` says "nothing there" for anything the sides have
agreed on. The reason for the second case: a field that joins the format later must
not make every older contract claim the resting value for something nobody has looked
at.

For this to work, a conforming tool must keep a last agreed copy for each contract,
and that copy must spell every resting value out. It is how "agreed at rest" is told
from "never held". The form of that copy is the tool's own business. This repository's
tool keeps it in `contracts/.base/`, and it belongs with the contracts in version
control.

A contract that spells resting values out is valid and means the same.

## 13. Facts: what is compared

Both sides and the contract are read into one flat list of facts. A fact is an address
and a value. Comparing and merging work on this list and on nothing else.

| Address | Value | Who has it |
|---|---|---|
| `props/<prop>/type` | `enum`, `boolean` or `text` | contract, code, Figma |
| `props/<prop>/options/<option>` | `true` | contract, code, Figma |
| `props/<prop>/default` | the default | contract, code, Figma |
| `props/<prop>/code/prop` | the prop's name in code | contract, code |
| `props/<prop>/figma/label` | the property's name in the set | contract, Figma |
| `props/<prop>/figma/kind` | for a true/false prop: `BOOLEAN` or `VARIANT` | contract, Figma |
| `props/<prop>/figma/values/<option>` | the option's label in the set | contract, Figma |
| `states/<state>` | `true` | contract, code, Figma |
| `states/figma/label`, `states/figma/default`, `states/figma/values/<state>` | the set's names for the state property, its resting option and each state | contract, Figma |
| `look/<combination>/<state>/<part>/<field>` | a token or a plain value | contract, code, Figma |

A `/` inside a name in an address is written `%2F`, and a `%` as `%25`.

```
look/size=sm,variant=primary/hover/root/background-color     {color-action-primary-bg-hover}
```

A prop or an option kept on one side (`only`) is a fact of the contract and of that
side alone. A part kept on one side gives the other side no facts.

Each fact a side takes part in has one of three results:

- **match**: the side and the contract say the same.
- **differs**: they say different things.
- **can't compare**: the side cannot say this fact as one plain value. The reason is
  given.

Besides the facts, a reader names what it saw and the format does not carry: **not
carried**. A reader must never drop something it saw without a line. "No differences"
therefore never means "the same picture": what is not carried and what could not be
compared is not in that count.

## 14. What a conforming program must do

### Any reader, writer or merge

1. **Deterministic.** The same input gives the same output, byte for byte. No step may
   depend on a model, on chance, on the time, or on the order a system lists files in.
2. **Declared, never guessed.** What a program needs to know about a design system (its
   naming rule, its state property's name, which variable stands for which token, the
   prop that disables) is declared in the contract or in the system's setup. A program
   must not carry knowledge of any one design system or component, and must not pair,
   rename or tokenize by likeness.
3. **Nothing skipped without a line.** What a side has that the format does not carry
   is named as not carried. What cannot be read as one plain value is named as can't
   compare, with the reason.

### A reader

4. Gives every fact in the written form of section 9.
5. Reads a side as it is, over the combinations the contract holds (section 6) and that
   the side shows (`only`), and reads nothing beyond them.
6. Gives a token only under the rules of section 11.

### A writer of a side

7. Changes nothing but what it was asked to change.
8. Reads back what it wrote. A value counts as written only once the side reads back
   that value.
9. Writes nothing to a side for a part or a prop the contract keeps on the other side.

### A merge

10. **A contract is never regenerated.** Changes are merged in fact by fact. Everything
    a person wrote that the program does not know is kept.
11. Decides each fact against the last agreed copy:
    - one side changed since then: that side has news, and the others follow;
    - two sides changed it the same way: the third follows;
    - two sides changed it differently: a conflict. It is reported, and nothing is
      written for it until the sides agree or a person names the side that wins.
12. Removes nothing from any side without a person's word.
13. Moves a fact in the last agreed copy only when every side that can read the fact
    reads back the same value.
14. Treats a first pairing as agreeing on nothing: what one side lacks is added,
    nothing is deleted, and different values are conflicts.
15. Writes `only` and changes `reach` only on a person's word. One exception for
    `reach`: a program may write it once, in a new contract whose combinations are more
    than it can read, as the largest reach it can read.

### A writer of the contract file

16. Refuses a contract that is not valid (section 15), and writes none that is not.
17. Writes the file in the form of section 16, so that reading a file it wrote and
    writing it again gives the same bytes.
18. Never writes a new contract over a file that is there.

## 15. When a contract is invalid

A reader must refuse a contract, naming every problem with its place, when any of
these holds:

- It is not a JSON object, `contract` is not `1`, or `id` or `name` is not a non-empty
  string.
- `bindings` is not an object, or `bindings.code` is there without both `file` and
  `export`.
- `states` is not a list, names something outside the four, or names a state twice.
- `reach` is there and is not a whole number of 1 or more.
- A prop has no name, a name used twice, a type outside the four, an enum with no
  option, with an empty option, with an option twice or with a control character in
  one, a default that does not fit its type, an `only` that breaks section 4, or a
  binding that breaks the table in section 4.
- `anatomy` is there and has no `root`.
- A part's name is not a name or is used twice; its `component`, `slot`, `texts`, `text`, `svg`,
  `visible` or `only` breaks section 7; it has parts and is not a box; its selector is not one step.
- A field is given to a part whose kind does not carry it, or its value does not fit
  the field (sections 8 and 9).
- A `z-order` other than `auto` does not name every part of its box exactly once.
- `shown-width` is said on a part other than the root, or in a combination where the
  root's `width` is not `fill`.
- A rule has no `if` or no `set`; its `if` names something that is not an enum prop, a
  true/false prop drawn as a variant, or `state`, or names an option or a state the
  contract does not have; its `set` names a part the contract does not have; or it
  holds in no combination (section 4).

## 16. The written form of the file

- JSON with two spaces of indentation and one line break at the end.
- An object or a list is on one line when everything in it is on one line and the
  line, with its indentation and its key and without a comma after it, is at most 100
  characters long. On one line an object is `{ "key": value, "key": value }` and a list
  `[value, value]`; an empty one is `{}` or `[]`.
- The contract itself and the values of `anatomy`, `parts`, `styles`, `props`, `when`
  and `set` always have a line for each entry. A change to one field, part, prop or
  rule is then a change to one line.
- Keys are written in a fixed order, and keys this page does not define come after
  them, sorted:
  - the contract: `contract`, `id`, `name`, `description`, `bindings`, `props`,
    `states`, `reach`, `anatomy`, `when`;
  - any `bindings`: `figma`, then `code`;
  - a prop: `name`, `type`, `default`, `only`, `visual`, `description`, `bindings`;
  - a part: `only`, `component`, `slot`, `texts`, `text`, `svg`, `visible`, `styles`, `bindings`,
    `parts`;
  - a rule: `if`, then `set`. In `if`, the props in the order the contract lists them,
    then `state`. In `set`, the parts in the order of the anatomy.
  - `styles`, and each part in a `set`: the fields in the order section 8 lists them
    for the part's kind.
- `states` is written in the order `hover`, `active`, `focus-visible`, `disabled`.
- A field at rest is left out of `styles` (section 12).

## 17. Open in this draft

These are known gaps or unsettled points of the format. They are listed so that nobody
takes the draft for more than it is.

- **Two sides.** The binding keys are `code` and `figma`, and the words for kinds of
  property (`VARIANT`, `BOOLEAN`, `TEXT`) are one design tool's. A third side, or
  another design tool, has no place yet.
- **The states are a closed list of four.** A state such as `selected`, `checked` or
  `read-only` has no word. Neither has a state kept on one side.
- **A prop that is left out** has no word. A component that looks different without a
  prop than with any of its options cannot say so.
- **Other properties.** A prop that takes a number, a list or an object is not carried. A
  slot is shown with one component: which others may go in it has no word.
- **Layout.** A grid item that spans cells, and a part moved or scaled in its place have
  no fields. (An implementation may read some of them as a row, a column or a place the
  format does have.)
- **Tokens with modes.** A contract names tokens and holds no value of one, in any mode.
  A system's setup says which modes there are. (The implementation here compares each
  token's value in each of them.)
- **Motion.** Transitions and animations are not carried.
- **Leaving a resting value unsaid** (section 12) is how the implementation here works
  today. It is not yet settled as part of the format.
- **The last agreed copy** has no specified form, though section 12 depends on it.
- **Limits of size.** The implementation here compares at most 6,000 combinations of
  options and states for one component. That number belongs to the tool. The format
  sets none.
