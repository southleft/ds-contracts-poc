# DS Contracts: design

Approved by the owner on 2026-12-05. Stage 1 (the interface loop) is built, and the owner
accepted it on 2026-12-05 after its demo. Stage 2 (the look loop) is built, and the owner
accepted it on 2026-12-06. Stage 3 (the rest of the look, and the Figma-first half) is
built and in `main`. The owner handed its evaluation to the agents (0051), and by the
agent's evaluation of 2026-12-08 it checks out. Every stage has run against Figma on the
fixture only: one file and four small components. That shows the loop runs there. It is
not proof for any other system.

## What it is for

A design system lives twice: as React components and as Figma component sets. They drift.
This project puts a neutral contract file between the two. Change the contract, the code
or the Figma component, run one command, and the other two follow, for everything both
sides can express. Things only code can express (an `onClick`, a loop) are not in the
contract, so changing them triggers nothing.

## The six scenarios (the acceptance list)

1. Edit the contract, run the command: the Figma component and the React component update.
2. Change React in a way Figma can express: the contract updates, then Figma.
3. Change React in a way Figma cannot express: nothing happens.
4. Change Figma (add or change a property, delete a state): the contract updates, then
   the code that needs to change.
5. A component exists on one side only: generate its contract, then create the other side.
6. Batch: many components at once, in either direction.

Stage 1 covers 1 to 4 and the React-first half of 5 and 6 for the interface: props,
options, defaults and states. Stage 2 adds the look to the same scenarios, with one
difference between the sides. Figma is drawn and changed by the tool. A style change that
code needs is told to a person, line by line, until code shows it. Stage 3 adds the
Figma-first half of 5 and 6: a contract from a set alone (`generate --from figma`, 0035),
and a React component with its stylesheet for a contract that names none, where the setup
file says how (0039 to 0042). It also edits code's styles in one case: one value for
another in a file that is the component's own, where a render proves it (0037 for
a token, 0088 for a plain value, 0173 for where a value can stand).

## Decisions the owner has made

| Decision | Date |
|---|---|
| The contract covers everything Figma can represent: properties, variants, states, parts, and what each variant looks like. | 2026-12-05 |
| Non-visual props found in code (for example `aria-label`) become Figma properties too. | 2026-12-05 |
| In sync means the facts match. Each fact is `match`, `differs` or `can't compare`. No image checks. | 2026-12-05 |
| Once the facts agree, pictures of the variants are compared too, and a set that looks different is named. It is no fact, and nothing is written because of it: [decisions/0162](decisions/0162-pictures-beside-the-facts.md). | 2026-12-13 |
| The first loop is proven on a small fixture built in this repo. A real system follows as a labeled reading. | 2026-12-05 |
| Deterministic. No AI model in reading, comparing or writing. Same input, same bytes out. | 2026-12-05 |
| The vocabulary, version 1: [decisions/0001](decisions/0001-vocabulary-v1.md). | 2026-12-05 |
| Stage 1 is accepted. | 2026-12-05 |
| The next stage is the look loop: the tool reads the look in React, draws it into the Figma sets, and keeps both sides compared and in sync, for a small set of style properties first. This replaces the plan's split, in which drawing in Figma waited for Stage 3. The 7,000-line cap stays. | 2026-12-05 |
| A token with no Figma variable: the dry run lists it, and `--apply` creates the variable with the value React resolves to and binds the layer to it. The tool never renames or deletes variables, and it does not keep token values in step. | 2026-12-05 |
| Stage 2 is accepted. | 2026-12-06 |
| Stage 3's vocabulary: the aim is that a drawn set looks like the rendered component, "nearly, if not fully, identical". The agent picks the fields and their forms and writes each pick down as a record, [decisions/0002](decisions) onward. The owner's words are in each record. | 2026-12-06 |
| A contract can keep a prop on one side, and each side is compared over what it has ([decisions/0054](decisions/0054-combinations-that-do-not-multiply.md)). The owner's word to "Should I build what record 0054 proposes (a prop kept on one side)?": "Yes, build it". The word in the contract and the rules it was built with are the agent's. | 2026-12-09 |

The rules that keep the project small are in [CLAUDE.md](../CLAUDE.md).

## One shape: facts

Both sides and the contract are read into the same flat list of facts. A fact is an
address and a value. Comparing, merging and planning writes all work on this list.

| Address | Value | Who has it |
|---|---|---|
| `props/<prop>/type` | `enum`, `boolean` or `text` | contract, code, Figma |
| `props/<prop>/options/<option>` | `true` | contract, code, Figma |
| `props/<prop>/default` | the default | contract, code, Figma |
| `props/<prop>/code/prop` | the prop's name in code | contract, code |
| `props/<prop>/figma/label` | the property's name in Figma | contract, Figma |
| `props/<prop>/figma/kind` | for a true/false prop: `BOOLEAN`, or `VARIANT` when it is drawn as a variant property with two options | contract, Figma |
| `props/<prop>/figma/values/<option>` | the option's label in Figma | contract, Figma |
| `states/<state>` | `true` | contract, code, Figma |
| `states/figma/label`, `states/figma/default`, `states/figma/values/<state>` | Figma's names for the state property, its resting option and each state | contract, Figma |
| `look/<combination>/<state>/<part>/<field>` | a token or a plain value | contract, code, Figma |

A look address is one field of one part in one combination. `<combination>` is an option
for every enum prop, and `true` or `false` for every true/false prop that is drawn as a
variant, sorted by prop name (`-` when the component has none). `<state>` is
`default` or one of the component's states.

```
look/size=sm,variant=primary/hover/root/background-color     {color-action-primary-bg-hover}
look/size=sm,variant=primary/default/children/line-height    {line-height-tight}
```

## The contract file

`contracts/<name>.contract.json`: the same facts, folded into a form a person can edit.
JSON only, written the same way every time. This one is shortened:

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
    { "name": "size", "type": { "enum": ["sm", "md", "lg"] }, "default": "md",
      "bindings": { "figma": { "kind": "VARIANT", "property": "Size", "values": { "md": "Medium" } },
                    "code": { "prop": "size" } } },
    { "name": "children", "type": "text", "default": "Children",
      "bindings": { "figma": { "kind": "TEXT", "property": "Children" }, "code": { "prop": "children" } } },
    { "name": "aria-label", "type": "text", "default": "", "visual": false,
      "bindings": { "figma": { "kind": "TEXT", "property": "Aria label" }, "code": { "prop": "aria-label" } } }
  ],
  "states": ["hover", "active", "disabled"],
  "anatomy": {
    "root": {
      "styles": { "flex-direction": "row", "gap": "{space-2}", "padding-top": "{space-2}",
                  "background-color": "{color-action-primary-bg}", "border-top-left-radius": "{radius-md}" },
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
    { "if": { "size": "sm" },
      "set": { "root": { "padding-top": "{space-1}" }, "children": { "line-height": "{line-height-tight}" } } },
    { "if": { "variant": "primary", "state": "hover" },
      "set": { "root": { "background-color": "{color-action-primary-bg-hover}" } } }
  ]
}
```

- **A contract is never regenerated.** Changes are merged in fact by fact. Anything a
  person wrote that the tool does not know (a description, an owner) is kept.
  `generate` never writes a new contract over a file that is there, whatever the case
  of its name: on a Mac and on Windows `Button.contract.json` and
  `button.contract.json` are one file. Names are held against each other without case,
  from code and from Figma, and the refusal names both files. The first write of a new
  contract, and of a last agreed copy that was not there, also fails by itself where a
  file is. A last agreed copy left behind by a contract that was deleted is the tool's
  own file, and is replaced.
- **What is at rest is left unsaid** ([0019](decisions/0019-shorter-contracts.md), not
  confirmed by the owner). Most fields have a resting value, the one they have when
  nothing is there: `auto` for the four sides and `z-order`; `0px` for the gap, the
  paddings, the border widths, the corners, the smallest size, the outline's width and
  distance and the letter spacing; `none` for the largest size, the shadow, the case and
  the decoration; `transparent` for the three colors of a box; `visible` for `overflow`;
  `1` for the opacity. A part's `styles` leave such a value out. A rule still says it.
  The direction, where the items sit, `width`, `height`, `color`, the font fields,
  `line-height` and `text-align` have no resting value and are always written.
- **What a field that is left out means** depends on the last agreed copy. Where that
  copy holds the field for the part, in what code or Figma last agreed to, leaving it
  out says "at rest". Where it never held it, the field has no value yet and the sides
  fill it: a contract written by hand, a part added by hand, a field that joined the
  vocabulary after the contract was written. So taking a line out of `styles` says
  "nothing there" for anything the sides have agreed on. The last agreed copy itself
  always says the resting value, which is how it tells "agreed at rest" from "never
  held".
- **The form of the file.** JSON, two spaces. An object or a list is on one line when
  everything in it is, and the line, with its indentation and its key and without a
  comma after it, is at most 100 characters. `anatomy`, `parts`, `styles`, `props`,
  `when`, `set` and the contract itself always have a line for each entry, so a change
  to one field, part, prop or rule is a change to one line. Reading a file the tool
  wrote and writing it again gives the same bytes.
- **States are a closed list:** hover, active, focus-visible, disabled. In Figma they are
  one variant property (named in the setup file). In code, `disabled` is the prop named in
  the setup file. The other three are read from the rendered look: a state counts when it
  changes something the look carries.
- **A true/false prop** is a true/false property in Figma. With
  `"bindings": { "figma": { "kind": "VARIANT" } }` it is a variant property with the
  options `True` and `False` instead, and then a rule can name it:
  `"if": { "fullWidth": "true" }`
  ([0012](decisions/0012-true-false-props-that-change-the-look.md)).
- **A prop can be kept on one side**
  ([0054](decisions/0054-combinations-that-do-not-multiply.md)). `"only": "code"` or
  `"only": "figma"` on a prop says it is that side's alone: sync never adds it to the
  other side, and it has no name there. `"only": { "code": ["4"], "figma": ["1"] }`
  keeps options on a side. A person writes it; the tool never proposes it. The look is
  then laid out over each side's own combinations, not their product: a side that lacks
  a prop shows the look with the prop at rest (its default, or its first option), so the
  resting option has to be on both sides. A rule that names what is kept in code
  together with what is kept in Figma holds nowhere, and the contract is refused. A
  true/false prop kept in code that changes the look still says so with
  `"bindings": { "figma": { "kind": "VARIANT" } }`, and names nothing in Figma.
- **A contract can say how far it reaches**
  ([0056](decisions/0056-how-far-a-contract-reaches.md)). `"reach": 2` at the top of a
  contract says it holds the combinations in which at most two props are away from rest
  (an option prop at another option, a true/false prop switched), each in every state.
  The others are not in the contract: nothing is read, compared, drawn or filled in
  there, and the report says each run how many it holds. Left out, the contract holds
  every combination. The tool writes it once, for a new contract whose mounts would pass
  the limit: the largest reach that fits. After that only a person changes it. The
  steps are counted in what code has: an option only Figma has (0054) is none, since
  nothing is mounted for it, so a set is held in every combination of what Figma alone
  has. A part that a true/false prop shows is read with that prop on, so where the prop
  is off it is held one prop nearer to rest than the others. The tool makes no set in
  Figma that would have combinations beyond the reach, and adds nothing to one that
  has: a set has every combination of its properties, so the person first keeps in
  code (`only`) what Figma need not have.
- **Each side keeps its own names.** The contract's name is neutral. The Figma label and
  the code prop live under `bindings`. An option's Figma label is only written down when
  it is not the one the naming rule gives.
- **`anatomy` is the parts** and what each looks like to start with. **`when` is where
  the look changes.** Both are described next.

## The look

### Parts

`anatomy.root` is the component's own element, and its own layer in Figma. Under it,
`parts` holds more parts by name, and each can hold parts of its own. A part's name is
used once in a contract, and it is a name: letters, digits, `_` and `-`. It goes into
addresses, selectors and the files the tool writes.

- A part with `text` is a text: a text layer in Figma. `text` is `{ "prop": "children" }`
  when a text prop fills it, or the words themselves when it always shows the same. A text
  has no parts.
- A part with `svg` is a drawing: the markup of an inline SVG, made to stand on its own.
  In Figma it is a frame of vector shapes that the plugin draws with Figma's own SVG
  import, or a layer a designer drew of one color (an instance of an icon, a vector, a
  group), which the tool reads and never writes to
  ([0082](decisions/0082-a-drawing-a-designer-made.md)). A drawing has no parts, and with
  no selector it is its parent's own element: a component that is itself an `svg`.
  ([0010](decisions/0010-icons.md))
- A part with `component` is another component, named by its contract's id: an instance of
  that contract's set in Figma ([0167](decisions/0167-a-component-inside-another.md)). It
  carries which option of the other one it is given (`"prop:variant": "ghost"`), its state,
  its size (`own`: as large as the other contract has it), its place, what its slots hold
  (`"prop:icon": "ui.check"`, [0201](decisions/0201-what-is-in-the-slot-of-one-in-it.md))
  and whether it is displayed. `texts` says what the other one's text props say: a text prop of this
  contract, or the words. It has no parts: what is in it is the other contract's.
  With `slot` it is what a prop of this component is given
  ([0168](decisions/0168-a-prop-that-takes-another-component.md)): `"slot": "startIcon"`.
  Where the other one holds a drawing that takes the text color, the part has a `color`:
  the color around it, or `own`, the one the other contract gives it
  ([0169](decisions/0169-the-color-and-the-size-of-an-icon.md)). In Figma it is an override
  of the shapes' paint. A component that is itself an `svg` has a drawing that fills it, so
  an icon given another size is drawn at that size.
- Any other part is a box: a frame in Figma.
- `visible` is `{ "prop": "dismissible" }`: the true/false prop that shows the part. With `"always": { "type": ["badge"] }` it is also shown in those options, whatever the prop says (0216); a true/false prop drawn as variants is named the same way, `"always": { "insetContent": ["true"] }` (0232). Left
  out, the part is always shown.
- `bindings.code.selector` says where the part's element is under its parent part's
  element. It is one step to a child: `span`, `span.icon`, `.icon` or `span:nth-of-type(2)`.
  The first child that fits is taken. `::before` and `::after` are steps too: what a
  stylesheet puts before or after the element's content
  ([0013](decisions/0013-pseudo-elements.md)). `::placeholder` is one as well: the words a
  field shows while it is empty ([0166](decisions/0166-the-words-a-field-shows.md)). A text
  with no selector is its parent's own text, and in a field that is its value.
- `bindings.figma.layer` is the layer's name under the parent part's layer. Left out, it
  is the part's name. With `/` in it, it is a path down from that layer
  (`"checkbox-container/checkbox"`,
  [0059](decisions/0059-a-layer-named-by-its-path.md)): the part's layer is the one at
  the end, the layers on the way are no parts, and the tool makes no layer at a path.
  Where a layer under the parent part's layer has the whole name, slashes and all (a
  kit's `Icons / check`), the name is that layer and no path.
- `"only": "code"` or `"only": "figma"` on a part keeps it, and every part under it, on
  that side ([0057](decisions/0057-a-part-kept-on-one-side.md)). The other side has no
  word on it and is not given it: no layer is drawn for a part kept in code, and no
  element is looked for, for one kept in Figma. The contract still holds its look, from
  the side that has it. A person writes it; the tool never does. The root is on both.

### Fields

A box carries forty-seven fields, a text nineteen and a drawing nine. Each value is written one way, so the same
look gives the same text on every side. The first fifteen are from Stage 2; each one added
in Stage 3 has a record in [decisions](decisions).

| Field | On | Written as |
|---|---|---|
| `flex-direction` | box | `row` or `column`. A plain block whose children are all blocks is a column ([0009](decisions/0009-block-layout-and-margins.md)), and so is an element in the line that holds blocks, with at most one box in the line between two of them (a label around a text and a switch). A grid whose items stand in one row or one column is that row or column ([0027](decisions/0027-a-grid-of-one-row-or-one-column.md)). A reversed row or column reads `row` or `column`: its parts in the flow stand the other way round in `z-order`, and it packs them at the other end ([0105](decisions/0105-a-reversed-row.md)). |
| `justify-content` | box | `flex-start`, `center`, `flex-end`, `space-between`, `space-around` or `space-evenly` ([0002](decisions/0002-alignment.md)). A box as large as what is in it has no room to share out: with a gap it reads `flex-start`, whatever it states (0171) |
| `align-items` | box | `flex-start`, `center`, `flex-end` or `baseline`. A box whose items stretch reads `flex-start`. |
| `gap` | box | pixels with at most two decimals (`8px`), or a token. The space between items next to each other, whether a gap or margins make it. Where a true/false prop brings the second item, it is the space with that prop on ([0171](decisions/0171-the-room-beside-a-part-a-prop-shows.md)). |
| `flex-wrap`, `row-gap` | box | `nowrap` or `wrap`, and pixels or a token: whether the items of a row go on to a next line, and the room between two lines (or two rows of a grid). `gap` is then the room along the row ([0176](decisions/0176-a-row-that-wraps.md)) |
| `grid-template-columns` | box | `none`, or the columns of a grid with a space between them, each a number of shares (`1fr`), `auto` or pixels. The items fill the cells in their order, a row at a time ([0182](decisions/0182-a-grid-of-rows-and-columns.md)) |
| `padding-top`, `padding-right`, `padding-bottom`, `padding-left` | box | pixels or a token |
| `width`, `height` | box, text, drawing | `hug`, `fill`, pixels or a token. A length is the whole box, with its paddings and borders. A drawing and an image have the size they are laid out at. ([0008](decisions/0008-size.md)) |
| `shown-width` | box | pixels or a token: the width a component that fills is shown at, on both sides. It says something only on the component's own part, and only where its `width` is `fill`; anywhere else the contract is refused. The contract and Figma have it. Code is mounted at it and checked there. ([0050](decisions/0050-a-width-for-a-component-that-fills.md)) |
| `min-width`, `min-height` | box | pixels or a token; `0px` for none |
| `max-width`, `max-height` | box | pixels or a token; `none` for none |
| `z-order` | box | the order its parts are drawn in, bottom first: `auto` for the order of the parts in the contract, or the names of all its parts in another order, with a space between them (`div actionLabel before button`). In Figma it is the order of the layers. ([0017](decisions/0017-order-of-layers.md)) The items of a flex box stand as their `order` says ([0112](decisions/0112-an-items-order.md)). |
| `top`, `right`, `bottom`, `left` | box, text, drawing | `auto`, pixels (which may be less than zero) or a token. All four `auto`: the part is in the flow. A distance on any side: the part is out of the flow, held that far from that side of the part it is in, measured from the inside of the border. In Figma the layer has "absolute position" and constraints. `top` and `left` can also say `center`: held to the middle from top to bottom, or from left to right; the other side of that pair is then `auto`. ([0015](decisions/0015-out-of-flow.md), [0016](decisions/0016-held-to-the-middle.md)) |
| `background-color` | box | `#rrggbb`, `#rrggbb/50%`, `transparent`, or a token |
| `background-image` | box | `none`, or the box's backgrounds, the top one first, joined by `, `. A gradient along a line: `linear-gradient(160deg, #ffffff/16% 0%, transparent 100%)`, with its angle in degrees as CSS counts it and each color at its place in percent ([0024](decisions/0024-gradients.md)). In place of the angle a line can run to a corner, `linear-gradient(to bottom right, ...)`, and a gradient around the middle of the box that reaches its corners is `radial-gradient(#ffffff/60% 0%, transparent 100%)` ([0026](decisions/0026-a-gradient-to-a-corner-and-one-around-the-middle.md)). A picture: `url(src/Alert/pattern.png#<hash>) repeat`, with the file's path, the SHA-1 of its bytes, and `cover`, `contain` or `repeat`. The sides compare on the hash alone; the path is the one code has now, and where code does not show the picture, the one that stands there ([0025](decisions/0025-pictures.md), [0042](decisions/0042-the-rest-of-a-new-components-look.md)). Never a token. They lie over `background-color`. An `img` has its picture here. |
| `border-top-width`, `border-right-width`, `border-bottom-width`, `border-left-width` | box | pixels or a token ([0006](decisions/0006-border-sides-and-corners.md)) |
| `border-color` | box | a color or a token: the color most of the sides that have a line have, the first such on a tie, counting from the top around to the right; `transparent` when no side has a border |
| `border-top-color`, `border-right-color`, `border-bottom-color`, `border-left-color` | box | `auto` (the border's color), a color or a token: the color of a side that is not the border's ([0028](decisions/0028-border-colors-by-side-and-dashes.md)) |
| `border-style` | box | `solid`, `dashed` or `dotted`, one for all sides that have a line |
| `border-top-left-radius`, `border-top-right-radius`, `border-bottom-right-radius`, `border-bottom-left-radius` | box | pixels or a token. A corner that code writes as a percent is the pixels it comes to on the box as laid out, where it is round ([0014](decisions/0014-corners-in-percent.md)). |
| `outline-width`, `outline-color`, `outline-offset` | box | a width in pixels or a token (`0px` for none), a color or a token, and a distance in pixels, which may be less than zero, or a token. In Figma an outline is a frame of its own inside the layer. A border a designer drew outside the frame ([0189](decisions/0189-a-border-outside-its-frame.md)), or one that takes no room in the frame's layout on a part that has no look yet ([0191](decisions/0191-a-border-that-takes-no-room.md)), is read as one and written where it is. ([0011](decisions/0011-outline.md)) |
| `overflow` | box | `visible` or `hidden`: whether what sticks out of the box is cut off. In Figma it is "Clip content" on the frame, and nothing else turns that on. In code `hidden`, `clip`, `auto` and `scroll` all read `hidden`. ([0018](decisions/0018-clipping.md)) |
| `box-shadow` | box | `none`, or every shadow in order as `x y blur spread color`, with `inset ` in front of an inner one, joined by `, `: `0px 4px 12px 0px #0f172a/16%`. The color of one can be a token, `inset 3px 0px 0px 0px {brand}`, bound to a variable in Figma ([0243](decisions/0243-a-color-token-in-a-shadow.md)), and so can each of its lengths but the spread of an inner shadow in a box with a border, `0px 0px 0px {ring-width} {brand}` ([0249](decisions/0249-a-length-token-in-a-shadow.md)); the whole value is never one. A shadow that draws nothing is left out ([0245](decisions/0245-a-shadow-that-draws-nothing.md)). ([0007](decisions/0007-shadows.md)) |
| `color` | text, drawing | a color or a token. On a drawing it is the text color there, which its shapes that say `currentColor` take. |
| `font-family` | text | the first family name (`Inter`), or a token |
| `font-size` | text | pixels or a token |
| `font-weight` | text | a whole number (`500`), or a token |
| `font-style` | text | `normal` or `italic`. Never a token. In Figma it is one of the styles the font comes in, written with the family and the weight ([0030](decisions/0030-nothing-skipped-without-a-line.md)). |
| `line-height` | text | pixels, `normal`, or a token |
| `letter-spacing` | text | pixels, which may be less than zero, or a token ([0004](decisions/0004-letter-spacing.md)) |
| `text-transform` | text | `none`, `uppercase`, `lowercase` or `capitalize` ([0005](decisions/0005-text-case-decoration-alignment.md)) |
| `text-decoration-line` | text | `none`, `underline` or `line-through`. The nearest element above that sets one counts. |
| `text-align` | text | `left`, `center`, `right` or `justify` |
| `display` | box, text, drawing | `shown`, which is at rest, or `none`: the part is not displayed and takes no room. `display: none` on its element in code, a hidden layer in Figma ([0047](decisions/0047-a-part-that-is-not-displayed.md)). A layer that a true/false property shows is `shown`: the property decides. |
| `line-clamp` | text | `none`, or the number of lines after which the text is cut off with an ellipsis (`1`, `2`). Never a token. In Figma it is the text's truncation with a largest number of lines. ([0021](decisions/0021-cut-off-text.md)) |
| `text-box` | text | `normal`, which is at rest, or `cap alphabetic`: the text's box is cut to the height of its capitals, as a browser answers for `text-box: trim-both cap alphabetic`. In Figma it is the text's vertical trim, "Cap height to baseline". ([0098](decisions/0098-a-text-trimmed-to-its-capitals.md)) |
| `opacity` | box, text, drawing | a number from 0 to 1 with at most two decimals (`0.5`), or a token. A text with no element of its own reads `1`: its box carries it. ([0003](decisions/0003-opacity.md)) |
| `rotate` | box, drawing | degrees clockwise with at most two decimals, as CSS writes them (`45deg`, `-45deg`); `0deg` is at rest. Never a token. A turn about the part's middle, of a part that is out of the layout, or in it where a browser and Figma leave the same room: by 180 degrees, by 90 of a square, or by 90 with margins that make up the difference ([0233](decisions/0233-a-turn-in-the-layout.md)); in Figma the layer's rotation, which counts the other way round. The sides of a turned part are those it has before the turn. ([0100](decisions/0100-a-part-that-is-turned.md)) |

A value a person writes another way that means the same (`#2563EB`, `8.0px`) is read in
the one way. A fixed list of other things each side has is named `not carried`, and a
field that is not one plain value reads `can't compare` with the reason. Anything else
is not read and gets no line: what is left of it is listed under "Known limits"
([0030](decisions/0030-nothing-skipped-without-a-line.md)).
See "Named gaps" and "Known limits".

### Tokens

A token is written `{name}`: the CSS custom property's name without its two dashes, so
`--space-2` is `{space-2}`.

- **In code** a field gets a token's name only when the browser shows that the value
  comes from that custom property and nothing else. Custom properties on the root element
  are the tokens. A value that merely equals a token's value, or is computed from one,
  stays a plain value. Tokens are never guessed.
- **In Figma** a variable stands for the token named in its code syntax for the web
  (`var(--space-2)`); or else for the token the setup file names for it
  (`figma.variables`, [0058](decisions/0058-a-variable-named-for-its-token.md)); or else
  for its own name with every `/` written as `-`. A value that is bound to a variable
  reads as that token, and a token is written to the variable that stands for it.
- **A variable code has no token for is compared by what it is worth**
  ([0061](decisions/0061-a-variable-compared-by-its-worth.md)). Where code was read
  and has no token of the variable's name, and the layer stands at the plain value
  the contract says there, the value is a match. The report says it once a component,
  under "Not carried", with the count and the variables' names. A variable code has a
  token for, a variable of another worth, and any reading with no code read stay as
  above.
- **Writing a token to Figma** binds the layer to the token's variable. When the file has
  no such variable and the setup file names a collection (`figma.collection`), the
  variable is made there first: named after the token, with the value React resolves to in
  the collection's default mode, and with `var(--name)` as its code syntax for the web.
  With no collection named, the plain value is written and the report says so. A token
  that code does not have and Figma has no variable for is not written, and the report
  says so.
- A variable made for a token that gives an opacity holds a hundred times the value
  (`0.7` becomes `70`): in Figma a number variable on a layer's opacity counts from 0
  to 100.
- The tool makes variables and keeps their values in step with the tokens'. It never
  renames or deletes one.
- **A token's value** is a fact of its own with two sides: what code's custom property is
  worth, and what its variable is worth, once for each mode
  ([0161](decisions/0161-a-tokens-new-value.md)). The contract names tokens and holds
  no value. What both sides last agreed on is in `contracts/.base/tokens.json`. Changed on
  one side, a value goes to the other; changed on both, or never agreed on, it is a
  conflict until `--prefer code` or `--prefer figma` names the side. A value goes to code
  only where a render proves that the one declaration changed gives this token its new
  value and no other token, and no other mode, another one.
- Compared are the tokens the contracts of the run name, and what their variables take
  their value from, where code has a token for that too. A variable that takes its value
  from another one is never written to: it follows.

### Rules

`anatomy.<part>.styles` is what a part looks like to start with. A rule in `when` changes
that where every entry of its `if` holds. `if` names enum props by their contract names,
and `state` (`default` or one of the contract's states). `set` gives fields per part. Later
rules win. In a rule's `set`, `null` says "nothing here": the combination has no value for
that field, whatever `styles` or an earlier rule gives.

When the tool has to put a value into the rules, it changes as little as it can. A field
nothing is said about yet starts from the resting combination. A value is edited in place
where that is enough. Otherwise one rule is added, with the least specific `if` that fits.
Rules about a prop, an option or a state that goes away go with it. The tool never tidies
or folds rules together afterwards.

## The setup file

`dsc.config.json`, one per design system. Everything the tool knows about a system is
declared here or in a contract. Engine code never names a system or a component.

```json
{
  "config": 1,
  "idPrefix": "ui",
  "contracts": "contracts",
  "code": { "components": ["src/*/*.tsx"], "tsconfig": "tsconfig.json", "disabledProp": "disabled",
            "styles": ["src/tokens.css"] },
  "figma": { "file": "", "page": "DS Contracts", "collection": "Tokens", "labelCase": "sentence",
             "stateProperty": "State", "stateDefault": "Default" }
}
```

- `code.styles`: the stylesheets every component needs to look right (tokens, resets).
  A name with a `*` in it is a pattern, read as those under `code.components` are, and
  stands for the files it finds; one that finds none ends the command
  ([0071](decisions/0071-a-stylesheet-named-by-a-pattern.md)). A build names its
  stylesheet anew each time. What such a stylesheet names from its site's root
  (`url(/assets/a.woff2)`) is found in the nearest folder above it that has the file.
  A stylesheet git passes over is one a build made: a component with a script changed
  after it gets no look, and its report says to build
  ([0073](decisions/0073-a-built-stylesheet-older-than-a-component.md)).
- `code.define`: values the project's build puts in place of a name, as a table from
  the name to its value (`"PACKAGE_VERSION": "1.0.0"`, `"__DEV__": false`). They are put
  in before a component is rendered ([0074](decisions/0074-a-value-the-build-puts-in.md)).
- `code.svg`: `"component"` where the project's build makes a component of every `.svg`
  file a script imports. The component is the file's own `<svg>` element. An import
  that ends in `?react` is one without the key
  ([0076](decisions/0076-an-svg-file-that-is-a-component.md)).
- `code.browser`: the path of the browser that renders the components. Left out, the tool
  looks for Chrome, Chromium or Edge where they are usually installed.
- `code.width`: the width a component that fills is first shown at, in pixels or as a
  token (0050). `generate` tries it: a component whose root fills is rendered again at
  it, and it is written into the new contract, as the root's `shown-width`, where the
  component is that wide. Where it is not, no width is declared and a line says why.
  After that the contract's value counts, and this key is not read for that contract
  again. Left out, no width is declared. However the file spells it (`320.0px`), it is
  one width: it is put into the contract's form (`320px`) where the setup file is read.
- `code.wrapper`: the component every component is mounted inside, as a file and the
  name it is exported under: `src/Theme.tsx#Theme`
  ([0053](decisions/0053-what-a-component-is-mounted-inside.md)). For a system that
  sets its tokens on a theme or needs a provider around its page. It takes its children
  and nothing else. Left out, each component is mounted bare.
- `code.attributes`: the props that are attributes and no text that is shown (an
  address, a class name, an id), by name
  ([0063](decisions/0063-a-prop-that-is-an-attribute.md)). A prop named there is not
  carried, whatever it takes: it is in no contract and is given no sample text. Left
  out, none is named, and the report says which text props it saw shown nowhere.
  An entry with a component's file and a colon before the name
  (`"src/Card.tsx:bg"`) holds for that component alone
  ([0133](decisions/0133-an-attribute-named-for-one-component.md)).
  It takes any prop that only code can express, not attributes alone: a prop that
  renders the component as its child element (`asChild`) is named there too.
- `code.slots`: the props that take a component (an icon, a footer), each with the id of
  the contract it is shown with
  ([0168](decisions/0168-a-prop-that-takes-another-component.md)):
  `"slots": { "startIcon": "ui.icon", "src/Card.tsx:footer": "ui.button" }`. An entry with
  a file holds for that component alone. A type does not tell an icon from a label, so a
  prop nobody names is read as content, with a sample text. In the contract its type is
  `{ "slot": "ui.icon" }`; for the look it is there or it is not, as a true/false prop is.
- `code.samples`: what an attribute is mounted with, by the prop's name
  ([0092](decisions/0092-a-value-an-attribute-is-mounted-with.md)):
  `"samples": { "src": "src/samples/face.png", "href": "#" }`. A prop named there is
  an attribute as one under `code.attributes` is, and every component that declares
  it is mounted with the value. The path of a picture file in the folder is given as
  the picture, so an `<img>` that shows it is read with its picture and Figma gets
  the bytes. For a component that shows nothing without the attribute (an avatar).
  The tool names none itself.
- `code.plugins`: a script in the setup file's folder that exports the project's own
  build steps as a list of esbuild plugins
  ([0093](decisions/0093-a-build-step-of-the-projects-own.md)), like
  `"plugins": "dsc.plugins.mjs"`. They run before the reader's own steps when a
  component is bundled. For styles a compiler makes from scripts (vanilla-extract)
  and anything else the project's build does to a file before a browser sees it.
  A script that is not a file ends the run; one that cannot be loaded, or exports
  no list, is said by its name for every component, and no contract is written.
- `code.classes`: how a utility class says a value of one's own
  ([0173](decisions/0173-a-designers-change-lands-however-code-is-styled.md)):
  `"{name}-[{value}]"`. It has to hold both words. It can be a list of that and a form that
  names the property, `["{name}-[{value}]", "[{property}:{value}]"]`
  ([0244](decisions/0244-what-a-change-brings-with-it-is-held.md)). Without it, a class becomes another
  only where that class is there, or where the value or a number stands in its name.
- `code.modes`: each further look of the system (dark, high contrast), by the name its
  mode has in Figma, and how code shows it
  ([0161](decisions/0161-a-tokens-new-value.md)): `{ "Dark": ".dark" }`. A class, an
  attribute (`[data-theme=dark]`), or `(prefers-color-scheme: dark)`. The reader gives it
  to the page's root and to everything around a component, reads the tokens again, and
  takes it away. The look at rest is the first mode of a variable's collection and is not
  named here. A mode the tool's own collection lacks is added to it.
- `code.ignore`: files that `code.components` matches and that are not components.
- `figma.file` is the one file the tool may write to: a Figma link or a file key. Empty
  means Figma is not read.
- `figma.variables`: which variable stands for which token, for variables whose code
  syntax in Figma names none (0058): `{ "Spacing/*": "space-*", "Brand/Main": "color-primary" }`.
  The left side is the variable's name in Figma. One `*` there stands for any text
  without a `/` and is put where the `*` on the right is. The first line that fits counts.
- `figma.collection`: the variable collection new variables are made in. Left out, none
  are made.
- `figma.fonts`: the family Figma draws for a family of code's that it does not have
  ([0065](decisions/0065-the-family-figma-draws.md)): `{ "-apple-system": "Inter" }`.
  The left side is the family as the report names it. Sent to Figma, a layer's family
  and the variable made for a family's token carry the stand-in; read from Figma, the
  stand-in reads as the family it stands for. The CLI applies it where it talks to
  the plugin; core and the plugin never see the table.
- `labelCase` is how a code name becomes a Figma label: `fullWidth` becomes "Full width"
  under `sentence`. `figma.stateLabels` gives a state a label of its own.
- `code.create` says how a new component is written for a contract that names none
  ([0039](decisions/0039-a-component-from-a-template.md)):
  `{ "template": "component.template", "file": "src/{Name}/{Name}.tsx", "styles": "src/{Name}/{Name}.module.css", "box": "div", "text": "span" }`.
  The template's file; where the component goes, with `{Name}` for its name; where its
  stylesheet goes; the element a box part and a text part are written as. All but
  `styles` are needed. Every path stays inside the setup file's folder, `file` has to
  land where `code.components` finds components, and `styles` has to end in
  `.module.css`. Left out, no component is ever written; without `styles`, a component
  is written with no stylesheet
  ([0040](decisions/0040-the-look-of-a-new-component.md)).
  `"tokens": "src/tokens.css"` beside them names a stylesheet for tokens
  ([0077](decisions/0077-a-token-figma-has-and-code-does-not.md)): when a new
  component is written, each token its contract names that no stylesheet of the setup
  has, and that a variable in Figma gives a value in that run, is written there first,
  once, with what the variable is worth. The file is read with the setup's other
  stylesheets from the day it is there. A variable's name gives its token with `-`
  for `/` and for a space.
- A key the tool does not know stops the command, at the top and under `code`,
  `code.create` and `figma`: a misspelled key, or one at the wrong level. The line names the key and the
  keys the setup file has there. It ends with code 2, like every other mistake in the
  setup file. (Until 2026-12-06 such a key was ignored without a word: the names put at
  the top level and not under `figma` drew four sets under the old names.)

## One reader and one writer per side

| | Reads | Writes |
|---|---|---|
| **React** (in the CLI) | Props, options and defaults through the TypeScript type checker. The look from the component as an installed browser renders it. Neither depends on the styling method. | Edits to the component's own props type and its parameter defaults, each one checked by the project's type check. Styles are edited in one case: one token for another in a CSS Module, where a render proves the swap ([0037](decisions/0037-a-token-swapped-by-trying.md)). Every other change of a style is a line for a person. And it writes a new component, from the system's template, for a contract that names none ([0039](decisions/0039-a-component-from-a-template.md)). |
| **Figma** (in the plugin) | Property definitions, variants, the default variant, and every variant's layers as a few plain values. | Edits to the existing set, in place: its properties, its variants, and one operation that sets and binds values on layers. It never rebuilds a variant's layers. |

### React: the interface

- **What the reader carries.** Props the project declares itself. A union of string
  literals is an enum, a true/false is a boolean, a string is text, and `children` that
  accepts a string is text. Functions, numbers, objects and other content are listed by
  name under `not carried`. Props that come from outside the project (DOM attributes and
  the like) are counted, not carried. One exception: the prop named in
  `code.disabledProp` is read as the `disabled` state also when the component only
  inherits it.
- **A prop's default** is read from the component's parameters (`{ size = "md" }`).
  Where an option prop that may be left out has none there, the default is seen in the
  look ([0055](decisions/0055-a-default-that-is-seen.md)): the reader mounts the resting
  combination once more without the prop, and the option that mount looks exactly
  like is the default, the first of them where several do
  ([0119](decisions/0119-defaults-seen-with-the-others-left-out.md)). Where none does,
  the report says so under can't compare and in its first lines
  ([0120](decisions/0120-an-empty-word-and-a-prop-left-out.md)), and a new contract
  takes the first option. Where two or more props have no default written, one's
  default can depend on another's
  ([0090](decisions/0090-a-default-that-depends-on-another-prop.md)): the component is
  mounted once with all of them left out, and once for each option of each with the
  others left out, and a prop's default is the option that, given alone, looks like
  the component with none of them given (0119). Where the combination those defaults
  give still does not look like it (a prop that is not used alone), or no option of
  a prop does alone (a tone that, given alone, also changes the variant), a default is
  the one option every mount that does look like it has, so the rest can move twice and
  code is then read a third time in the same run. An empty word among a prop's words
  (`"warning" | "error" | ""`) is no option (0120). A true/false prop
  that may be left out and has no default is false, and it is left out of a mount
  where it is at rest and given as true where it is on
  ([0121](decisions/0121-a-true-false-prop-with-no-default-is-left-out.md)): a
  component can be another with `false` given than with nothing given.
- **A component that takes another element through `as`** is read from the call
  signature that is not generic, where its type has one: the generic one has no props
  until it is used. `children` typed `any` is content, as the `children` React gives is
  ([0089](decisions/0089-a-component-that-takes-another-element.md)). `as` itself is a
  prop of one word: a system names it under `code.attributes`.
- **When the writer steps back.** After each edit it runs the type check. A new error
  means the edit is undone, and the change list names both places with line numbers. An
  edit keeps the file's own quotes, line ends and comments.

### React: the look

- **Rendering.** Each component is bundled in memory with the stylesheets from
  `code.styles` and mounted in a headless browser, once for every combination: every
  option of every enum prop and both sides of every true/false prop that is drawn as a
  variant, at rest and in each state, and once more with each other true/false prop
  switched. Text props are given a marker text, so the element that shows
  one is found again. A component that needs more than 6,000 mounts (0202) is not rendered, and
  the report says so, unless its contract says how far it reaches (0056): then it is
  mounted in the combinations within reach, around the rest the contract has, and a
  default that is seen in the look (0055) moves that rest and has code read again in the
  same run. A component gets 30 seconds and 50 milliseconds more for each
  mount. One that does not answer in that time is not read, the browser is closed, and
  the next component gets a new one. Two in a row, and it is the browser: no component
  after them is read, and each says so. (Until 2026-12-08 the time was 30 seconds
  whatever the mounts, and one slow component ended the reading of all that came after
  it: on the first real system one with 3,120 mounts took 56 seconds, and the 24 after
  it were not read.)
- **States.** `hover`, `active` and `focus-visible` are forced on the component's root
  element. `disabled` is the declared prop. Transitions and animations are switched off,
  and the page is told a light screen with its own colors.
- **Fonts** ([0049](decisions/0049-a-table-of-ordinary-css.md)). The fonts the page
  loads are waited for. A browser sets words whose font it does not have in the next
  one of the list and says nothing, so the reader asks: for the family each element
  names first, words set in it with another font behind it are measured against the
  words in that other font alone, behind two different fonts. As wide both times: the
  machine does not have it. A pseudo-element is asked for its own family. Each such
  family is one line at the top of the report,
  before anything else that is not right. What was measured from letters in such a font
  reads can't compare, with that reason: the room white space takes in a row that has
  the font, and a corner in percent of a box whose size comes from words in that font
  (it has such words in it, and leaves a size open that no `aspect-ratio` closes). A size that hugs still reads `hug`. The line does not change how a command
  ends.
- **The table of ordinary CSS.** 169 cases at the last count, a component each, are read in the browser
  by one test in the CLI: the 89 that can be brought up of 100 listed in the fifth
  review round, and cases from the work. A row says what the contract must have and
  every line the report has for it. A change to how CSS is read starts with a row.
- **Values and tokens.** Every element's computed styles are read twice: as they are, and
  again with every token replaced by a marker of its kind (a color, a length, a number or
  a font family). A field whose second reading is exactly one token's marker has that
  token. A token is a custom property that holds at the box a component is mounted
  in, wherever it was set: on the page's root, or on what the setup file's wrapper
  (0053) draws around that box. (Until 2026-12-08 only the root's counted, and a system
  that sets its spacing on its theme's element had no spacing tokens.) The markers are
  set at that box and at everything around it, so a value the component only inherits
  (the size of its letters, set by the theme from a token) keeps its token. An element
  inside the component that sets the property again has its own value, and that is no
  token.
- **Sizes and margins.** A computed size is the size as laid out, in pixels, so `auto` and
  `40px` look alike, and an `auto` margin comes back as whatever room there was. The
  reader asks the browser's typed map for the six sizes and the four margins, which gives
  them as the styles state them. What `auto` then means is told from the layout the element is in
  ([0008](decisions/0008-size.md)).
  **How a size is read** is nine rules and one table of cases in a real browser
  ([0046](decisions/0046-how-a-size-is-read-in-code.md)). A length is the whole box, for
  every size field: under `content-box` its paddings and borders are added, once. An
  image or a drawing has its width and height as the layout gives them, and its minimum
  and maximum as any element. Only a minimum of 0 is none. Sizes come from the layout,
  before any transform. Along a flex box the length an item states is its `flex-basis`
  where that is not `auto`. A stated length reads as stated where the layout shows it
  after the element's own minimum and maximum; where it does not, the item fills (it
  grows), or reads can't compare with why and both numbers (it shrinks, or what is in it
  keeps it larger). With no length, an element fills or hugs as the browser has it there:
  one that is only as wide as what is in it hugs whatever its `display` (a width of
  `fit-content`, `max-content` or `min-content` anywhere; a button or another form
  control in a plain block). Whether a part grows is judged whole box against whole box,
  the same way for the item and for the parts beside it.
- **Grids.** A grid's columns and rows are asked for from the same typed map, as the
  styles state them (`auto 1fr`), since the computed ones are the tracks as laid out, in
  pixels. A grid is read as a row or a column where every item is placed in its turn and
  the items stand in one row or one column, with no empty track, and every track is
  `auto` or `max-content` (its item hugs), `1fr` (it fills) or pixels. Its gap along
  that direction is the gap, where it packs its tracks is `justify-content`, and where
  it puts an item in its cell, across, is `align-items`. One item in a grid that says
  nothing about packing has the whole box as its cell, so `place-items: center` reads as
  the middle both ways. In Figma such a grid is an ordinary auto layout
  ([0027](decisions/0027-a-grid-of-one-row-or-one-column.md)). Any other grid whose items
  fill its cells in their order has its columns in a field of its own, and is a grid in
  Figma too ([0182](decisions/0182-a-grid-of-rows-and-columns.md)).
- **Elements in a line, and an element's own words.** The reader keeps where an
  element's own words stand among its child elements, as long as they are one piece. A
  box that is not a flex box or a grid, whose children in the flow all sit in the line
  on the baseline, is a row on the baseline, with its own words at their place as its
  text. Such a row is a line of text, so where it stands in the box is read from
  `text-align`, with the direction the text runs in: start, center or end. A proposed
  part that a true/false prop brings stands before or after the box's own words as the
  browser shows it in the mount that has it. White space between two parts is room, wherever it lies: in the element's own
  text, between two of its text nodes, or at the edge of an inline child's words. It is
  at a child's edge only where the last or first thing in the child that takes room,
  however deep in the line, is text: after `One <svg/>` the icon is the edge, and there
  is no room. What takes no room in the line is passed over, and is no part of the
  line for the measuring either: an element that is not displayed, is out of the flow,
  or is empty. One answer says so for every reader there. There
  is room where the layout shows some between where one part's words end and the next
  begin, measured with every transform switched off. It is as wide as a space is in the
  element the white space lies in, asked of the layout there, and adds to the margins
  between those two. An element's words are joined one way: every text node in order,
  and a run of white space as the one space the browser shows, unless the element keeps
  white space as written. Only a space, a tab and a line break fold: a no-break space
  is a letter, for the joining, the trimming, the edges of words and the room alike
  (one definition in the reader). Under `pre-line` spaces fold and line breaks stay.
  A plain block's own words in one piece stand in its column the same way. Where the
  words come in more than one piece, with elements between them, the element is read as
  one text: all the words in order, each run of white space as one space, and no child
  elements. That is done only where every element between the words is in the line and
  has words, none of the words is a prop's, and no stylesheet puts content before or
  after. The elements left out are named
  ([0031](decisions/0031-inline-elements-in-a-row-and-words-with-elements.md)).
- **Pseudo-elements.** A `::before` or `::after` that has content is read as a child of
  its element, the first or the last. Its text is its content when that is one piece of
  words. The browser has no typed map for it, so its sizes and margins are asked for
  while its element is not drawn, which gives them as stated. In an element with words of
  its own the order is: before, the words, after. In a flex box it is an item. In a box
  that is not one, blocks stand in a column with the words, and ones that sit in the line
  on the baseline stand in a row with them, on the baseline. The room between one and the
  words is its margin on that side, added to the gap of a flex box.
- **Out of the flow.** An element with `position: absolute` takes no part in its box's
  layout. Its four sides are read as the styles state them, when its parent element has a
  position of its own: that parent is then what it is placed against, as its layer's
  frame is in Figma. Of a pair of sides, one that is not stated is `auto`; where
  neither is, the near one (`top`, `left`) is the distance the browser laid the element
  out at, since that is where it stands
  ([0103](decisions/0103-a-part-out-of-the-layout-with-no-side-stated.md)). With both
  stated and a size stated too, the far one (`right`, `bottom`) is `auto`, as a browser
  leaves it out; with no size the element reads `fill` there. A size of `100%` reads
  `fill`, and the side that is not stated reads as minus the one that is. A `transform`
  that only shifts the element by pixels is added to the sides that are stated, and so
  is a margin in pixels of the side that places it
  ([0101](decisions/0101-a-margin-of-a-part-out-of-the-layout.md)). A `transform` that
  turns the element, with or without a shift, or a `rotate` in degrees with no
  `transform`, is its `rotate`; turned about another point than its middle
  (`transform-origin`), it is the same turn about the middle and a shift, which goes
  into the sides ([0100](decisions/0100-a-part-that-is-turned.md)). A side
  of `50%` with a shift back by half the element's own size, as laid out, is the middle:
  the pair reads `center`. The component's own element has no place of its own: it reads
  `auto`.
- **Borders.** Each side's width, color and style are read. The border's color is the
  one most of the sides with a line have, and every other side says its own, as a token
  where one gives it; a side with no line says nothing. Sides whose colors differ from
  left to right and from top to bottom too are named: Figma draws them as one gradient,
  which runs one way. The style is one word for the sides that have a line.
- **Gradients.** A background is read from the browser's own text for it. Each gradient
  along a line has its angle in degrees, from the angle or the side it names, or the
  corner it runs to, as a word: that angle is another one at every size. A gradient
  around the middle is read where the browser's text says nothing before the first
  color, which is the ellipse through the box's corners. Each color is at a percent of
  the line; a color with no place stands evenly between its neighbors, as CSS has it.
  Colors are plain, also where a token gave them.
- **The width of what a component is mounted in.** The page is 1,280 by 800 pixels, and
  each mount has a box of its own, as wide as the page. Where the contract declares a
  width for a root that fills (`shown-width`, 0050), the box of each mount of that
  combination is given it, in pixels or as the token's custom property, once the states
  are forced. The reader asks nothing of the component and measures nothing: it hands
  the width back as it was told. Code has no word on that width. Core holds the root's
  laid-out width, as the browser computed it, against the declared one, a token's length
  included, in one place and within the step a browser lays lengths out in (1/64 px). A
  root that is not that wide in a box that wide is a fault with a name, a `By hand`
  line, and the run ends with code 1 with and without `--apply`. A look counts only
  where code was rendered at the widths the contract ends with: where a width arrives
  from Figma or from the setup file, code is rendered again at it and decided again, in
  a run that writes nothing too.
- **Fonts.** Font files a stylesheet names (`.woff2`, `.woff`, `.ttf`, `.otf`) are bundled
  into the page as pictures are, so its words are drawn with the fonts the project ships,
  on any machine. The fonts the words are laid out in are there before anything is
  measured, and no other is waited for: a weight no word uses, or a piece of a family
  the words do not need, is never fetched. No font stops the reading. One that has not
  come after three seconds is left to the font behind it, and its family is named like
  one the machine lacks. Whether the machine lacks a family is asked of the page where
  the page declares it (it is lacking where none of its fonts came), and of the letters'
  widths where it does not. The fixtures ship theirs (Inter 3.19, from the package
  `inter-ui`, pinned in each fixture's `package.json` and declared in its `tokens.css`).
- **Pictures.** Picture files are bundled into the page, so the page shows them and the
  reader has their bytes. Each is handed back once, with its path from the project's
  folder and its bytes, and named by the SHA-1 of its bytes wherever a style or an `img`
  shows it. One over 4 MB keeps its place and gives up its bytes. A background reads
  `cover` or `contain` from `background-size` where it stands in the middle, and
  `repeat` where it has no size of its own and repeats. A picture that fits leaves room
  free, and a browser repeats it there: it reads `contain` only with `no-repeat`. An `img` reads them from
  `object-fit`; one that stretches its picture reads `cover` where its box has the
  picture's shape. A picture that leaves none of its box free and is larger than it, or
  stands another way, is said with its size and its place in percents of the box:
  `100% 147.49% at 50% 0%`, which is a crop in Figma
  ([0214](decisions/0214-a-cropped-picture.md)).
- **Text that is cut off.** A text reads as cut off after N lines where its element
  limits its lines (`-webkit-line-clamp: N`), and after one line where it is kept on one
  line and ends in an ellipsis (`white-space: nowrap` with `text-overflow: ellipsis`).
  Both count only where the element does not show what is over (`overflow` is not
  `visible`). Where a text wraps needs no field: a text whose width is `fill` or pixels
  wraps, and one that hugs is one line.
- **Which part lies over which.** A browser does not draw in the order of the elements.
  For the parts of each box the reader works the order out as CSS fixes it: first an
  element with a `z-index` below zero, then what has no position, then what has a
  position, then a `z-index` above zero, the lowest first. A `z-index` counts on an
  element with a position and on an item of a flex box or a grid. In Figma the order of
  layers is also where they stand in an auto layout, so the parts in the flow keep the
  order of the elements, and each part that is out of the flow goes right over the last
  part that lies under it. A part that is not there in a combination keeps its place.
- **Parts are proposed once.** A contract with no `anatomy` gets one from code the first
  time code is rendered: the elements of the default combination at rest, each with the
  one step that tells it from its siblings. An element that is only there while a
  true/false prop is on gets `visible`. A true/false prop that changes what the look
  carries, and brings or takes away no element, gets `"kind": "VARIANT"` in the same
  round ([0012](decisions/0012-true-false-props-that-change-the-look.md)). After that the
  anatomy and the kind are the contract's, and an element with no part is listed under
  `not carried`.
- **No browser, or a component that cannot be bundled or mounted:** the look is not read,
  the report says why under `Needs attention`, and the command ends with code 1.

### Figma: the interface

- **Names.** Variant properties have no id, so the last agreed copy keeps which variant
  node had which values. The same nodes under a new name is a rename. A rename in Figma
  changes only the Figma label in the contract; the code prop stays.
- **New options and new sets.** A new option is a copy of the variants of the option
  before it, placed below the others. A new set is one plain frame per combination, with
  the default variant top left (that is how Figma picks the default). New sets go to the
  right of everything on the page. A set the tool made that lies over anything else on
  its page after it was written to is put there again; nothing else is moved, and a set a
  person made, or put into a frame, never is
  ([0033](decisions/0033-a-set-that-grew-is-placed-again.md)).
- **The default variant.** A prop's default is a fact, so sync moves the default variant
  when one changes. The state the default variant is drawn in is not a fact. A new state
  property starts in its resting state; after that it is the designer's, and when it is
  another state the report says so under `Not carried`. A variant property the contract
  does not describe keeps the value the default variant has.

### Figma: the look

- **Which variant.** A combination is drawn in the variant that has its options and its
  state. A variant the tool made and has not drawn yet carries a mark; it reads
  `not drawn yet` and is drawn in full on the next round.
- **Which layer.** The root part is the variant itself. Any other part is the layer under
  its parent's layer that carries the part's mark, or else the first with its name. The
  plugin puts that mark on every layer it makes or writes to, so a layer a designer
  renames is still found.
- **What is read.** A frame: auto layout direction, where its items sit along it and
  across it, gap, the four paddings, its smallest and largest size, one solid fill, one
  solid border with its width on each side, the four corner radii, its drop shadows and
  inner shadows. A text: one solid color, font family, weight, size, line height, letter
  spacing (a percentage is read as the pixels it comes to at the text's font size), case,
  decoration and horizontal alignment. Both: the layer's opacity, its width and
  height as hug, fill or a fixed size, and its four sides: `auto` in the layout, and for
  a layer with "absolute position" its distance to each side its constraints hold it to.
  A frame: the order its parts' layers stand in. A value that is not one plain value (two fills, a
  line height in percent, a blur) reads `can't compare` with the reason. An effect on a
  text, a border that is not inside and the like are listed under `not carried`.
- **What is written.** One operation, `look`, lists per variant the layers to write: the
  plain values to set and the variables to bind. A layer that is missing is made at its
  place among its siblings. A part drawn for the first time also gets its text, and its
  link to the text or true/false property that fills or shows it. The operation sets
  values; it never adds on top, so running it twice changes nothing more.
- **How it is drawn.** A box with a direction gets auto layout. A frame hugs when it
  first gets auto layout; after that its size is what the contract says. Sizes are set
  once every layer of a variant is drawn: first what hugs or is fixed, then what fills. A
  variant's own frame has nothing to fill. Where the contract says the root fills and
  declares a width for it (`shown-width`, 0050), the frame is drawn fixed at that width,
  and its parts fill it. The frame's width is then Figma's word for the declared width:
  a designer who resizes the variants changes it, and sync carries it to the contract.
  Where it hugs, or fills its set, it is not drawn at its width yet, which is never a
  change, so sync draws it. Where no width is declared and none was last agreed, the frame is left hugging, and
  a plain size it has agrees with `fill`: hug or a number. Where one was agreed and has
  been taken out of the contract, the frame's number is Figma's word, and sync writes
  the frame back to hugging. A variable bound to the width is the declared
  width in every case, and the root goes on filling. What
  the sides last agreed on there is `fill`, which stood for whatever size Figma had; so
  when the contract's root later takes a size of its own, Figma has not moved from it,
  whatever it reads, and is behind, not in conflict. A layer that a
  true/false property hides is shown for as long as its sizes are set: Figma does not
  take a size as told on a hidden layer, and answers "fixed" for one, so its size is
  read from what stays set on it. A border is drawn
  inside and takes up room, as in CSS. A layer with a distance on any side is taken out
  of its frame's layout and held by its constraints: to the left, to the right, to
  both or to the middle, and the same from top to bottom. It is put in its place once every size is set,
  a frame before what is in it, and a layer held on both sides is made as large as the
  room between them. Every layer of a variant that was already out of the layout keeps
  its distances through a write, also when the write changes its size, or the size or
  the border of the frame it is in. Figma cannot bind a position, so a distance from a token is
  written as its value and the variable is noted on the layer: the side reads as the
  token while the layer stands at what the variable is worth now. A frame's layers are put in the
  order the contract says once every layer is there and before any size is set; a layer
  that is no part keeps its place, and the frame a layer is made in is always told the
  order. A frame clips only where the contract says `overflow: hidden`. Figma draws a
  shadow's spread only on a frame that clips, or on a shape. So where a frame does not
  clip and one of its shadows has a spread, all its shadows go on a rectangle of their
  own: under everything else in the frame, out of its layout, held to all four edges,
  with the frame's corners and the frame's color at 1%, which is enough for Figma to
  draw the shadows in full (seen live on 2026-12-06). The same rectangle holds the
  shadows of a frame that does not clip and has no fill that shows
  ([0132](decisions/0132-a-shadow-on-a-box-with-no-background.md)): Figma draws such
  a frame's drop shadow from the layers in it, and none around the box. The plugin
  marks the rectangle, reads the
  frame's shadows from it, and moves them when the frame starts or stops clipping. A
  frame that clips cuts off its own layers, and its outline is one of them. So a frame
  that both clips and has an outline is clipped by a mask instead of "Clip content": a
  rectangle as large as the frame, with its corners, that the plugin marks. Figma lets a
  mask cut off the layers over it and nothing under it, so the layers stand, from the
  bottom: the shadows' rectangle, the outline, the mask, the parts
  ([0020](decisions/0020-clip-with-a-mask.md)). So is a frame that clips and has a drop
  shadow and no fill: its shadows are on the rectangle, which "Clip content" would cut
  off ([0221](decisions/0221-a-ring-and-what-lies-over-it.md)). An outline outside its
  frame lies under the parts in any frame, as a browser paints it: a knob larger than
  its track covers the ring. One inside the edge lies over them. Core plans which way a
  frame clips, from the contract's `overflow`, outline, fill and shadows together, and the plugin does as it is told
  ([0022](decisions/0022-core-plans-how-a-frame-clips.md)). Both ways read `hidden`.
  With what it reads, the plugin also says which way a frame clips. Where Figma and the
  contract agree that a frame clips and it clips another way than planned (a designer
  turned "Clip content" on over the mask), the plan puts it back. That is the one thing
  the tool writes to Figma that is not a fact of the contract, and it is never done
  without a line in the report: under "Differs", and under "Would write" or "Written",
  naming the part, the combinations, what the frame had and what it gets.
  Several shadows are written in turned order: CSS
  draws the first on top, Figma the last (seen live on 2026-12-06). A font is
  written as a family and one of the styles the file has for it; a weight picks the style
  by its usual name (500 is "Medium"). A family the file cannot use, or a weight it has no
  style for, is not written and is named.
- **Borders.** A border of one color is one solid stroke, inside the frame, with a
  width for each side. Where a side has a color of its own the stroke is one gradient
  with hard steps: in bands down the frame where left and right are one color, across it
  where top and bottom are. A band is as deep as its side is wide, so the plugin fits the
  bands again at the end of whatever it writes to a set, as it does gradients. A step
  takes the variable of its color. Reading it back, the first band is the top or the
  left, the last the bottom or the right, and of two bands the thinner is the side; the
  bands need not fit the frame any more. Dashes are the stroke's own, in the lengths the
  reader's browser draws for the border's width; only exactly those read as `dashed` or
  `dotted`.
- **Gradients.** Each is a linear gradient fill over the frame's solid fill, the last
  one on top where CSS has the first. CSS runs the line through the middle of the box,
  as long as the box is across that angle; Figma places a gradient in the frame's own
  square. So the plugin works the fill out from the angle and the frame's size, and the
  angle back from them when it reads. It fits every gradient of a set again at the end
  of whatever it writes to the set, the ones it wrote and the ones that stood there,
  since a frame can change its size without its look being written. A color with no
  opacity takes the hue of its neighbor, so that Figma fades to it as a browser does.
  A line to a corner gets its angle from the word and the frame's size; the fill that
  comes to is the same at every size, since Figma stretches a fill with its frame. The
  frame carries a note, `dsc-grade`, with the backgrounds the tool wrote, and a fill
  reads as a corner only where the note says so and the fill still runs there: on a
  square frame `135deg` is the same fill. A gradient around the middle is a radial fill
  around the middle of the frame that reaches 0.7071 of its width and height, where the
  corners are, at every size.
- **Pictures.** A picture is an image fill, over the solid fill and in one list with the
  gradients: "fill", "fit" or "tile". Figma knows a picture by a hash of its bytes, and
  that hash is the SHA-1 the reader works out (seen live on 2026-12-06). The bytes go to
  Figma inside the operation that draws the look, as base64, for the pictures its layers
  are given; the plugin makes an image only where the file has none for that hash. With a
  new component they come back: sync asks Figma for the bytes by the hash and writes the
  file beside the component ([0206](decisions/0206-the-picture-comes-along.md)). In
  a component that exists, a picture a designer puts in changes the hash, the contract
  takes it with no path, and code gets a line to do by hand.
- **Left as a fresh draw would leave it.** In Figma a layer that fills a frame that hugs
  keeps the size it had, so a variant would be as wide as the words its texts held
  before. After everything that is written to a set in one go (its properties, its
  words, its look), the plugin lets every layer that fills hug for a moment, so that
  each frame takes the size of what is in it now, and sets it to fill again, a frame
  before what is in it. So the same contract gives the same drawing, whatever the set
  held before ([0023](decisions/0023-a-set-is-left-as-a-fresh-draw-would-leave-it.md)).
- **Where sets sit.** After drawing, a set the tool made is fitted to its variants: the
  same rows and columns, each as wide and as high as its biggest variant. A set a person
  made is never rearranged.

## The plugin and the bridge

One plugin and one transport. The CLI opens a WebSocket on `localhost:9410` for as long as
a command runs. The plugin's window keeps trying to connect, once a second. Only data
crosses: `read`, `apply`, and for the live loop `press` (below). No script is ever sent to Figma. Every message names the
file, and the plugin refuses when it is open on a different one. The bridge takes only a
client whose origin is `null`, as the plugin's window sends (seen live on 2026-12-06), and
turns away a plugin that speaks another version of its messages.

The plugin answers `apply` with how the set reads afterwards, so every write is read back.
Both answers also say what the file has: its variables, and the styles it can use of the
font families that were asked about or are in use. A `read` may name a page; the answer
then lists the sets that lie on it, by name. That is how `generate --from figma` finds
the sets that have no contract.

An answer is checked for its shape where it arrives, as far as the CLI reaches into it
without looking: the lists it goes through and the names it finds things by. One that
is not of the shape its request asks for is never passed on. It is handled as a plugin
that went away: Figma is not read, or did not take the changes, and the run says so.
Not looked at there: what is inside a set (each property's and each variant's fields,
the tree of layers), inside `file` (each variable's fields, the fonts' lists) and
`gone`, and the message of a refusal. A wrong kind there is not caught on arrival, and
can still end a run with an error in the engine's own words.

An `apply` from sync carries the names the setup file declares (the case of labels, the
state property and where it rests, the prop that disables). The plugin notes them on
every set it writes to, and says them back with the set when it reads it.

The plugin keeps ten notes of its own in the file, as plugin data. `CLAUDE.md` lists
them, and each counts only while what it says still holds
([0029](decisions/0029-notes-that-check-what-they-say.md)).

A new variant starts as a gray placeholder with round corners, so a person sees that
nothing is drawn yet. The plugin takes the gray and the corners away before it draws the
variant, so none of it stays where the look says nothing
([0036](decisions/0036-paste-and-copy.md)).

### Paste and Copy, without the CLI

The plugin's window has a text box and two buttons, for a person with no repo at hand
([0036](decisions/0036-paste-and-copy.md)). They are not commands.

- **Copy** makes the contract of the component set that is selected and puts it on the
  clipboard. It is the contract `generate --from figma` writes: both are `evaluate` with
  the parts proposed from the layers. Copy runs it in `contractOf`, the command in its
  own rounds, and a test holds that the two give the same bytes. It changes nothing in
  the file. The plugin has no setup file, so the id comes from the set's name alone.
  The window says so.
- **Paste** draws the set a pasted contract describes: the set the contract is bound to
  in this file, else the one the tool made for that contract on the open page (also
  inside a section or a frame a designer put it into), else a new one on the open page itself, also where another page of the file has its name. It never takes a set by its name. It writes nothing back. A contract is judged against the set it goes with and under that
  set's names; only whether the text is a contract at all is settled before the set is
  looked up.
  **What the window says** is made in core (`says.ts`), beside the count the CLI's report
  uses, and each sentence has a test there: a window has none. `window.ts` only calls
  Figma and shows the lines. After the last write Figma took, the set is read once more,
  and the window says what that look found, what is not right first: what Figma could not
  follow, what could not be compared (with the reason), what still differs (by name), and
  then one sentence with the counts. A set is said to be as the contract says only where
  every value the contract says, written out or at rest, was read from it and agrees
  (`"Solo" on the page "DS Contracts" is as the contract says already: all 37 values
  agree. Nothing was drawn.`). Else the sentence is `"Solo" on the page "DS Contracts" is
  not as the contract says: 7 values still differ, nothing was drawn, 74 values agree.`
  "Nothing was drawn" stands in no sentence of a Paste that sent a write, however it
  ends: whether one was sent is one fact, and every closing sentence is built from it.
  A write that changed no value the contract says is said as that (`Wrote to "Solo" on
  the page "DS Contracts": no value the contract says changed, 37 values agree.`, or
  `... is not as the contract says: 7 values still differ, no value the contract says
  changed, 74 values agree.`). What a write put back that is no value of the contract
  (how a frame clips) gets a line of its own wherever a write did it: `A write was sent
  to change how root clips from Clip content to its mask (every combination).`
  What was drawn is what agrees now and did not when the button was pressed. Where the
  contract says nothing of a field and nothing is at rest for it (how wide a part is, for
  one), Figma has a value all the same. That is no difference, and it is said by itself:
  `The contract does not say, and nothing is at rest for: 4 values of the look. Figma
  keeps what it has there.` Copy says what the contract leaves out of the set in the
  words `generate --from figma` uses: what could not be compared and what is not
  carried. It says "Copied" only once the clipboard took the text, refuses a set whose
  name gives no id, and names a set Figma will not describe.
  Where the bound set is on another page than the one that is open, Paste goes to that
  page and says so. It never makes a second set for a bound contract. Where the
  contract is bound to none and the open page has more than one set with the tool's
  mark for it (Figma copies the mark when a set is duplicated), Paste draws nothing
  and says how many there are. It never takes the first it finds.
- **Names cross as the set was last written under.** The plugin keeps those names with
  the set (the note `dsc-names`): the setup file's, from the last sync that wrote to it,
  or the tool's defaults (sentence case, a "State" property that rests at "Default")
  on a set Paste made. Copy and Paste use them, so a repo's contract pasted onto its
  own set finds the options it knows. A set with no note was never written to by sync
  or Paste, and its names are not known: Copy then uses the defaults and says so, and
  Paste changes only its look. Where the contract would change such a set's
  properties, variants or options under the defaults, Paste draws nothing and says
  why: the difference may be nothing but the names.
- **Paste adds to a set only where the contract knows everything the set has.** A
  designer may rename a property or an option after the names were noted, and only the
  last agreed copy tells a rename from a new one. Paste has none. So where the set has
  a property or an option the contract has no name for, and the contract would add
  one, Paste draws nothing, names both, and points to `dsc sync`. With nothing unknown
  on the set, one more option in the contract is one more option in Figma.
- **Paste draws all of a contract or nothing.** It refuses, and says why in the window,
  when the text is not a valid contract, when a token the contract names has no variable
  in the file, when a picture it shows is not in the file, and when it has no props or
  states that Figma can show and says nothing of a look (0170). A set drawn half would read back as values nobody chose.
- **With no code, the file's variables say what a token is worth**, each in its
  collection's first mode. And the contract is the whole of it: what it leaves out is
  drawn at rest, and where the set differs, the contract counts.

Core decides what Paste may do, one round at a time (`pasteRound`). The plugin supplies
what the file has and carries the operations out, as it does for the CLI.

The live loop presses both buttons, as it plays the designer's other changes. For that
the bridge carries `press`: which button, and for Copy the set to select first, for
Paste the text in the box. The plugin runs what the buttons run and answers with what
the window would say, and for Copy the contract. No command sends it.

## Five commands

| Command | Does |
|---|---|
| `dsc generate [files]` | Writes a contract for each component that has none: its props and states, and its parts and look. A file's component is the export named like the file, then the default export, then the one export named like the file but for its capitals, dashes and underscores (`icon-button.tsx` gives `IconButton`). `file#Export` names another, and `file#Export=Name` gives the component the name it goes by, where its export's name says too little (`src/menu.tsx#Root=MenuRoot`); the contract holds the name after that. With `--from figma [names]` it does so for the component sets on the configured Figma page that have no contract, from Figma alone: it only reads the set, binds the contract to it, proposes its parts from its layers, and writes the last agreed copy with it ([0035](decisions/0035-generate-from-figma.md)). |
| `dsc status [names]` | Reads all three sides and prints how they compare. Writes nothing. |
| `dsc sync [names]` | Prints what would change, with the variables it would make. `--apply` writes it. `--allow-delete` lets it remove props, options and states. `--prefer contract`, `--prefer code` or `--prefer figma` settles conflicts for that side ([0034](decisions/0034-prefer-a-side-in-a-conflict.md)). Makes the Figma set when there is none, and draws it. |
| `dsc check [names]` | For CI: code against contracts only. No Figma, no network. It needs a browser on the machine for the look. |
| `dsc init <patterns>` | Writes a first `dsc.config.json` in the folder it is run in ([0062](decisions/0062-init-writes-a-first-setup-file.md)). The patterns say where the components are, as `code.components` has it; everything else is the same first values for every system, and `idPrefix` is the folder's name. It guesses nothing from the project, writes over nothing, and prints what the file leaves to a person: how many files the patterns find, and that no stylesheet, no wrapper and no Figma file is named. Code 0 when it wrote, 2 when it did not. |

They end with code 0 when everything agrees. They end with 1 when anything differs, is
blocked or waits on a person, when there are no contracts yet, or when Figma or the look in
code should have been read and could not be (also when the plugin connected and then did
not answer). They end with 2 when the command cannot run: a mistake in the command or the
setup file. A fact that can't be compared, and anything not carried, does not by itself
end a run with 1. A run that still has something for `dsc sync --apply` to write does,
also where no fact differs (a contract paired by hand that does not name the file yet, a
picture's file that moved): the report says what is to be written, and never "all in
agreement".

A run never ends without saying what it changed. Where something throws after a write,
whatever it is, the error is printed first and then every line of what the run had
written by then (`Before that error, this run had changed, and it stays changed:`), and
the command ends with 2. Each write is put on that list as it happens; an edit of a
props type whose check throws is put back first, and its lines go with it. The list
holds what is changed, not what was decided: a conflict `--prefer` settled is on it
only as the writes that followed.

## How sync decides

### Sets that never settle (seen on 2026-12-11, on ten components the tool had not read)

Three kinds of set were reported as `differs`, with "sync writes ... to Figma", in every run: Figma could not hold the value. Each is settled by [0070](decisions/0070-what-figma-cannot-hold.md), and all fifteen sets of the second system then read "0 differ".

| What | What happens now |
|---|---|
| A text part (an element with words and no box of its own) that hugs its width and fills its height: a `span` in a flex row that does not say `align-items` | Told to fill its row, a text in Figma takes a fixed width (a probe drawn through the plugin read back 36px for "hug"). Such a part reads height `hug` in code, and it has no limit of lines. The words stand where they stood. |
| A part out of the layout (`position: absolute`) whose size is all of its box | It reads `fill` only where it is held to both sides along that size, which is how Figma says it. Else it has the size the browser laid it out at. |
| A component that is not displayed in one of its combinations | Figma's variant stands for it and no difference is counted. "Not carried" says how many combinations are drawn shown. |
| A font weight the family does not have in Figma, where the family has no weight axis there (`Menlo has no style for weight 300`; a family with one is drawn at the weight, [0265](decisions/0265-a-weight-between-styles.md)) | Still differs in every run, with the line that says so. |
| A component that gets `children` from React's own types and shows them, though it is meant to show none (a separator) | The new contract gets a `children` text prop (0064) and the set shows the sample text. Taking the prop and its text part out of the contract by hand holds: sync does not bring it back. |
| A component that renders another tree when it has `children` (a spinner laid over its content) | Mounted with the sample text it showed nothing the reader takes: `the component rendered nothing`, and the set is drawn empty. |

### The interface

The last agreed facts are kept in `contracts/.base/<name>.json`. For each fact:

- Only one side changed since then: it wins, and is written to the others.
- Two sides changed it the same way: the third follows.
- Two sides changed it differently: a conflict. It is listed, and nothing is written for
  that prop (or that state) until the sides agree.
- A prop removed on one side and changed on another is a conflict too.
- A removal is held and reported unless `--allow-delete` is given. Nothing is removed from
  the contract, code or Figma without it.
- With `--prefer` and a side, a conflict is settled for that side: its value as it is now
  goes to every side that has another, also where it is not one of the sides that
  changed. A prop removed on one side and changed on another goes that side's way as a
  whole. A fact that side has no part in (where code finds the prop, how Figma shows it
  and what it calls it) follows the prop: it goes with it, and where the prop stays, the
  side that lost the fact gets it back. Only conflicts: what one side alone changed goes its own way whichever side is
  named. Where the named side cannot say the fact, the conflict stays. The report says
  that it was a conflict, between which sides, and for which side it was settled; after
  the write, what is left says for which side it was settled and what is still to do.
  A fact that only follows a prop taken as a whole reads `Part of a prop in conflict,
  settled for code by --prefer`. A settled conflict in the look is always a row of its
  own, with both sides' values, for exactly the combinations that were in conflict. A
  row of look values the contract does not have yet says what sync does on each side:
  `look of root: 90 values only in Figma; sync adds them to the contract; in code they
  are added by hand.`

A fact's last agreed value moves only when every side that can read it reads back equal.
So when code only got a change list, the next sync lists the same change for code again
and never writes the old value back. While Figma cannot be read, the facts Figma takes part in stay
where they were, so Figma coming back is not mistaken for a pile of deletions.

**What sync passed on.** Say Figma gains an option, the contract takes it, and the type
check refuses the edit in code. The contract now has something only because sync put it
there, so the last agreed copy notes where it came from. If the designer then removes the
option again, the contract gives it up too, without `--allow-delete`: no other side ever
had it. The note is dropped once every side has the value, or once a person changes that
value in the contract. It is only acted on when the side it came from was read.

**Pairing.** A contract is paired with a set by node id, written into the contract when
sync creates the set. Sync never adopts a set just because it has the same name: it says
where the set is and how to pair with it by hand. On a first pairing nothing was ever
agreed, so nothing is deleted: what one side lacks is added, and different values are
conflicts.

### The look

The contract is in the middle. Code and Figma are each compared with it, against what that
side and the contract last agreed on. The last agreed file keeps one copy of the look per
side for this, written as rules. For each address where a side differs from the contract:

- The side moved and the contract did not: the side has news. The contract takes it, and
  the other side follows.
- Only the contract moved: the side is behind, and is given the contract's value.
- Both moved, or the two sides bring different news: a conflict. It is listed, and nothing
  is written for that address until they agree.
- The contract has no value there: the sides fill it. When they would fill it differently,
  that is a conflict.
- With `--prefer` and a side, a conflict is settled for that side where it has a value
  there. Code's styles are still changed by a person, but for a token swap that a render
  proves: settled against code, code gets its line or its swap, and what code has now is taken down as where code stands, so that from then on
  code is behind and not in conflict again. That holds for the rest of the same run too:
  once the other side is put back, what code has must not pass for a change code alone
  made.

A side's copy moves to the contract's value only once that side reads back that value.
That is why there is one copy per side: code's styles are mostly changed by hand, so
code can be behind for many runs, and must not pass for a change of its own in any of
them.

- **A change that has no value to change gets one of its own**, under the same proof: a
  declaration in the rule of that variant or a new rule after it
  ([0241](decisions/0241-a-line-for-one-variant.md)), a class in the text of classes that
  only that variant has ([0242](decisions/0242-a-class-for-one-variant.md)), or a line in the object or the
  template of styles that is for it in a script ([0247](decisions/0247-a-line-in-styles-written-in-a-script.md)). It is tried after
  what follows, for what that left open. A class a designer took back goes out again.
  Where such a try moves another value of the same part, it is tried again with that one held as it was
  ([0244](decisions/0244-what-a-change-brings-with-it-is-held.md)), and what is left by hand says what it would have moved.
- **Code's styles are edited first by one value for another, where a render proves
  it** ([0037](decisions/0037-a-token-swapped-by-trying.md) for a token,
  [0088](decisions/0088-a-plain-value-changed-by-trying.md) for a plain value). Among the
  changes code has to follow, sync takes those that go from one value to another. A
  token is looked for as `var(--old)`. A plain value is looked for as the contract has
  it (`12px`, `#2563eb`, `center`), as a word of its own in the value of a declaration
  whose property has the first word of the field's name in it, or of a custom property,
  and only for fields whose property takes the contract's value as it is: a size that
  hugs or fills, a place, and a value the stylesheet writes another way (`0.75rem`) stay
  by hand. What is written is made from the contract's value the way a new stylesheet's
  lines are, so nothing from Figma goes into a stylesheet as it came. Both are looked
  for in the component's own CSS Modules: a `*.module.css` in its bundle that
  the component's own file alone imports, where that file exports nothing else (a text,
  a number or true/false beside it does not count,
  [0091](decisions/0091-a-number-beside-the-component.md)) and no
  other imported stylesheet names it. A path the tool cannot resolve to a file (an
  alias, a package), in a file or in a stylesheet, counts as naming every stylesheet
  whose file name it ends in, and the line says so. A stylesheet that is not the component's alone
  styles something the trial does not render: nothing is tried there, and the report
  says why. A proven swap is written only into the text it was proved on. Each place is tried by itself: the stylesheet with that one token
  changed, in memory, and the whole component rendered again, every combination and
  state. A trial passes when everything code reads differently is a value code was
  asked to change, and is exactly what was asked. One value that moved without being
  asked, and it fails. The places that pass are tried once more together, and written
  when that passes too; else only the first. The report says
  `src/Button/Button.module.css: now uses --space-1 in place of --space-2 (line 7)`.
  A run without `--apply` tries too, writes nothing, and says what it would swap; the
  row for such a value then ends "in code sync changes it in the stylesheet",
  where it otherwise ends "in code it is changed by hand". With
  more than eight places for one component, none is tried. `dsc status` and `dsc check`
  try nothing.
- **A value can stand in a plain stylesheet, in a script or in a class**
  ([0173](decisions/0173-a-designers-change-lands-however-code-is-styled.md)). The trial is
  the one above; more places are found for it (`script-places.ts`). A plain stylesheet
  counts as the component's own under the same test, and only where no other file has one
  of its classes in a string. Of a script only the component's own statements count, and
  files beside it that it alone imports. A place there is a value in a template or an
  object, a number, or a class whose rule sets the field with the old value. A class can
  become up to five others, tried in turn. Where the project's build has yet to make the
  new class, the trial and the rest of the run are given the rule the build is expected to
  make, and the report asks for a build before the next run.
- **A place that could not be judged is named.** A trial that moves nothing proves
  nothing: the old token may stand under a media query, in a state the reader does not
  force, or in a rule that never wins. Such a place is not swapped, and the report says
  where it is and why, under "Needs attention":
  `src/Button/Button.module.css still uses --space-2 on line 31: changing it alone changed nothing the tool renders (...), so it was not judged and is left as it is.`
  The same where there are more than eight places: the lines are named, and that none
  was tried. A place whose trial moved something nobody asked for is left without a
  word: it is not the place that was meant.
- **A contract that names no component in code gets one, where the setup file says how**
  ([0039](decisions/0039-a-component-from-a-template.md)). It comes from the contract as
  the run leaves it ([0048](decisions/0048-a-new-component-comes-from-the-contract-the-run-leaves.md)):
  Figma is read and the first look decided before any code file is made, and the
  contract takes what that merge gives it. So the component, its stylesheet and the
  stylesheet's proof all come from one contract, also where a designer added an option
  or changed a value since the contract was written. Code is read again once the
  component is there. The React writer fills the system's
  template: the component's name, the members of its props type, its parameters with
  the contract's defaults, and one element for each part. Every element carries the
  component's name and its part's name (`data-scope`, `data-part`), which is how the
  part is found again whatever a person makes of its tag, and each enum and true/false
  prop is on the root as `data-<prop>`. The file is made only where none is, and kept
  only if the project's type check has no new error and the reader reads back exactly
  the contract's props, options and defaults; else it is taken away again in the same
  step. The contract then names the file and where each part is found. What the new
  component shows is where code stands, not something code says: its look is the
  browser's own, so every value of the contract's look is a line for a person, and
  none is a conflict. Without `--apply`, and in `dsc status` and `dsc check`, the report
  says which file sync would write, and the command ends with code 1.
- **A new component's stylesheet is written from the contract, where the setup file names
  one, and only what a render reads back exactly is kept**
  ([0040](decisions/0040-the-look-of-a-new-component.md)). It is a CSS Module beside
  the component, written by the same writer. Each part has a class of its own on its
  element. A rule's selector is the part's own path from the root, each class a child
  of the one before (`.root > .body > .label`), so it reaches no other component. A
  `when` rule's conditions stand on the root inside `:where()`: a prop as its `data-`
  attribute with the option as a string, hover, a press and the focus ring as their
  pseudo-classes, the disabled state as the disabled prop's attribute, and the resting
  state as none of the states the contract has. `:where()` gives them no weight, so the later
  rule wins, as in the contract. A token is `var(--name)`, one declaration on a line,
  so the token swap can edit the file later. The writer writes only fields whose CSS
  property has the field's own name and takes the contract's value as it is, and three
  things with them: a flex box with a direction, every box starting as the contract's
  resting box, and an outline's style with its width. **A part's size is written as the
  reader reads it** ([0041](decisions/0041-a-parts-hug-and-fill.md)): a length as
  itself; a fill along the direction of the box above as `flex: 1`, across it as
  `align-self: stretch`; a hug as nothing, since a bare item hugs; the root's fill and
  hug as `display: flex` and `inline-flex`. A `when` rule says the whole size (the
  length or `auto`, and whether the part grows or stretches), because it may be taking
  any of it back. Which way the box above runs comes from the contract, where the rule
  gives the size; where that is a row in some combinations and a column in others,
  nothing is said of hug and fill. **The rest of the look is written too**
  ([0042](decisions/0042-the-rest-of-a-new-components-look.md)): a part out of the
  flow as `position: absolute` with its sides, its box as `position: relative`, held to
  the middle as `50%` with a `translate` back; the order of a box's layers as a
  `z-index` on each of its parts, written only where the order is not the contract's
  without it; a text cut off after some lines as the four lines of
  `-webkit-line-clamp`; gradients and shadows as the contract's text with CSS's colors;
  a picture as the way to its file from the stylesheet, only where the contract names
  the file and it is there. The file is made empty of
  declarations. Then everything is tried in memory: a declaration is kept only if the
  reader reads back exactly the contract's value in every combination and state where
  that rule gives it, round after round until nothing more goes. Only then is the file
  written, with every declaration a render proved, and the report counts the values
  written and those left `By hand`. **A value the stylesheet itself changed** (it
  agreed in the bare component and no longer does) is a `By hand` line like any other.
  The report names it apart, once, when the stylesheet is written: the part, the field,
  what it read before and what it reads now. It is where code stands, never a change a
  person made in code, so it travels neither to the contract nor to Figma. There is
  one declaration for each side and each corner, more than a person would write: that
  is what lets the token swap take one side alone.
- **Every other change of code's styles is one line under `By hand`**, said
  once for all the combinations it holds in:
  `src/Button/Button.tsx: change gap of root from {space-2} to {space-1} (every combination)`.
  Four sides or four corners that change the same way are one line, under `border-width`
  or `border-radius`. The rows of the report fold the same way.
- **A new option that code has not shown yet.** When the contract has an option that was
  never agreed with code (a designer added it, or a person wrote it), what code first
  shows for it is where code stands, not a change code made. Otherwise the bare look of a
  new option would win over the one the contract has. The last agreed copy remembers such
  an option until code has shown it, also across runs with no browser.
- **What a run drew is where Figma stands.** After drawing, Figma's copy takes what Figma
  reads back for the addresses just written, also where Figma could not take a value as it
  is. The difference then shows as a difference, not as a change a designer made.
- **Two rounds.** `sync --apply` first gives Figma its properties and variants, and draws
  the look in a round of its own, once they are there. In each round it writes the
  contract, edits code's props, sends Figma its changes, reads what it changed again and
  decides again. The last agreed copy is written at the end. When Figma does not take a
  change, the report says so and nothing more is sent to Figma for that component in the
  run.
- **A set paired by hand** agreed to nothing, so every value it has that differs from the
  contract is a conflict. `--prefer` settles them for one side
  ([0034](decisions/0034-prefer-a-side-in-a-conflict.md)).

## What the report says

What is broken comes first: `Needs attention`, then what was written, what differs, what
would be written, then counts per component of differ, match and can't compare, then the
facts that could not be compared and why, then what is not carried. The first line says
whether Figma was read. The values of the tokens have a section of their own, `Tokens`,
once for the run ([0161](decisions/0161-a-tokens-new-value.md)): what differs, what
was or would be written, and what has no comparison. Right after the first line, one line for each font the code names that the
machine does not have (`This machine does not have the font Inter. ...`). After the sections one line counts components: blocked, with
differences, waiting on you, in agreement. `dsc sync` adds a last line: that nothing was
written and `--apply` writes it, or that there is nothing to write. Lines for a person
start with `By hand:` and stand under `Needs attention`, in the dry run as after
`--apply`. A row that sync cannot settle (code's styles) is under `Needs attention` too,
never under "dsc sync --apply settles these". The run that makes a new component set says
to look at it, right under the line for the set, with the counts "0 differ" leaves out
([0087](decisions/0087-a-new-set-is-to-be-looked-at.md)):
`Look at it beside the component: 170 values could not be compared and 12 things are not carried (both listed below). "0 differ" does not count them.`

The look says the same thing in many combinations, so it is told once per part and field,
with where it holds: `size=sm, state=hover`, or how many of all combinations. A look the
contract does not have yet is one line per part.

## Named gaps

Each of these is reported by name where it occurs. None is dropped silently.

### The interface

| Gap | Reported as |
|---|---|
| A default that code gives somewhere other than the component's parameters (the first real system keeps a table of its props, with their defaults, beside each component) | can't compare, as for any default the reader cannot see, and the new contract takes the prop's first option as its default. Where code's default is another option, the contract is wrong about it, and only the can't compare line points there. Seen on 2026-12-08: a badge whose variant is `soft` when left out, in a contract that says `solid`. |
| A prop that takes text or a table (a margin that takes one step, or a step for each screen width) | `not carried`, with the reason `content other than children`, which it is not. Seen 406 times in the first reading of a real system. |
| A size stated below the part's own least size (`width: 1px; min-width: 48px`, a label hidden from view) | Read as the least size, which is what the browser lays out. Read as stated until 2026-12-11, the contract said 1px, Figma held the layer at 48px, and every sync wrote it again. |
| The mounts of a component with many elements, some thousand of them | Taken back from the browser a hundred at a time. In one answer Chrome refused them (`Object is too large to be returned by value`) and the look was not read. |
| A prop that only some shapes of a union props type have (a tag that is plain in one shape and can be dismissed in another) | Read as a prop that may be left out, where every shape that has it gives it the same type ([0069](decisions/0069-a-prop-some-shapes-have.md)), and said under `not carried`. Where the shapes give it different types it is not read. Until 2026-12-11 none was read, and the second system's Tag was drawn with no text. The component gets the props of every shape, also those that do nothing on it: name them in `code.attributes`. |
| A prop that takes what React can show: a text, a number and true/false alike (`labelText`, `helperText`, `fallback`) | A text prop, shown with a sample text made from its name, or with the contract's own words for it (0099), like every text prop ([0068](decisions/0068-content-given-as-a-prop.md)). Until 2026-12-11 it was `not carried` as `content other than children`, and 8 of the 20 beta components were drawn without their label. A prop meant for an icon or a badge gets the text too: name it in `code.attributes`. |
| A prop that takes one of its options, or a table of them with one for each screen width (`size` in the first real system) | The prop is a choice of its options ([0060](decisions/0060-a-prop-that-takes-a-table.md)). The table is `not carried`, said once a prop: "it also takes a table of its options (initial, xs, sm, md, lg, xl), and the table is not carried". A component used with a table is read as if it took one option. Text, a number or true/false beside a table is still "an object or mixed type". |
| `ref` or `key` among a component's own props (a system that types its components for any element declares `ref` there) | `not carried`: "React's own, which is no prop of the component". Until 2026-12-10 `ref` was read as a text prop and given a sample text, and React refused the render: 11 components of the second system, its Button among them. |
| A field's `placeholder` where the component also has a prop for its value | Every text prop is mounted with words, and a browser shows the value and not the placeholder: `placeholder: no combination shows its text`, and the line says to name the prop of the value under `code.attributes`. The set is then the empty field with its placeholder. |
| A text prop that is an attribute and not something shown (`href`, `target`, `rel`, `locale`) | Named in the setup file under `code.attributes`, it is `not carried`: "an attribute (code.attributes in the setup file), which only code can express" (0063). Not named, it is read as text and given a sample text like any text prop, and a button given an `href` is then rendered as a link in every combination. The report says each text prop whose sample text no combination shows: "no combination shows its text. If it is an attribute, name it in the setup file (code.attributes)". A text the browser shows inside a field (`placeholder`, `value`) gets that line too. |
| `children` that the component gets from React's own types (`ComponentProps<'kbd'>`), not from a type of its own | Read where the contract has a prop bound to it. A new contract tries it: kept where a mount shows its sample text; where none does, or the component does not render with it (an `<input>`), the component is rendered again without it and the prop is counted among the props declared outside the project (0064). A contract made before 2026-12-10 has none: a set drawn from it is an empty box, with every value a match. |
| A true/false prop that only code can express and that changes what is rendered (`asChild`) | Read as a true/false prop and drawn as a property in Figma, unless the setup file names it under `code.attributes`. With `children` given, the first system's components throw in every mount that has it on ("Slot failed to slot onto its children"), and the report says how many mounts did not render. |
| A font family Figma does not have (`-apple-system`) | "Figma cannot follow yet": the line names the family and the key (`figma.fonts`, 0065). Until the setup file names a stand-in, the text is drawn in Figma's own font and its family differs. |
| A required prop that is a list or an object (`items`, `rows`) | `not carried`, and the component is mounted without it. Where code reads it without a check the render stops (`Cannot read properties of undefined`): 8 components of the second system stop that way, 7 of them with such a prop not given; the eighth was not looked into. |
| A default the reader cannot see (an enum or text prop with no plain default written, or a required prop) | can't compare. A true/false prop that may be left out reads `false` when no default is written. |
| Functions, numbers, objects, content other than `children` | not carried |
| Props declared outside the project, including inherited `aria-*` | counted, not carried |
| A prop that takes a component, named under `code.slots` (an icon) | A true/false property that shows the layer, and an instance swap on it whose default is the component it is shown with (0168). Where that component's options change with this one's, the layer has no swap: a swap shows one component in every variant. Which component a designer swaps in where the set is used is theirs. |
| An instance swap in a set a designer drew, on an instance whose set has a contract | The prop that shows the layer, or the box it is in, takes a component (0168). One with no property that shows it is a slot that is always given something (0196) |
| What a slot of a component in another is given (0201) | The id of the contract it is made by, on both sides. Something no contract in the folder is for: can't compare, with the component and the prop named. |
| Figma's own slot property | A slot prop with `"open": true` in its Figma binding: the instance stands in a frame tied to the slot property, and is read through it (0248). A slot of a designer's with more than one thing in it is not carried |
| A Figma state that is not one of the four | not carried |
| The state the default variant is drawn in | not carried; left as the designer drew it |
| A true/false or text property in Figma whose code name is the disabled prop | not carried; draw it as an option of the state property |
| Two properties, or two options of one property, whose Figma labels give the same code name | the second is not carried |
| Two props, options or states in a contract that would get the same name on one side | blocked, by name |
| A prop that is true/false on one side and text on the other | Figma cannot follow yet; change it by hand |
| A true/false prop whose property in Figma is a variant with the options `True` and `False`, or the other way round | a fact that differs (`figma/kind`); sync changes the side that did not change |
| A prop that is an enum on one side and true/false or text on the other | Figma's property is not taken for the prop (not carried: its code name is already used), so the prop reads as missing in Figma: a conflict or a removal. Change both sides by hand. |
| Removing the last variant property of a set | Figma cannot follow yet; do it by hand |
| A component whose props are a union of shapes | only the props every shape has are read; the others are not carried, by name |
| A code edit the type check will refuse | status and the dry run still say "sync adds it to code"; `sync --apply` then lists it under `By hand` |
| A source file that starts with a byte-order mark | never edited; on the change list, by hand |
| A contract written by hand and synced with Figma before its component is written | a prop that code lacks is then a conflict, not something to add to code. Add it in code by hand. A component is written from a contract only where the contract names none and the setup file has `code.create` (0039). With nothing agreed yet, sync adds the prop to the props type instead. |
| Class components | blocked, by name |
| Renaming a prop in code | read as one prop removed and one added. Rename it in the contract (`bindings.code.prop`) instead; code then gets it on the change list. |
| Changing a prop's type in the contract | true/false to text or back: on the change list, by hand. To or from an enum: on the change list when Figma is not read; with Figma read it is a conflict until the Figma property is replaced by hand. Change `bindings.figma.kind` and the default with the type, or the contract is blocked. |
| A component with no props or states that Figma can show | drawn, as a component with no properties, where its contract says a look (0170). Where it says none, nothing is made, and "Not carried" and Paste say so. |
| A contract pasted into a file that lacks a variable for one of its tokens, or a picture it shows | Paste draws nothing and lists them. Make the variables first (a sync from code makes them), or paste where they are. |
| A contract copied in the plugin, saved in a repo | Its id has no prefix. Its names are the ones the set was last written under, or the defaults for a set nothing was written to. The window says which. `generate --from figma` writes the repo's own. |
| A contract pasted onto a set where a designer renamed a property or an option, or added one, and the contract would add one too | Paste draws nothing and names both: what it would add may be what was renamed. `dsc sync` tells them apart by the last agreed copy. Seen on 2026-12-06 before the guard: "Size" renamed to "Scale", and the set's own contract added a second "Size" (90 variants became 270). |
| A contract that names no component in code, where the setup file has no `code.create` | not read in code: the contract is compared with Figma alone |
| A contract that names no component in code, where the setup file has `code.create`, before `dsc sync --apply` | needs attention: code has no component for it yet, and sync writes one |
| A new component whose file is there already | needs attention: nothing is written over it, and the words say what to do for each thing the file may be (name it in the contract where it is this component, with the lines to write; move it; delete it if a run that was cut short left it). That component is not written, the run goes on with the others, and it ends with code 1. |
| A contract with no parts (no `anatomy`) that names no component, where the setup file has `code.create` | With a set in Figma: its parts are taken from the set and the component is written from them, in one `dsc sync --apply` (0048). With no set that the run read: needs attention, nothing is written, and the line says to write its parts into the contract first. |
| A new component whose name gives no identifier ("2 up"), or whose file does not read back as the contract (a template that leaves a place out) | needs attention, with the reason. No file is left. |
| A new component whose file could not be written (its folder cannot be written to), or whose check threw once the file was there | needs attention, with the error as it came. It is not said as "is there already": only a file that is there is. No file is left, and no folder the write made. |
| A setup file whose `code.create.template` is not a file that is there | code 2 from every command, when the setup file is read, with the path. |
| A drawing in a contract a new component is written for, whose markup has a style or a class of its own, or a brace (Figma writes a mask with a style) | needs attention, by part: no element is written for it, and the line gives the mark to add it with. Its values read can't compare in code until a person adds it. Any other drawing is written as its markup, with the part's mark on its `svg` element and JSX's names for its attributes ([0082](decisions/0082-a-drawing-a-designer-made.md)); the new stylesheet gives it its color and its size, with `flex-shrink: 0` beside the size, because a browser shrinks an `svg` in a full row to the size its markup has and no layer in Figma shrinks. |
| The look of a new component, where the setup file names no stylesheet | `By hand`, value by value: the component has no styles. |
| In a new component's stylesheet: a background with a picture the contract names no file for (one over 4 MB, or that Figma no longer has: 0206 writes every other), or a file that is not in the setup file's folder | `By hand`, the whole background of that part, its gradients too. Needs attention, before the component is written and when it is: put the file in the folder and name it in the contract before the "#" of its hash, or write the background into the stylesheet afterwards. |
| In a new component's stylesheet: a side held to the middle whose way back (`translate`) no rule gives for all its combinations | `By hand`: the render does not read it back, so it is not kept. |
| In a new component's stylesheet: a size that hugs or fills under one rule, where the box above is a row in some of the rule's combinations and a column in others; a root that fills in height | `By hand`: nothing is said of the hug or the fill, and no guess is made. A length is still written. |
| A value the stylesheet's trial does not read back exactly | `By hand`: its declaration is not kept. The report counts them. The proof is made in one space, the contract as the run leaves it: a combination the run's own merge took away is not asked for, and a reading that is missing where one must be ends the proof by name. The count is of values of the look, and nothing else. |
| A value a new stylesheet could be given in a form a browser drops (`#rrggbb/0%`), or a generic font family | written from the form the contract's check reads: `transparent`, and the keyword without quotes. In quotes it would be a font of that name; the reader keeps such a name in its quotes, so the two never read alike. Every value is built by the writer from that form, so no line a parser would drop goes into a stylesheet. |
| What the proof by render cannot catch | where the reader makes two computed values into one word, a declaration that gives the wrong one of the two still reads back. The pairs the reader has: the first family of a font list for the whole list; `start` for `left`; the words a box's alignment has for the start (`normal`, `stretch`, `start`); `clip`, `auto` and `scroll` for `hidden`; any color with no alpha for `transparent`. The writer writes none of these but in the contract's own word. |
| A value a new component's stylesheet itself changed: right without it, wrong with it (a block that filled its row, in a root that the contract makes a row) | `By hand`, and needs attention once, when the stylesheet is written: the part, the field, what it read before and reads now. Everything a render proved is still written. Seen on 2026-12-06 with a copy of the Alert and of the Toast. |
| A new component whose template does not import the stylesheet as `styles`, or imports it from another place than the setup file names | needs attention, with exactly that reason. Both files are taken away again. |
| A new component whose look did not come back in the run that would write it (no browser, more mounts than the reader takes, a component that does not build or throws on the page) | needs attention, with the true reason: the reader's own, or the template where it is the template's. Nothing of it stays: no component, no stylesheet, no binding. A new component is written only in a run that read its look, because its stylesheet is written in that run and no other. A run that can read the look writes it. Code 1. A component with more combinations than the reader mounts (6,000) can therefore never be written by the tool: write it by hand and name it in the contract. |
| A change of code's styles that is not one token for another (a plain value, a new declaration, one taken away) | `By hand`, one line. |
| A variable with modes (light and dark), written as a token for a new component (0077) | The token gets the one value the variable has on the layer that was read. Code gets no second theme. With the mode named in `code.modes` the next run says that its value differs there, `By hand`: the stylesheet has no declaration for it (0161). |
| A token's value changed in Figma where its declaration is made of other ones (`var(…)`, `calc(…)`), is in a stylesheet a build makes, or also gives another token or mode its value (0161) | `By hand` under "Tokens", with the reason and the line. |
| A variable that takes its value from another one, where the token changed in code (0161) | `By hand` under "Tokens", with that variable's name, unless code has a token for that one too: then its value is written, and this one follows. |
| A mode named in `code.modes` that a collection other than the tool's own does not have (0161) | Not compared there, under "Tokens", with the tokens it holds for. |
| A mode Figma refuses (the plan's limit of modes in a collection) (0161) | Under "Tokens", in Figma's own words. The other values are written. |
| A token a set starts to use after its component was written, or one whose variable's name is no name for a stylesheet (it has a dot or a bracket) | `By hand`, as before: a token is written only with a new component, and only under a name a stylesheet can have. `figma.variables` can give such a variable another name. |
| A new component for a set with layers a designer drew (an instance, a vector, an ellipse, a group: an icon, a check mark, a spinner, a slot) | One that shows one color and holds no text, picture, gradient or blend mode is a drawing ([0082](decisions/0082-a-drawing-a-designer-made.md)): it gets a part with Figma's own markup of it, its color as the text color, and is written into the component. The contract then holds the markup as code shows it. Any other such layer gets no part, by name, when the contract is made, and so does a drawing that is hidden in every variant it is read from (Figma gives no markup for a hidden layer). The component is written without those and can read "0 differ": look at it. A frame that hugs such a layer and nothing else reads the size it stands at ([0080](decisions/0080-a-box-that-hugs-what-is-not-read.md)), as an empty box does in code: a card with a slot is written at the size the designer's placeholder gave it. One layer name is one drawing: where another variant has another icon under that name, the component shows the first. An icon a person chooses (an instance swap) is no prop, and a spinner does not turn. Seen on 2026-12-12 on ten sets of a kit. |
| A rectangle a designer drew ([0079](decisions/0079-a-rectangle-is-a-box.md)) | It is read as a box with nothing in it, and gets a part. Nothing is written to it: a difference that would be is said by name (`its layer in Figma is a shape`), and changed in Figma by hand. One with a blend mode gets no part. |
| A frame in Figma that has no auto layout ([0081](decisions/0081-a-frame-with-no-auto-layout.md)) | It is read at its size in pixels, and a layer in it as one out of the layout: where its constraints hold it, "fill" along a pair it is held to on both sides. Its direction, gap and padding stay can't compare (`it has no auto layout`). **Read only:** a place or a "hug" the contract gets later for a layer in such a frame is not written to Figma, and the variant stays in the count of those not drawn as the contract says. In a set the tool drew, a designer who takes the auto layout off a frame has changed its sizes and places: the contract takes them, and code gets them by hand. |
| A layer that has another name in some variants of a set a contract is made from | It reads as two layers, each missing where the other is: two parts, each not displayed where its layer is not ([0078](decisions/0078-a-layer-some-variants-do-not-have.md)). |
| Hover on a component that is disabled, in a stylesheet the tool wrote | The contract's states are apart, and a browser's are not: a hover rule is written so that it does not hold while pressed (the reader presses with hover on, so a render proves it), and nothing keeps it from holding on a disabled component, which no render shows. |
| A token swap where no single place gives exactly what was asked (one corner of four, one size where the declaration serves all) | `By hand`: the trial moved values nobody asked to change. |
| A value swapped in a stylesheet that is not the component's alone (another file of the project takes it, by an import, a require, an `import()` or a re-export; the component's file exports something besides the component that is rendered; another stylesheet names its path, to build on it; or it lies outside the setup file's folder), or where the token is written with a fallback (`var(--x, 8px)`) | `By hand`: nothing is tried there. For a CSS Module of the bundle that is not the component's alone, needs attention too: which stylesheet, on which lines, and why; more than three for one value are one line, with the first three named ([0261](decisions/0261-other-stylesheets-in-one-line.md)). |
| A token swap with more than eight places to try in one component | `By hand`: none is tried. Each trial renders the whole component once more. |
| A contract that is bound to no set, pasted on a page with more than one set the tool made for it (a designer duplicated one) | Paste draws nothing and says how many there are. Delete all but one, or bind the contract to the one that is meant: Copy on that set gives its node under `bindings`. Seen on 2026-12-06 before the guard: Paste drew on the first on the page and said nothing of the copy. |
| A contract pasted onto a set that neither sync nor Paste ever wrote to, where it would change properties, variants or options | Paste draws nothing and says that the set's names are not known. `dsc sync` is the way for that set; after it wrote to the set, Paste knows the names. Reading leaves no note, so `generate --from figma` and a sync with nothing to write do not make a set known. |
| Settling one conflict for code and the next for Figma in one run | `--prefer` names one side for the whole run. Name the components and run twice, or edit a side. |

### The look

| Gap | Reported as |
|---|---|
| No browser was found; a component cannot be bundled or mounted; it needs more than 6,000 mounts and its contract does not say how far it reaches (0056) | needs attention, with the reason; the look in code reads can't compare |
| A look with more than 6,000 combinations of options and states. Seen where a contract made from code was paired with a set that has other props: every prop of both sides multiplies, unless the contract keeps a prop on one side ([0054](decisions/0054-combinations-that-do-not-multiply.md)) | blocked, with the count and the props that multiply (`radius 5 × color 26 × variant 2 × size 9 × fallback 3`; with something kept on one side, each side's own: `in code …, in Figma …`). Nothing of it is compared or written. Before, the run ended with the heap full. |
| A prop, or options of one, that the contract keeps on one side (`only`, 0054) | `not carried`, once, for the other side: "the contract keeps this prop in code alone, so Figma is not given it" |
| The combinations beyond a contract's reach (`reach`, 0056) | `not carried`, once: "the contract holds 1575 of its 7800 combinations of options and states: those with at most 2 props away from rest". The others are in no count: not read, not compared, not drawn. |
| A variant in Figma that is further from rest than the contract reaches, counted in the props code also has | `not carried`, for Figma, with how many there are. It is not read and not written. |
| A part the contract keeps on one side (`only` on the part, 0057), and the parts under it | `not carried`, once a part, for the other side: "span-3: the contract keeps this part in code alone, so Figma is not given it". Its values are in no count for that side. |
| A set the tool would have to make with combinations beyond the contract's reach | needs attention, under "Figma cannot follow yet", with both counts and what to do: no variants are made. |
| A part that a true/false prop shows, in the combinations at the edge of a contract's reach that have the prop off | `not carried`, once, with how many such parts there are: no side has a word on it there. |
| A new component (`code.create`) for a contract that keeps a prop or an option in Figma | needs attention: it is not written, with the prop. Its stylesheet would have to leave out the rules that hold only in Figma. |
| A component that throws in some of its mounts | needs attention ("read only in part: N of its M mounts did not render"); those values read can't compare |
| Variants Figma has not drawn yet, or a part's layer that is gone | a difference ("Figma has N variants that are not drawn as the contract says yet"); sync draws them |
| A style change that code needs | by hand, one line per change |
| Hover, active or focus-visible changes nothing the look carries (the browser's own focus ring), in any combination: a state that shows only while a true/false prop is on counts, held against the same mount at rest | the state is not added from code. Where the contract or Figma lists it, code reads can't compare; where no side lists it, nothing is said about the state. |
| An outline that is not solid | can't compare |
| A hover, active or focus-visible state taken out in Figma or the contract while code still styles it | in code it is taken out by hand: `By hand: ... take out its :hover styles` once the contract has let it go |
| A state code no longer styles | can't compare. Code never removes a pointer state; take it out of the contract by hand. |
| A shadow on a text | not carried, by part |
| An effect on a text, a border that is not inside | not carried, by layer |
| A part whose root is not displayed in a combination (`display: none` on the component's own element) | Figma cannot follow yet, by part: a variant's own frame cannot be hidden in one variant, so it stays shown there. |
| A drawing or an image that is not displayed, by itself or with a part that holds it | read at the size it has in the nearest mount that shows it (0047). Where no mount shows it: can't compare for its width and height, because it comes with the size it is laid out at, and it is laid out at none. |
| A size that is a share or a sum (`50%`, `calc(...)`, `min-content`) in code | can't compare, with the value. A percent of a box whose size is set in pixels (itself, or in percent of one that is, up to the component's own element) is the pixels it comes to ([0107](decisions/0107-a-percent-of-a-box-set-in-pixels.md)). So is a width or a side in percent of a box that fills, through every box that fills, up to the width the component is shown at ([0125](decisions/0125-a-percent-of-a-box-that-fills.md)). Of a box that hugs, of one that fills a component with no declared width, and a height in percent of a box that states none, it stays can't compare. |
| A frame in Figma with no auto layout that is not inside one | can't compare for its width and height |
| A frame in Figma with a visible effect that is not a plain shadow (a blur, a shadow with a blend mode); a shadow in code whose color the browser does not print as `rgb()` | can't compare |
| Two decorations at once, an overline, small caps; a text in Figma with more than one case, decoration or alignment | can't compare |
| An element in code, or a layer in Figma, that is no part of the contract | not carried |
| A pseudo-element whose content is not one piece of words (an image, a counter, quotation marks) | not carried, by part |
| An element out of the flow that is placed against the window (`position: fixed`), or against an element outside the component | can't compare for its four sides. One placed against an element further up in the component has the sides it comes to in the box it is in ([0174](decisions/0174-placed-against-a-box-further-up.md)). |
| A pair of sides of which neither is stated (`top` alone: nothing says where it stands from left to right) | can't compare for that pair |
| A side that is not pixels (`calc(...)`, a percent), unless it is `50%` with a shift back by half the element's size, by `transform` or by the `translate` property (which Tailwind's `-translate-y-1/2` writes). So the middle by other means: both sides stated with `margin: auto`, `calc(50% - 8px)`, a flex box that centers an element with no side stated. | can't compare for that side. A side in percent of a box whose size is set in pixels is the pixels it comes to (0107), but for `50%`, which is left to the reading of the middle. |
| In Figma: a layer out of the layout, or in a frame that has no auto layout, that is held to the middle and does not stand there, or that scales with its frame | It reads the place and the size it stands at, or is held to both sides where it covers its frame (0205). Nothing says that it scales: where its component stands in another at another size, code keeps the pixels and Figma scales the layer, and only the pictures of that other component say so (a kit's Slider in a table cell: its bar is 75px wide in code and 71px in Figma). |
| In Figma: a box whose layers are not in their own order, in a variant where one of its parts has no layer (a designer deleted it) | The part is not displayed in that variant ([0078](decisions/0078-a-layer-some-variants-do-not-have.md)): a designer's change, which the contract takes and code gets by hand, and no layer is made. The order is can't compare there, with the layer's name. A person who says in the contract that the part is shown gets the layer drawn again, and the order reads again after that. |
| A part out of the flow that lies under a part in the flow, which comes before another part it lies over (a label lifted with `z-index` over an overlay, before a second label that is not) | not carried, by part: it is drawn over both. Its one place among Figma's layers cannot be over the one and under the other, because the parts in the flow keep their order. |
| `overflow` with two values that differ (`hidden auto`) | can't compare |
| A text whose lines are limited while what is over them still shows (`-webkit-line-clamp` with `overflow: visible`); in Figma, a text that is cut off at its height, with no number of lines | can't compare |
| A `transform` or a `translate` on an element in the flow; a `transform` that scales (other than to nothing, 0102) or skews; a `translate` with depth; `scale`; a `rotate` beside a `transform`, or not in degrees | not carried, by part. The part's `rotate` is then can't compare, and so it is for a turn of a part in the flow where a browser leaves other room than Figma: by 45 degrees, say, or by 90 of a part that is no square and has no margins that make up for it ([0233](decisions/0233-a-turn-in-the-layout.md)). |
| A turn of a text | not carried: `rotate` is a field of a box and of a drawing ([0100](decisions/0100-a-part-that-is-turned.md)). |
| A designer's turn of a layer | Read, and a `By hand` line for code, as every style but a value swapped in the component's own files. A layer in an auto layout that is turned by 90 degrees takes the room of the turned box; a new stylesheet gives the part margins for that (0233). |
| Two or more items of one flex box that fill it along its direction, where the browser did not lay them out evenly: items that grow from what is in them (`flex-grow: 1` with no basis of 0, which `flex: 1` has) with more in one than in another, items that grow by different shares, an item with more in it than its share | can't compare for their size along the box, with the reason: Figma draws parts that fill evenly (seen on 2026-12-06: 200 and 200 in a frame 400 wide, with texts 14 and 185 wide). An item that grows alone reads `fill`. ([0043](decisions/0043-parts-that-fill-unevenly.md)) |
| A column that wraps, a row that wraps upward (`wrap-reverse`), and lines packed another way than the items in them (`align-content`); on an item of a flex box, a `flex-basis` the size is not read from (a percent other than `0%`, a calculation), a `flex-shrink` that is neither `0` nor `1` | not carried, by part, with the value. A basis in pixels, of `0%` or of `content` is read as the length the item states (0046). |
| A `filter`, a `backdrop-filter`, a `mix-blend-mode` or `background-blend-mode`, a `clip-path` (but a polygon on an empty box of one color, which is a drawing: [0230](decisions/0230-a-box-cut-to-a-shape-is-a-drawing.md)), a `mask-image` (but one SVG written into the stylesheet, whole and in the middle, on such a box: [0271](decisions/0271-a-box-masked-by-a-drawing.md)), a `border-image-source`, `visibility` that hides where something in it shows again (anything else it hides reads `opacity: 0`, which keeps its room as it does: [0122](decisions/0122-what-visibility-hides-has-no-opacity.md)), a `writing-mode` that is not left to right in lines | not carried, by part, with the value |
| What else the look has no field for and shows (0049): `order`, `zoom`, `contain`, `isolation`, `column-count`, `object-position`, `content-visibility`, `overflow-clip-margin`, the scroll bar's width and gutter, `background-clip`, `background-origin`, `background-attachment`, a mask on the border, a list item's marker (`list-style-type`), `unicode-bidi` that overrides, `align-content` in a box that has lines, the gap between the lines of a row that wraps, a decoration's style and thickness | not carried, by part, with the value (cut short after 80 letters) |
| The same, for what is handed down to everything in an element: `white-space` that keeps a text on one line (`nowrap`, `pre`) with no ellipsis, `accent-color`, `image-rendering`, a fill color for the letters that is not their color, a stroke on the letters, `font-synthesis`, `font-stretch`, `font-kerning`, `font-optical-sizing`, `font-size-adjust`, `font-palette`, the font's variation and feature settings, `font-variant-numeric`, `font-variant-caps`, where an underline lies (`text-underline-offset`, `text-underline-position`, `text-decoration-skip-ink`), `text-emphasis-style`, `text-combine-upright`, `text-indent`, `word-spacing`, `tab-size` in words kept as written, `line-break`, `word-break`, `hyphens`, `text-wrap-style` | not carried, with the value, on the part where it starts: one line, not one for every part under it. A line leaves the watch as carried only where the call that reads the carrying fact says so there: `white-space` where a text part reads that element's `line-clamp` as 1, an auto margin where a side reads `center`, a shift where the part's sides read values along each way it moves and one of them is stated. |
| `display: contents`; an inline box with a padding, a background or a border that breaks over several lines; a token for a length in a shadow | not carried, by part: `it has no box of its own in code (display: contents), and is read as one`; `it breaks over 3 lines in code, each piece with the padding, background or border`; `its shadow takes space-1 in code, and a token in a shadow is not carried: the shadow has the plain value` |
| A part that would fill across its box and is not laid out as large as the room the box has (a width of `100%` with paddings on top of it, a float, an item of a row that wraps); a part that would hug and is narrower than what is in its flow (0046, rule 10) | can't compare for that size, with both numbers or with what happened. What runs past a part is measured over what lies in its flow, with transforms off: a badge placed on a button's corner, a child a transform or a `position: relative` moves, or one a margin below zero pulls out is not in it. |
| A font the machine does not have, or one the page declares that has not come after three seconds | one line per family at the top of the report; can't compare for the room of white space in a row with that font and for a corner in percent of a box whose size comes from words in it |
| A part held to the middle of its box by auto margins and moved from there by a `transform` or a `translate` | can't compare for that side, with the reason; the shift is named as not carried |
| A table cell that places what is in it by `vertical-align: middle` or `bottom` | can't compare for where its items stand |
| A row written right to left (`direction: rtl` on a flex row or on a line of inline items) | can't compare for its direction. A reversed row written right to left runs from the left and reads `row`; a reversed column written right to left is can't compare. |
| An element placed against a box that holds it without a position of its own (a `transform`, a filter, `perspective`, `contain`, `will-change`) | can't compare for its four sides, with that reason. Carrying it waits. |
| A size an `aspect-ratio` leaves open, where the other size is not in pixels, or the browser did not lay the part out as the ratio says (it is stretched, or what is in it pushes it) | can't compare for that size. Where the other size is in pixels and the ratio holds, the size is carried in pixels. |
| A `font-style` that leans by an angle (`oblique`); in Figma, a text with more than one font | can't compare |
| A font that has no italic for the weight, in the Figma file | needs attention, by name. The text is left upright. |
| In Figma: a rotation, a blend mode, a column that wraps | not carried, by layer |
| A set in Figma whose name has no letter or digit a file can be named with (a name in another script, or only signs) | `dsc generate --from figma` refuses it by name: a contract's file and id come from the set's name in ASCII letters and digits, and such a name gives none. Nothing is written for it. Rename the set. |
| A layer of a set whose contract is made from Figma that is not a frame, a text or a drawing of one color (0082), or is a drawing the tool made (its markup is not read back), is another kind of layer in some variants, shares its name with a layer beside it, has a name that the tool's mark gives to another layer beside it, or is a text with no words | no part. A layer the tool marked is found by its mark, as the reader finds it, also after a designer renamed it. Named, with why, and counted for the set: `1 of the 9 layers of its default variant got no part: ...` |
| That a component's own frame fills, in a contract made from Figma | not known: Figma has no word for a variant that fills. A frame that hugs reads `width: hug`, and one drawn at a width reads that width (`width: 320px`), which is how the tool itself draws a root that fills with a width declared (0050). A person writes `width: fill` on the root, and for a frame drawn at a width also `shown-width` with that width. |
| `position: relative` with a side stated: the element is moved from its place | not carried, by part. It reads as in the flow. |
| An element or a pseudo-element in the line that is not on the baseline (`vertical-align: middle`) | can't compare for the direction of its box |
| The elements among words that are read as one text (`Press <kbd>Esc</kbd> to dismiss.`) | not carried, by part, with their tags: their own styles (bold, a color, an underline, a background) are not drawn. The words are. |
| The picture of an `img` that is no file of the bundle (an address on another site, a path the bundler does not see) | not carried, by part. The image is a box with its size, so the layout is right. |
| A picture larger than 4 MB; a picture Figma does not take as a fill (SVG, WebP) | can't compare, with which of the two it is. It is not sent. An SVG file used as a picture is not drawn the way an inline SVG is (a drawing, 0010): it stays a picture Figma does not take. |
| A picture that leaves room free in its box and neither fits nor stands in the middle: `background-size` in pixels or percent that is smaller than the box, `no-repeat` with no size in a larger box, `object-fit: none` or `scale-down` with a small picture; in Figma, a crop that is turned or shows room beside the picture, or a tile at another size than its own | can't compare, and for code's picture a line by the component's name in the first lines of the report (0131, added to on 2026-12-13): the set does not show it. One that leaves no room is carried since [0214](decisions/0214-a-cropped-picture.md). |
| A drawing in code whose shapes are not the contract's | not carried, by part. The size its `svg` element is laid out at is no part of that: it is carried by `width` and `height`, so an icon an option sizes gets no line. |
| A drawing with a shape its styles change beyond its paint: moved or turned (`transform`), given another form (`d`, `r`, `x`), a filter, a clip or a mask | can't compare, every field of the drawing in that combination, with the properties named. The markup does not carry it. A shape its styles hide (`display: none`, `visibility: hidden`), by itself or with a group that holds it, is left out of the markup, as the browser leaves it out, and takes no part in that comparison. |
| A row of inline items whose line is spread over the width (`text-align: justify`) | can't compare, for where the items stand |
| A contained picture that repeats in the room it leaves free (`background-size: contain` without `no-repeat`) | can't compare, with that reason. A covering picture leaves no room and is carried. |
| A part whose layer in Figma is not of the part's kind (a designer's frame where a text or a drawing should be), where something is to be written to it | Figma cannot follow yet, by part, in the words the reader uses for it. Nothing is written to that layer, in a new variant either. |
| A layer in Figma that stands where a drawing should be and is not one the tool made (an instance of an icon, a vector) | Read as a drawing where it shows one color (0082): its color, size, opacity and whether it is displayed are compared, its shapes are not, and nothing is written to it (a difference Figma should take is named, to change by hand). With more than one color, a text, a picture or a blend mode in it: can't compare. |
| A true/false prop that is a true/false property in Figma and changes a style, or takes a part away that no `visible` names | not carried. For a style, the line says how to make it a variant: `"kind": "VARIANT"` on the prop. |
| A true/false prop that shows a part and also changes the look | showing the part is carried. What the prop changes besides, on the box around the part and on the parts beside it, is not carried, by the prop's name and field by field, with how to carry it: as a variant. |
| An enum prop that becomes a true/false prop, or the other way round, while Figma still has the old property | differs: Figma's property is read as what it is, never as the switch the contract now expects under its name. A true/false prop is drawn as a variant only where someone declared that for it; what an enum carried is not that. Where it is declared and Figma still has the enum's property under the name, nothing is written: the plan names it, `"Size" is a variant property with options of its own in Figma, and a true/false prop in the contract; replace it by hand in Figma`. |
| A switch a designer removed, with a variant property added in the same step | a removal and an addition. It is a rename only where the variants show it: more than one of the old options is still there on the same variants. |
| The full-width form of a component (`width: fill` on its root, under a prop drawn as a variant) | the property, its variants and the rule are carried. With a width declared for it (`shown-width` in that rule, 0050) the variant is drawn at that width. With none it is drawn hugging, because a variant has nothing to fill, so it looks like the one beside it. |
| A component that fills, with no width declared for it | not carried, once, where code's root fills too: `root: it is as wide as what holds it, and no width is declared for it (shown-width), so code shows it as wide as the page, and Figma as wide as what is in it or as a designer made it`. A plain size it has in Figma, hug or a number, agrees with `fill` where no width was last agreed; where one was and has been taken out, sync writes the frame back to hugging. |
| A `shown-width` stated where it says nothing: on a box that is not the component's own, or on a root in a combination where the contract says the root does not fill | The contract is refused, by name: `a box other than the component's own (root) is not shown at a width`, or `"320px" is said where the root does not fill (size=sm), and a root is shown at a width only where it fills: take it out there, or let the root fill`. A person takes it out. The tool does only in the step where its own merge moves the root off `fill`. |
| A root that is not as wide as the width its contract declares, in a box that wide (it fills up to a largest width, has margins of its own, states `100%` and has paddings, is out of the flow at `100%`, is a table or an image, or the width is a token that gives no length) | a `By hand` line, and code 1 with and without `--apply`: `root is declared 320px wide (shown-width), and the component is 200px wide in a box that wide`, with the combinations. `generate` declares no width for such a root, and says `root: the setup file gives a width of 320px (code.width), and the component is 200px wide in a box that wide, so no width is declared for it`. |
| A component that reads differently at each width it is mounted at (its styles ask what holds it) | nothing is written for it, and the run says `root reads differently at each width it is mounted at, so the width it is shown at (shown-width) could not be checked`. |
| A root with a declared width whose frame Figma cannot say the width of | can't compare for `shown-width` in Figma, with the reason `width` gives. |
| A text that has padding, a background or a border in code | not carried: a text cannot carry them |
| A color in a form the tool does not read (`color(display-p3 …)`, `lch(…)`) | can't compare, by part, with the color as the browser gives it. `oklch(…)`, which Tailwind's own colors are written in, is read as the red, green and blue it comes to since 2026-12-11: every color of the first Tailwind project read was one. |
| A border with two sides that meet (top or bottom with left or right) in different colors, both wider than 1px | can't compare for the whole border, with the reason: code joins them in a diagonal, and Figma draws each side to the corner ([0045](decisions/0045-sides-that-meet-in-two-colors.md)). A tooltip's arrow made of borders is all joints. Beside a side of 1px the joint is a hairline, and the border is carried. Drawing the joints exactly is not built. A contract written by hand that asks for such a border is still drawn in bands; a box that is all border then does not settle in Figma (seen on 2026-12-06). |
| A border whose colors differ from left to right and from top to bottom too, or with a color the tool does not read | can't compare for the whole border: its colors, its widths and its style. Widths with no color would be no border in Figma. A contract that says four colors by hand is not written to Figma: needs attention. |
| Two layers under one frame in Figma that both carry the tool's mark for one part (a designer copied the layer, or pasted one in from another set) | can't compare for that part and every part under it, with the layers' names. Nothing is written to them and none is drawn in their place. Delete the copy. |
| A border that is not solid, dashed or dotted (`double`, `groove`); sides whose styles differ; a dashed or dotted border whose sides differ in width; a dashed or dotted outline | can't compare |
| In Figma: more than one stroke, or a stroke that is not one solid color or bands of color straight down or across; dashes of other lengths than a browser draws for a border that wide | can't compare |
| A corner that is not one radius in pixels | can't compare |
| A corner in percent that is not round (`50%` on a box that is wider than it is high), or on an element in the line, whose size the browser does not give | can't compare |
| A background that is not a picture of the bundle, a gradient along a line or the plain one around the middle: a gradient around a center (`conic-`), a repeating one, a picture from another site | can't compare for `background-image`. The color under it is still read. |
| A gradient around the middle that says more: a circle, a size (`closest-side`, lengths), a place (`at top left`) | can't compare. On a box that is not square a circle is not the ellipse, and the others move or resize it. |
| A gradient whose angle is not in degrees, or with a color whose place is not a percent | can't compare. A place before 0% or after 100% is cut at the box's edge, with the color it has there ([0224](decisions/0224-a-gradient-that-starts-outside.md)) |
| A picture whose file's path has a `#`, a quote or a backslash in it | the contract keeps the picture's hash and no path for it (or the path it had): the check of a contract would not read such a path back. Code's line for the picture then names no file. |
| In Figma: a color bound to a variable whose paint is at less than full opacity (a fill, a border, an outline, a text) | reads as the color that shows (`#1e40af/50%`), and the token no longer reads. A write binds the color at full opacity again. |
| In Figma: an outline, shadows or a mask whose layer a designer hid (the plugin's "outline", "shadow" or "clip" layer) | read as none: the set shows none, and a frame whose mask is hidden reads as not clipped by it. A write that gives an outline, shadows or the mask shows the layer again. Those three are every layer of its own the plugin keeps in a frame. A drawing's shape that is hidden shows no color, so the drawing's color is read from the shapes that show. |
| In Figma: a solid fill, a text color, an outline color or a drawing's color in a blend mode other than normal; a picture that is turned or filtered | can't compare, with the reason: neither shows as the color or the bytes it has. |
| In Figma: a frame that starts or stops clipping while it has a shadow with a spread | its shadows move to the plugin's "shadow" layer or back, as the effects they are: one that is turned off, their variables and their numbers stay. An effect style on them is taken off: Figma takes a style off a layer whose effects are set. A write that leaves the clipping as it is touches no effect. |
| In Figma: a border in bands of color that is not drawn as the tool draws it (a person's own gradient with hard steps, or the tool's after a person moved a step) | reads as sides in colors of their own where it can, and is not fitted again when its frame's size changes: only a border that stands as the tool would draw it is. |
| In Figma: a drawing whose shapes that take the text color do not all show one color (a designer recolored one) | can't compare for the drawing's color. |
| In Figma: a fill that is not a solid color, a gradient that runs through the middle of the frame from edge to edge, or a radial one around the middle that reaches the corners (Figma's own new radial fill reaches the sides); an angular or diamond fill; a solid fill over another fill | can't compare |
| A box in code that is not a flex box or a grid, and is neither a column of blocks nor a row of elements in the line: blocks and elements in the line together, a child that floats and takes room in its line (one that takes none is read as placed by its side, [0134](decisions/0134-a-float-that-takes-no-room.md)), a table, an element off the baseline, or words in more than one piece that cannot be one text (a prop among other words, an icon or an `inline-block` between words). Pseudo-elements and elements around the box's own words in one piece are not such a case: they read as a row or a column. | can't compare for its direction and for where its items sit. A variant's own frame then gets no auto layout, and its gap and paddings read can't compare there. A frame the tool makes for any other part starts as a row, so Figma reads `row` there and the next sync takes it into the contract. |
| Items that are not spaced evenly in a contract made before [0164](decisions/0164-every-margin-that-shows.md), in a row that wraps or in a grid; a margin between them that is a percentage, or a space under zero that is not the same between every two | can't compare for the gap, with the reason. In any other new contract each item has a box with the space before it as its padding. |
| An item of a flex box that states a length along the box and is laid out at another, after its own minimum and maximum | what shows is read. Where it grows past its length it reads `fill`, alone or with others that fill evenly, and can't compare where they fill unevenly ([0043](decisions/0043-parts-that-fill-unevenly.md)). Where it is laid out smaller (it shrinks), or larger without growing (what is in it keeps it larger), it reads can't compare, with which of the two and both numbers. |
| A drawing, an image or the room of a space under a `transform` | read as the layout has it, before the transform. The transform itself is not carried, by part. |
| A width or height of `0` | the whole box, like any length: with its paddings and borders where CSS leaves them out ([0008](decisions/0008-size.md)). A tooltip's arrow made of borders is as large as its borders. Only a minimum of `0` means none. How Figma draws a box that is all border is not checked. In Figma a size of 0 is drawn at the smallest size Figma takes (0.01) and read back as 0: seen there, a second write has nothing to do. Every size the plugin gives a layer goes through one place, which hands Figma no size under that and none that is not a number. |
| A text whose own element has a shadow or a background image | proposed as a box with the text in it, like one with a padding, a background color or a border: a text cannot carry them. |
| The room white space takes between two pieces in a line | measured in the layout itself, with a space put into the element out of its flow, so it is the element's own font whatever font properties it states. Where that gives no width: can't compare for the gap, with the reason. |
| An item pushed away by an `auto` margin, where the box has three or more items, or other room stands between the two (a gap, a margin) | can't compare for the gap. Two items of a flex box with an `auto` margin between them and no other room there read `justify-content: space-between` and a gap of `0px` ([0032](decisions/0032-two-items-pushed-apart.md)); Figma then reads its gap as automatic, which is can't compare. |
| A margin of the component itself; one under zero that is larger than the padding it reaches into, or on the side of one item of a column alone; one that is a percent; any in a contract made before 0164, in a row that wraps or in a grid | not carried, by part. Any other margin around an item is the padding of a box around it, or is taken from its box's own padding where it is under zero (0164). |
| A grid in code that is neither one row, one column, nor a grid whose items fill its cells in their order ([0182](decisions/0182-a-grid-of-rows-and-columns.md)): an item that spans cells or is placed by a line, a name or an `order`; rows with a height of their own; columns in percent, `min-content` or `repeat(auto-fill, ...)`; an item that stands elsewhere in its cell than at its start | can't compare for its direction and for where its items sit, with the reason. Its frame gets no auto layout, and its gap reads `0px`. |
| A grid of one row whose columns are as wide as what is in them, with no `1fr`, nothing said about packing, more than one item, and a box that does not hug its width; a grid of one column that states its height, likewise | can't compare for `justify-content`: a browser shares the room that is left among the tracks. |
| A grid in Figma whose items are not in the order of their layers, span cells, or stand elsewhere than at the start of their cell, or with a row that is not as high as what is in it (0182); a line height in percent in Figma | can't compare, with the reason |
| Two items of a reversed row or column that overlap (a margin under zero) | The one that stands later is drawn on top. In code the one written later is ([0105](decisions/0105-a-reversed-row.md)). `order` on an item and `flex-wrap: wrap-reverse` are not read. |
| Items that Figma spaces itself (`space-between`, `space-around`, `space-evenly`) | the gap in Figma reads can't compare |
| An alignment the look has no word for (`last baseline`, `left`, `safe center`) | can't compare, with the value |
| A length that is not in pixels once computed; a color the browser does not print as `rgb()` | can't compare |
| A part's element is in no combination (its selector is wrong) | can't compare: nothing in code matches the selector |
| A part's element is there in some combinations and not in others (a status icon, a warning mark) | Not displayed where it is not there ([0084](decisions/0084-an-element-only-some-options-show.md)); its other values are read in the nearest combination that has it. A new contract gets a part for an element that one other option of a choice brings, where a class of its own tells it from the elements beside it; else the report says "an element has no part". A drawing that changes its markup with an option and keeps its classes is one part, with the drawing at rest. |
| An element kept for a screen reader and hidden from sight: out of the layout, a pixel wide and high at most, and clipped (`sr-only`, `visually-hidden`); or clipped to a rectangle with nothing in it, whatever its size | Not displayed (`display: none`): the reader's page says so, and nothing after it knows ([0086](decisions/0086-an-element-hidden-from-sight.md), [0183](decisions/0183-what-is-clipped-to-nothing.md)). Its layer is hidden and takes no room. In a contract that exists, one that a true/false prop shows stays a difference until the part is taken out. |
| An element its `transform` scales to nothing, along one way or both (`scale(0)`, `scaleX(0)`: a tick that is not there yet, a bar at nothing) | Not displayed (`display: none`): the reader's page says so, and gives it no transform ([0102](decisions/0102-a-part-scaled-to-nothing.md)). The `scale` property at 0 is not read this way: it stays not carried. |
| An element with a size that lies wholly outside a box above it that clips (`overflow` of `hidden` or `clip`): a fill moved out of its track | Not displayed (`display: none`): the reader's page says so, from where the browser laid both out ([0104](decisions/0104-a-part-outside-the-box-that-clips-it.md)). A box that scrolls hides nothing. What a stylesheet puts before or after an element's content is not asked, and an element moved out of the window with nothing that clips it stays, at that place. |
| A part that fills a box that hugs, beside other parts none of which is as large (words that fill a block between two empty elements) | "hug": it is what makes the box that large, and in Figma only a layer that hugs does that ([0094](decisions/0094-a-part-that-fills-a-box-that-hugs.md)). It reaches through a box that fills a box that hugs. Alone in its box, or only among parts that fill, it fills as before |
| Items a margin under zero pulls over each other, by the same amount between every two | A gap under zero, where each item is as deep as the overlap ([0095](decisions/0095-items-that-overlap-evenly.md)). Where one is thinner, can't compare, with the amount: Figma draws an overlap only as deep as the thinner item. A text trimmed to its capitals this way is drawn at the height of its line |
| A part found by its place (`span:nth-of-type(3)`) lands on the element of another part of the same box | Not displayed in that combination, with everything in it ([0096](decisions/0096-an-element-is-one-parts.md)), where some combination has the two apart |
| A box whose every element is not displayed, or out of the layout with a side that is read, and with no words of its own | The size it is laid out at, as a box with nothing in it ([0097](decisions/0097-a-box-whose-parts-are-all-out-of-the-layout.md)). An element out of the layout whose sides are not read is drawn in the layout in Figma, and the box hugs it |
| A text whose line is trimmed to its capitals: by `text-box` on its block, on a block it is alone in, or by two empty elements before and after the words (`display: table`, a margin under zero toward the words) where the line less the two margins is a capital high | `text-box: cap alphabetic`, and the two elements are no parts ([0098](decisions/0098-a-text-trimmed-to-its-capitals.md)). A row or a grid has no line of its own: the property on one says nothing |
| Another element now stands where a text that shows a prop was | can't compare: the element found does not show the prop |
| The element of a text that shows a prop is there and has no words of its own in a combination (a card that shows a skeleton while it loads) | The text is not displayed there ([0124](decisions/0124-a-part-a-variant-shows-and-a-text-with-no-words.md)); its other values are read in the nearest combination that has the words, and its box stays as it is. |
| A part that a true/false prop shows, where the contract draws the prop as a variant | Read in each combination's own mount (0124): not displayed where the prop is off, on both sides. As a true/false property it is read with the prop on, as before. |
| A box whose elements have no part in the contract (a track whose bar is not carried), where it hugs them | As large as the browser laid it out, as a box with nothing in it: a frame in Figma would hug nothing and keep the size it was made at. Before 2026-12-12 it read "hug", and Figma's 100px differed in every run. |
| A text's element shows another prop's words in a combination (a toggle's "On" and "Off"), and the contract has a part for that prop on the same element | Not displayed there (`display: none`), with its other values as where it shows its own prop ([0085](decisions/0085-a-text-that-shows-one-prop-here-and-another-there.md)). A new contract gets a part for each prop the element shows; one that exists reads can't compare as in the row above, until a person adds the part. |
| A part's layer in Figma is of another kind (an instance, a vector) | can't compare. When the tool has to draw such a part in full (in a copy it made for a new option), Figma refuses the change by name, and nothing more is sent for that component in the run. |
| A token with no variable in Figma, and no `figma.collection` | needs attention; the plain value is written |
| A token code does not have and Figma has no variable for | needs attention; nothing is written for it |
| A font the Figma file cannot use, or has no style for the weight | needs attention, by name |
| A part that shows a prop Figma has no property for yet | needs attention |
| A prop that sync would remove while a part still names it (`text` or `visible`) | blocked: the contract would not be valid. Edit the part first. |
| A conflict in the look | needs attention; nothing is written for that address, except that a part Figma has not drawn yet is drawn in full from the contract |
| An enum prop named `state` | not carried: rules use that word for the state |

## Known limits the tool does not report

These were found by review or by probing. When they happen the tool says nothing, or says
something that does not fit, so they are written here. None has code yet.

### The interface

| What | What happens |
|---|---|
| A family written on a layer as a plain value, in a set drawn before `figma.fonts` named its stand-in (0268) | The layer keeps the family, and reads back as code's: "0 differ". Figma may list the family and draw no words in it (0267). Remove the set and draw it again. A family given through a token is put right by the next sync. |
| A family written on a layer as a plain value, where `figma.fonts` has Figma draw two or more families as the same one (0402) | The layer reads back as the last of those families in the table, so a set whose layer has another reads a change in Figma. Through a token it reads right. |
| A type that several props or several components share | An edit made for one changes it for all. Another prop of the same component is passed on to the contract and Figma in the same run, without showing in the dry run; another component shows as changed in code on the next status. |
| The order of a box's parts (`z-order`) where the mount one of the parts is read from did not come back | `can't compare`: "it was not rendered this way". Until 2026-12-10 the order was told from the parts that were there, as if the missing one were not shown. A new contract then wrote that order down in its first look, read code again with the true/false props it had just drawn as variants, and ended with a conflict against code on a contract nobody had touched (seen on the second system: 75 of 1,090 combinations of one component). At the edge of a reach (0056), where a part a true/false prop shows is not held, the order of the box it is in is not held either. |
| A look too large to hand back from the browser in one answer (2 components of the second system) | `How it looks in code was not read: ... the browser refused Runtime.evaluate: Object is too large to be returned by value`. The words are the browser's, and nothing says what to do. |
| The combinations with two true/false props on, in the run that writes a new contract and draws those props as variants | Code is read again in the same run, with the mounts the contract the look leaves asks for, and that reading is decided from the contract as it was before the first. Until 2026-12-10 that was done only for a contract with a reach (0056): without one the values read `can't compare`, "it was not rendered this way", and the next `dsc sync --apply` added them. Seen on the second system: 45 components, 701,520 values in one of them. A test that makes such a component afresh renders it twice. |
| A value code works out from where the component stands on the page (a list that takes its largest height from the room under it) | Read as it is in each mount, and the mounts stand one under the other: the same field reads 24px, 200px and 376px in three states. Nothing says so. |
| A folder of components that is a link to a folder (`src` linked from elsewhere) | The patterns of `code.components` find no file in it: the search does not follow a link. A file named on the command line is read all the same. Seen on 2026-12-10, when `dsc init` counted no file in such a folder. |
| An element a true/false prop changes the classes of (a modifier class, or classes made from the styles) | It is the same part. Tag by tag under one element: where the mount with the prop on has as many as the mount at rest, each is the one at its place; else the one with the same classes, in order, and for what is left the first that shares a class. Until 2026-12-11 only the same classes made it the same, so a modifier class made a second part and both were drawn, with "0 differ": seen on the second system's text input, text area, toggle and radio button. What is not handled: a prop that puts another element around the parts or moves them to another box (`inline` on that text input). The parts under the new box are then parts of their own, shown by the prop, and the ones at rest stay shown beside them. |
| An element a true/false prop brings that its styles do not display in the mount that brings it (a warning text that only shows inside a group) | It is no part, and the report names it: "an element has no part". Until 2026-12-11 it was a part shown by the prop, and since a layer that a property shows cannot also be hidden, the drawn set differed from code in every run. |
| A box that counts padding and border in its size and states less than they are (`width: 1px` with `padding-left: 10px`, the usual way to hide a label from the eye) | Read at the size the padding and border make it, which is what the browser lays out and what Figma keeps a frame at. Along a flex box it is `can't compare`, as before: "it states 1px and is laid out at 10px". |
| A block inside an inline element (a `label` with a line of text above a switch) | Read as a column since 2026-12-12: blocks in an element that is in the line stand one under the other, and a box in the line between two blocks has a line to itself. Until then it read `can't compare` ("its layout is not a row or a column") and was drawn as a row. The room a line adds around a box that stands alone in it is not counted. |
| A union that also takes any string (`"a" \| (string & {})`) | A choice of the listed words ([0109](decisions/0109-words-or-any-other-text.md)); "Not carried" says it also takes any other text. With a number beside them (`"a" \| (string & {}) \| number`) it is read as before, and not carried. |
| A choice whose words include `inherit`, `initial` and `unset` (a CSS property handed through as a prop) | Not carried, by name: `a CSS property handed through, which only code can express` (0109). |
| A true/false prop with a third look: left out it is one thing, `false` another, `true` a third or the first again (`valid = null`, where only `valid={false}` is the error look) | Read as left out at rest and `true` where it is on ([0129](decisions/0129-a-default-of-nothing-is-no-default.md)). The look with `false` given is not read, not drawn and not said. Seen on the ninth system's Checkbox and Input on 2026-12-13. |
| A prop typed `any` by TypeScript itself (a component passed through `forwardRef` whose props have an index signature: the named props are lost on the way) | Not carried, by name: `typed any or unknown`. The component's options are then not in the contract, and its set has one look. Seen on the ninth system's Badge on 2026-12-13: its `type` of nine words. |
| A component with two fields, or one that moves the focus itself in a script | The focus state is shown on the first field ([0128](decisions/0128-focus-is-shown-on-what-can-take-it.md)). |
| A control that is a `button` in a box, with no role of a field (a switch drawn as a plain button in a `div`) | Its focus is asked of the box, which shows nothing: the set has no focus state. A button or a link in a component is taken for another control, whose state is its own (0128). |
| A component that cannot take the focus, in a system with a rule for everything that has it (`:focus-visible { outline … }`) | It gets a focus state with that rule's ring, which no person can bring about: the state is asked of the component's own element where it has no field in it (0128). Seen on the ninth system's Badge and Card on 2026-12-13. |
| A gradient that does not fill its box (a line under a link drawn as a gradient one pixel high) | `can't compare`, with the size ([0131](decisions/0131-a-gradient-that-does-not-fill-its-box.md)), and a line by the component's name in the first lines of the report. The line under the link is then not in the set. |
| Something a designer changes inside an instance in a set, past its properties (a layer in it shown, hidden or given another color, other words, a component in it at other options) | Not carried, and named by what was changed and on which instance ([0209](decisions/0209-changed-inside-an-instance.md)). A property on the component is the way to carry it. |
| The length of the dashes of a border a designer drew | Under "Not carried" ([0207](decisions/0207-dashes-of-another-length.md)). Code has dashed or dotted, at the browser's length. |
| How large a set shows the stand-in of a slot that hugs | Under "Not carried", with the size ([0210](decisions/0210-a-slot-that-hugs-nothing.md)): the component makes the slot as large as what it is given, so its pictures look different by that. |
| A layer that is always shown in some variants and shown by a property in others | The contract says where: `"visible": { "prop": "badge", "always": { "type": ["badge"] } }` ([0216](decisions/0216-shown-by-a-property-and-always-in-some-variants.md)). So it does where the variants are those of a true/false property, and for a slot, which its picture then shows with its stand-in ([0232](decisions/0232-always-shown-by-a-true-false-prop.md)). Where no one option says it, or the contract is older, it is under "Not carried". |
| A picture a designer puts into a set whose component exists | `By hand`: only a new component gets its pictures written ([0206](decisions/0206-the-picture-comes-along.md)). |
| A hand edit to a prop the contract only has because sync passed it on | Lost when the prop is taken back. |
| The side a passed-on value came from was not read | The contract is shown as the one that added it. |
| The contract edited by hand while sync waits for the plugin | Sync writes over the edit. |
| The resting state's variants deleted in Figma | Sync draws them again, as copies of another state. The row for it reads as a removal that waits for `--allow-delete`. |
| The default option of a variant property is one that is not carried | Its default reads as removed in Figma. Give the option a label of its own. |
| Two true/false or text properties in Figma with the same label | The first one Figma lists is read and written to; the other is not carried. Nothing says which was taken. |
| A set that lacks some combinations, say an option a designer added on one variant only | The interface reads as complete. The look of the missing ones reads `can't compare`, and they are not drawn. |
| A set that grew | A set a person made is never shrunk or tidied. A new row of variants can cover what a designer put below any set. |
| Creating a set fails on a page the tool just made | The empty page stays. |
| The plugin's `id` in its manifest changes | Sets it made are no longer known as its own, so the loop cannot remove the ones its last run made. Remove them by hand. |

### The look, in code

| What | What happens |
|---|---|
| Two parts that both fill a box that hugs, beside a smaller part (0094) | Each hugs. The narrower one is narrower in Figma than in the browser, which shows where it has a background or a border of its own, or stands at the center. |
| A system rule for every child of a row (`> *`) that sets a size or a place, where the reader makes a box around an item (0301) | The reader's empty box takes the rule, and the box is read at that size. Rules that name a tag (`> div`) do not reach it. |
| Two parts both found by their place that meet on one element in some combination (0096) | Both read it, and its words or its fill are drawn twice there. |
| A part out of the layout with no side stated, in a frame a designer makes larger by hand | It has the place the browser gave it, in pixels from the top and the left ([0103](decisions/0103-a-part-out-of-the-layout-with-no-side-stated.md)), and keeps it. In code it would have moved with what stands before it. |
| A trim of a text's box on one side only, or to anything but the capitals and the baseline (`text-box: trim-start …`, `ex`) | can't compare, with the browser's words for it: Figma trims both sides to the capitals or not at all. Two empty elements that cut a line by another amount than a capital's height (more than a tenth of the font size off) are parts as before, and 0095 says what their gap is. |
| A trimmed text beside something higher in its line (an icon in a Button's words) | The browser lets it stick out of the trimmed line; in Figma the row hugs it and is that much higher. Not reported. |
| A trimmed text where Figma draws another font family than code (`figma.fonts`) | The text is as high as that family's capitals: the sixth system's Button is 1.5px lower in Figma (Inter's capitals are 0.73 of the font size, its own font's 0.78). Not reported beyond the line that names the font. |
| A token that an element of the component sets again for itself (the first real system gives a component its corners by setting the corner tokens again on the component's own element) | It is not known as a token there. A value that comes from it reads as its plain value, with no word that a token stands behind it. |
| The order of a prop's options, where code does not write them at the prop (a type worked out from a list elsewhere) | The options come in the alphabet's order ([0123](decisions/0123-options-not-written-out-are-in-the-alphabets-order.md)), which is not the order of the list (`lg`, `md`, `sm` for a list written `sm`, `md`, `lg`). The first of them is what a new contract takes as the default where none is found, and the order Figma's property gets. Until 0123 it was the order TypeScript holds them in, which changes with what else a run reads. Seen on the first real system, and on the eighth. |
| A default seen in the look (0055), in a component whose width by rule differs with the prop that is left out | The mount without the prop is held only against mounts of the same width, so the option at another width is not found, and the report says it looks like none. Not tried. |
| A default that depends on another prop (0090, 0119), where the component with every such prop left out looks like no option given alone and like no combination that was mounted (another of them is the theme's, or the combination is three or more props from the defaults seen, beyond the reach) | Nothing is taken from it: the defaults stay as seen, and nothing says one may depend on another. |
| Several options that look the same where a default is seen (two names for one size, an option prop that is not used while two others are given) | The default is the first of them (0119). They can differ in a combination that was not mounted. An option prop that changes nothing in any combination of the contract is not named: its variants are drawn alike. Seen on the eighth system's Button (`type`, with `color` and `variant` given). |
| A prop that, left out, looks like none of its options, where `none` is one of its words already | The contract has no other word for "left out": it rests at the first option, and the report's first lines say so and say to name the prop under `code.attributes` (0120). Without a word `none` the prop gets that word, mounted by leaving it out ([0263](decisions/0263-a-prop-left-out-is-an-option.md)). |
| A rule of the system that looks for the class names its own build gives (a base stylesheet that styles every link whose class does not start with the system's prefix) | The reader's bundle names the classes of a CSS Module its own way, so the rule takes hold where it should not. Seen on 2026-12-12 on the fifth system: its link's muted color read as no change ("muted: switching it changes nothing the look carries" was the one hint). A wrapper without that stylesheet read it right. |
| A default seen in the look, under a theme | What the theme gives is read as the option that looks like it (`indigo` for a color left to the theme's accent). Nothing says the default is the theme's. |
| A look that takes more props together than a contract reaches (0056) | It is not in the contract, and nothing says what was lost: the report gives how many combinations are held, not what the others would have shown. On the first real system the Button is held with two props together, and its color, variant and high contrast act as three. |
| A set with many combinations of what Figma alone has, under a contract with a reach | They are all held: the reach does not cut them. Past 6,000 combinations the component is blocked with the count, as without a reach. |
| A read from a Figma file whose tab is in the background, of a page the file has not loaded yet | Figma answers "Unable to establish connection to Figma after 10 seconds", and the report passes that on as `Figma could not read it`. Nothing says the tab has to be in view. Seen on the first real kit, which keeps each component on a page of its own. |
| A contract whose mounts pass the limit only once it has its switches | The tool gives it no reach: it reads "cannot be read again" until a person writes one. |
| A part a true/false prop shows, in a set the tool draws, in a combination at the edge of the reach | Its layer is drawn from what the rules say for it there, which nobody read. |
| A default that changes, in a contract that says how far it reaches | What is within reach moves with it. Not tried on a contract that has been agreed for a while. |
| A prop the contract keeps on one side (`only`, 0054), where the other side has one of that name | Nothing says so. In Figma the property is read as a new one, and its facts are left out of the comparison; in code the prop is left alone. |
| A state only one side has, in a contract that keeps props on one side | A state is on both sides or on neither: it reads as a difference, and sync would add it. |
| The first value a new contract takes from `code.width` (0050), in a combination only Figma shows | Not given: the first value goes where code's root fills, and code does not show that combination. Not tried. |
| The true resting value of a prop that code leaves unset (the first real system's `color`), for a side that lacks the prop | The side is compared with the prop at its default, written or seen (0055), or at its first option where none is. Where the component left alone looks like none of its options, the report says that for the default, and the look at rest is still the first option's: the contract has no word for "left out". |
| A component that only looks right inside something else, in a setup file that names no wrapper (`code.wrapper`, 0053) | It is mounted bare. Every value that comes from a token the wrapper sets reads as if nothing was said, the contract is written from that, and the report counts it as match. Nothing says a wrapper is missing: the tool cannot know one is. Seen on 2026-12-08, before the key was there: a card whose contract has no padding, no corners, no fill and no outline. |
| A kit that keeps each component on a page of its own (the first real kit has 42 pages) | `dsc generate --from figma` reads the one page `figma.page` names, so such a kit takes a setup file for each page. A contract that is paired already is found on any page. |
| Two sets of one name on two pages of a kit, or two sets whose names give one file name (`Card` and `_card`) | The second is said to have a contract already, or its file is said to be taken. No contract is written for it, and nothing says the two are different sets. |
| A set's own default where the kit marks another (the first real kit marks code's default in the label, `soft ✦`, and stands another variant first) | The contract takes the variant Figma gives an instance first. The mark is read as part of the label and means nothing to the tool. |
| A property of a set and a prop in code that are the same thing under labels the setup file's `labelCase` does not give (`variant` in a kit where the contract expects `Variant`; an option written `soft ✦`) | At a first pairing they are two props: one reported as missing in Figma, one as only in Figma. The look is then compared over both. Each label has to be written into the contract by hand. |
| A kit whose variables name no token in their code syntax, in a setup that has no line for them (`figma.variables`, 0058) | A variable stands for its own name (`Spacing-4`), so no value that names a token in code (`space-4`) agrees with it. Each reads as a conflict, and a sync that writes would make a second variable beside the kit's. |
| A state a kit draws that is not hover, active, focus-visible or disabled (`selected`, `checked`, `pressed`, `filled`, `read-only`), or a focus ring drawn as a true/false property | The state is `not carried`, by name. The true/false property is read as a prop of its own. |
| A font list whose first family the browser does not know by that name (`-apple-system` in Chrome) | The report says the machine lacks the font and that the words were laid out in another. They were laid out in the next family of the list, which the machine may well have. Numbers measured from letters still read can't compare. |
| A contract pasted in the plugin's window whose look has more combinations than the tool lays out | The limit (6,000) is in the CLI alone: the window would lay them all out. Not tried in Figma. |
| A value that is a sum over a token (`calc(var(--spacing) * 4)`, which is how Tailwind writes `p-4`) | Read as its plain value (`16px`), with no word that a token stands behind it. A token is known only where a value is the token itself. Seen on 2026-12-06 in a copy of the Tailwind fixture. For Stage 4. |
| The element a new component should be (a button, a link, a heading) | Not known: every box is the element `code.create.box` names, and every text the one `text` names. The report says so once, when the file is written. A person changes the tag; a part is found by its mark, not its tag. |
| A new component's events, its children, and anything else a contract does not carry | Not written. |
| A new component with more combinations than the reader mounts (6,000) | never written by the tool: a new component is written only in a run that read its look, and that look is never read. Write the component by hand and name it in the contract. |
| A run of `dsc sync --apply` that is cut short (the process is killed) between writing a new component and writing its contract | The file is left, and the contract does not name it. The next run says the file is there already, and what to do. A run that goes on, or throws, takes the file away again where the contract was not written. Once a contract that names the file is on disk the file stays, whatever the run does after that. |
| A token swap, in a look the reader does not render | A trial sees what the reader sees: the plain light look, at one width, in the states the reader forces. A declaration that was swapped because it gives the rendered look what was asked may also hold in dark mode, in a state the reader does not force, or for an attribute no prop sets. What the swap does there is not seen. (A place that holds only there is not swapped: its trial moves nothing, and it is named.) Read from the code, not tried. |
| A place the swap left because it could not be judged, on the runs after | It is named in the run that asks for the swap. Once code has followed in the places that could be judged, nothing asks any more, and later runs do not name it again. |
| A token swap in a stylesheet that something outside the project's TypeScript files builds on (a global stylesheet's `@import`, `composes ... from` in a file no project file imports, a path alias that gives the stylesheet another file name) | Not seen: the stylesheet counts as the component's alone, and what the swap does to the other user is not checked. |
| An element added before a box part, with the same tag | The part is found by its place, so it takes the new element's look without a word. A text that shows a prop says so instead (see "Named gaps"). |
| A state styled on an inner element (a close button's own hover) | Not read. States are forced on the component's root element only. |
| Two true/false props switched on together, when they are not drawn as variants | Not read. Each is switched alone. |
| A variant property a designer made for a true/false prop with other labels (`On`, `Off`) | Read as an enum with two options, so it is not taken for the prop. |
| A true/false prop that starts to change the look after its contract was written | Not turned into a variant by itself. It is named, and the line says what to write. |
| A value the browser itself supplies (a button's own padding or font) | A fact like any other. The contract records it, and Figma is drawn with it. |
| A component that changes itself after it mounts (an effect, a timer) | Read at a moment that depends on timing. |
| A custom property set below the root element (a theme on a wrapper) | Not a token. Values that come from it read as plain values. |
| More than about 900 custom properties | A number token after the 900th is not named. Its values read as plain values. |
| A custom property made of bare words that is not a font | Typed as a font family. That only matters if a font family uses it. |
| A token of one kind used on a field of another | Not checked. |
| A custom property that is a whole number from 1 to 1000 and gives an opacity (`--opacity-full: 1`) | Typed as a font weight, so it is not named where it gives an opacity. The value is carried as a plain number. An opacity written as a percentage in a custom property is not a token either. |
| A variable a person made for an opacity token, with the value counted from 0 to 1 | Bound as it is. Figma takes `0.7` for 0.7 percent, so the layer all but disappears. The fact reads as the token, so nothing differs. |
| A true/false prop that only switches a class on a child | The proposed anatomy gets a second part for that child. |
| A text prop inside longer text ("Total: {label}") | The part becomes fixed words with the marker in them, not a text that shows the prop. |
| The gap of a grid that is not read as a row or a column | Reads `0px`. |
| A line of elements that wraps | A row does not wrap: in Figma the pieces stay side by side. |
| A row that wraps and shares out the room in its lines (`space-between`), whose items miss fitting by less than its gap | Figma counts no least room between items it shares the room among, so such a row stays on one line there and breaks in code. The gap reads can't compare (`its gap is automatic`). |
| A row that wraps, higher than its lines need, whose items do not stretch | A browser shares the height that is left among the lines. Figma packs them at the top. |
| White space next to a pseudo-element in a line | The browser gives no place for a pseudo-element, so the room is not found, and reads as none. |
| Where a box with words in it sits on the baseline of a row | Figma puts a frame's bottom on the baseline. A browser puts the baseline of the words inside an `inline-block` there. With no padding under the words the two are one line. |
| Styles on parts of one text's words | Figma can carry them as ranges. Not built: replacing a text's words throws its ranges away, so such a text could not follow a property, and a range has no layer for the plugin's mark (tried on 2026-12-06). |
| Where the dashes of a border fall | A browser fits whole dashes to each side and starts again at each corner. Figma runs them around the frame. The lengths are the same, their places are not. They are the lengths Chrome draws; another browser has its own. |
| The dots of a dotted border | Square in Figma, round in a browser: round ends on a stroke inside a frame come out twice as wide and cut in half. On a border of 1 or 2 pixels they look alike. |
| Where two colors of a border meet at a corner | A browser cuts the corner on the slant, and on a round corner carries each color halfway around. In Figma the band ends straight. |
| A border whose colors code cannot say (they differ both ways, or one is a color the tool does not read) | Named as a whole: its widths and its style read can't compare too ([0029](decisions/0029-notes-that-check-what-they-say.md)). A set drawn from nothing with such a border has no border in Figma, so each frame is smaller there by the border's widths. |
| A field code cannot say, on a part of a set that is drawn from nothing | The drawn layer has a value in Figma all the same: no border, or a place of its own (Figma holds a layer that is out of the layout to a side along each pair, at 0, also where the write named no side of that pair). The contract takes those values in the run that draws the set, and the run decides once more: it ends with can't compare, with code's reason, and code 0, as the next run does. So the contract can hold `top: 0px` on a part that code places by its left side alone: Figma's word, where code has none, and the layer is drawn at the top of its frame, not where code's flow puts it. Until 2026-12-10 the run ended with "Still differs: N values only in Figma" and code 1, and with a value that is not at rest (the place) every later run differed too; seen that day on two of the first ten real sets drawn. |
| A color a browser prints as `color(srgb …)` or `oklab(…)`: a mixed color (`color-mix`), a relative color (`rgb(from …)`) | Read as the red, green and blue it comes to, also in a shadow (since 2026-12-10; the first system's Card and Button have such shadows). Any other form (`color(display-p3 …)`) is still "not one the tool reads". |
| A frame with a border in bands of color that a designer resizes | The bands keep their share of the frame until the plugin next writes to its set. The colors still read right. |
| A set a person made, or a tool-made set a person put into a frame or a section, that grows after a write | It stays where it is and can lie over what is next to it. Only a tool-made set on its page is placed again, and only once it lies over something. |
| A tool-made set a designer moved by hand, that grows over a neighbor | It jumps to the right of everything on the page. |
| A grid of one column that is higher than its rows need, because a neighbor is higher | A browser shares the room among the rows. It is read as rows as high as what is in them, from the top. |
| `justify-self` or `align-self` on one item of a grid of one row or one column | Only whether the item stretches is read, not where it then stands in its cell. |
| A `1fr` track with something wide in it | In a browser the track is never smaller than what is in it. In Figma a layer that fills can be. |
| A length the browser prints with an exponent | Reads `not in pixels`. |
| A screen set to more contrast or less motion | Not pinned. A component that styles for either is read as the machine is set. |
| An option added in code and in Figma in the same run | Code's look of it counts as where code stands, so Figma's look of it wins where they differ. |
| `align-self` on one item of a flex box | The item stands in a box of its own, as large as the room across ([0172](decisions/0172-an-item-that-stands-elsewhere-in-its-row.md)). In a contract made before 0172, and for a word Figma has nothing for (`last baseline`), a line under "Not carried" says it. |
| `flex-shrink` at `0` or `1` | No line. `0` is what Figma draws: a layer that hugs or has a size does not get smaller with its frame. `1` is what every element has, and shows only in a box that is too small for what is in it: there a browser makes the items smaller and Figma lets them stick out. |
| Text styles with no field and no line: a decoration's own color, two decorations on one text (a line-through from the element above and an underline of its own read as the underline), `overflow-wrap`, `text-justify`, `hanging-punctuation` | Not read. |
| Box styles with no field and no line: `list-style-image`, `list-style-position`, `forced-color-adjust`, `box-decoration-break` by its name (the pieces are named) | Not read. |
| What moves over time or with the pointer: transitions, animations, `cursor` | Not read. None of it shows in a drawing that stands still. An animation that never stops (a spinner) is switched off before the look is read, so it cannot be named either. |
| A smallest or largest size on a text's own element | Not read. A text has no such fields. |
| A component that fills and has no width declared, as Figma has it | Whatever size the variant has agrees with `fill`, so a width a designer gives it is never reported. With a width declared (`shown-width`, 0050) it is reported and carried. |
| A look that changes with the width, when a designer's width arrives (a title that breaks into two lines at it) | Reported as `Changed in code; sync writes ... to the contract and Figma`, though nobody changed code. The contract and Figma take what code shows at the new width, in the same run. |
| A component whose contract asks for more mounts than the limit once it has its switches, when Figma is read | `generate` writes the contract from the look it read before the switches, with nothing said for the combinations that look had no mount for (two switches on at once). Code cannot be read again, so nothing fills them from code. Run on 2026-12-07 against the tests' stand-in for Figma, three `sync --apply` in a row: the first draws the set, those variants blank, and ends with `look of ...: ... values only in Figma` under `Still differs`; the second writes Figma's values for them into the contract (837 values for the test's component; `wrote contracts/many.contract.json`); the third has nothing to write. The first run already says it, as values only in Figma, so nothing is taken in silence; but it takes two syncs to settle where the tool promises one. It was so before the declared width too (the same three runs at the top of the font's branch). A component under the limit gets those combinations from code on its next run. |
| A width under the least width Figma has for a variant's own frame | Asked for 24 on the loop's Alert through the plugin, Figma gave 45; with a variable of 24 bound to the width it kept the variable and drew the frame 45 wide (both seen on 2026-12-07). 45 is that Alert's paddings and borders; one case, the rule is not known. The stand-in for Figma in the tests takes any width. With the variable, status named the Alert as 45 wide in a box of `{space-6}`, in a run that wrote nothing. Read and not run: a contract that declares a plain width under the floor is drawn at the floor, and the next run carries the floor to the contract as a designer's width. |
| A variant a designer sets back to hugging, or to fill its set, on a root with a declared width | Drawn at the width again by the next sync, with `Changed in the contract` in the report, though nobody changed the contract. A size word is never taken as the designer's wish there: it says nothing of a width. Seen for hugging; `fill` for a variant's own frame is held by tests that set the reading by hand. |
| A box that hugs, all of whose items stretch across it | Written as it is. Figma was seen to keep the size of one part that fills inside a frame that hugs; several parts of different sizes that all fill were not tried. |
| Other pseudo-elements (`::selection`, `::backdrop`; `::marker` beyond the line that names a list item's marker) | Not read. (A placeholder is a part since 0166; a first letter in styles of its own is named, 0375.) |
| An element or a pseudo-element that is only there in a state (a focus ring of its own) | A new contract has a part for it, not displayed in the other states ([0178](decisions/0178-a-part-that-a-state-brings.md)). A contract that exists has none until a person writes it or it is made again. |
| A pseudo-element that draws nothing (a clearfix) | A part like any other: a frame with no size. |
| Spaces in a pseudo-element's words that a browser folds into one | Kept as written. Figma shows them all. |
| An underline that runs on through the room between the words and a pseudo-element | In Figma each text has its own underline, and the room between has none. |
| A button with a height of its own, and a pseudo-element in the line | Its row sits on the baseline at the top of the button. A browser puts the line in the middle. |
| `content` on an element that shows none (`img`, `input`) | Read as if it were shown. |
| The room a line of words keeps above and under one box or drawing that stands alone in it | The padding of a box around the item, in a new contract ([0218](decisions/0218-the-room-a-line-keeps.md)). So is an element that is no box of its own and has only boxes in it (a label around a switch). It is measured in the component's font: where the machine does not have it, the number holds within a pixel, and "Not carried" names the font. A contract made before has no such box, and its set is lower by that room. |
| A slot whose stand-in in the set has a size of its own | The fact says `own` ([0210](decisions/0210-a-slot-that-hugs-nothing.md)). The pictures show the slot at the set's size, so that what is around it is held ([0225](decisions/0225-a-slot-in-the-pictures.md)). |
| A component placed against the window (`position: fixed`) | Its set is as large as what is in it, and the pictures show the component at that size. A combination in which it shows nothing has no picture ([0228](decisions/0228-a-component-that-covers-the-page.md)). |
| Words in a font one side does not have | Left out of the pictures. What stands after them may stand further along by as much as they may be wider: a gap there that is wrong by a few pixels shows in the facts alone ([0226](decisions/0226-what-wider-words-push-along.md)). |
| The ring a browser draws of its own around what has the focus (`outline: auto`) | Named once for each part under "Not carried" where the component has a focus state, and left out of the pictures: it is not the component's ([0222](decisions/0222-the-browsers-own-focus-ring.md)). |
| A circle drawn in part with a dash and an offset (a spinner's arc) | Drawn as the arc it shows ([0220](decisions/0220-a-ring-drawn-in-part.md)). A circle in several stretches that start at an offset is drawn from its start, and the report names it. |
| Two parts in the flow whose `z-index` puts the later one under the earlier | They keep the order of the elements. Parts in the flow do not overlap in anything the tool carries. |
| Which lies over which among elements deeper down | Each box orders its own parts. In CSS an element with no stacking context of its own lets what is in it mix with what is around it: a part with `z-index: 2` inside one box can lie over a part of the next box. |
| Other things that make a browser draw an element later: `opacity` below 1, a `transform`, a filter | Not counted in the order. |
| The CSS property `order`, which changes where an item of a flex box stands | Named as not carried. The parts still stand in the order of the elements. |
| A contract that puts two parts that are in the flow in another order | Figma moves the layers, so they also change places in the layout. Code is told to change the order by hand. |
| A layer that is no part of the contract, between layers that are | Keeps its place when the tool puts the others in order, so it can end up over or under another part than before. |
| A part that lies over the border of its box, read from a designer's set | Carried since [0217](decisions/0217-a-clip-at-the-outer-edge-of-a-border.md): a new component's box is clipped along the outer edge of its border, as Figma clips. Not where the box has a shadow around it or an outline: there the part is cut off at the inside of the border, the facts agree, and the pictures (0162) show it. |
| A border a designer drew outside the frame on one side only (the bar of a quote) | Read as a border, which makes the component's box wider by it. It looks the same, moved by the width of the bar. Named under "Not carried" (0189). |
| An outline that lies inside a box that clips (a distance below zero) | Drawn under the parts, because the outline is under the mask. A browser draws it over them. |
| What a designer changes about the layers the plugin makes, other than the way a frame clips (the outline moved over the mask, the shadows' rectangle moved or recolored) | Not looked at. |
| Where a box that clips cuts off | In Figma at the outer edge of the frame, with "Clip content" and with the mask. In code at the inside of the border, or, with `clip-path: border-box` (0217), at its outer edge. Nothing compares which of the two. |
| `overflow` that scrolls (`auto`, `scroll`) | Read as `hidden`. A scroll bar is not drawn. |
| `clip-path` other than `border-box`, a mask, `overflow` on a text | Not read. |
| A designer turning on "Clip content" on a frame whose shadows are on the rectangle | The contract takes `hidden`. Until the tool next writes that frame, the shadows are cut off in Figma: they are still on the rectangle, inside the clip. |
| An inner shadow in a box whose border is not as wide on all four sides | In Figma it starts at the outer edge of the frame, under the border, and in CSS inside the border. With one width all around the tool adds it ([0165](decisions/0165-an-inner-shadow-starts-inside-the-border.md)). With sides of their own widths it does not, and the shadow looks thinner in Figma by the width of each side. |
| A set the tool drew before `overflow` was carried, with a spread | Its frame clips, so it reads `hidden` where code says `visible`. The next sync stops it clipping and moves the shadows. |
| `position: sticky` | Read as in the flow. |
| A look the reader never brings up: a state it does not force (`:focus` without `:focus-visible`, `:placeholder-shown`, `:indeterminate`, `:disabled` under a prop that only sets `aria-disabled`); an attribute or a class the component sets by itself on a pointer or from its own state (`data-highlighted`, `aria-expanded`, a hover class from `onMouseEnter`); a width it does not render at (`@media` below 1280px or in portrait, `@container`); an open `<dialog>`'s backdrop | Not seen, so no line can name it. The look is the one at rest in a window of 1280 by 800. |
| Viewport units (`100vh`, `50vw`, `2vw` in a `clamp()`) | Read as the pixels they come to in the reader's window: `100vh` reads `800px`. The styles' own unit is not in what the browser computes. |
| `ch` and `ex`, in a font the machine does not have | A length in them is counted from the letters of the font that stood in, before the reader sees it, and reads as plain pixels. |
| What a browser draws for a form control by itself (a checkbox's box and check, a select's arrow) | Not in the look: the control reads as an empty box of its size. `accent-color` is named. |
| A property that is handed down, set above the component (on `body`, by a reset) | Named on the component's own element, in every component: it starts there as far as the reader sees. |
| The words of a pseudo-element, in how far what is in a part runs past it | Not counted: the browser gives no place for a pseudo-element. A part that hugs and is narrower than those words reads `hug`. |
| A part that reads `hug` for its height and is lower than what is in it; `height: 100%` with nothing to take the percent of | The first is not held against the layout: a line of text is often a pixel higher than its line height. The second reads `fill`, and the box hugs: both come to the same height. |
| What is in a `display: contents` element | Read as lying in a box, with the sizes that gives. The element itself is named. |
| A shadow's color as a token | Named in code, where one whole value of the shadow is the token's, and read as the plain color. In Figma a shadow's color can be bound to a variable; that is not built. |
| A page written right to left | A browser then leaves out `left`, not `right`, where both are stated with a size. The tool leaves out `right`. |
| A margin on an element that is out of the flow | In pixels, along a pair with a side that reads a distance, it is in that side ([0101](decisions/0101-a-margin-of-a-part-out-of-the-layout.md)). Else (`auto` on one side, a share, no side stated) it is named as a margin that is not carried, and it moves the element in code. Auto margins between two equal sides, with a size, read `center`. Between two sides that are not equal the element stands in the middle of what they leave, and reads as held by the near side. |
| A contract that gives a part both sides of a pair and a size in pixels | Figma holds the layer on both sides, so its size reads `fill` and differs on every run until one of the three is taken out. |
| A contract that gives the component's own part a distance on a side | Never written: a variant has no place of its own. It differs on every run. |
| A state that only moves something by `transform` | Not counted as a state. |
| An element taken out of the flow or put back in it after the contract was written | The four sides change like any other value. The layer keeps its place among its siblings. |
| A designer giving a frame a border, or taking it away, in Figma's own panel | The layers placed against that frame do not move, and their distances are from the inside of the border. So each reads one border width off, as if the designer had moved it. |
| `white-space: nowrap` with no ellipsis | Named as not carried, on the part where it starts. In code a text that is too long then stays on one line and runs out of its box, or is cut off with no ellipsis. In Figma a text whose width is `fill` or pixels wraps. They look the same until the text is too long. |
| Parts that fill one box and come out even with the words the reader mounts | Read `fill`. Items that grow from what is in them (`flex-grow: 1` with no basis of 0) come out uneven with other words. The reader sees one set of words, at one width. |
| A text cut off after one line with an ellipsis that is narrower than its words (a flex item that shrinks, a letter in a circle) | Its width is the pixels the browser laid it out at ([0118](decisions/0118-a-text-cut-with-an-ellipsis.md)), so the layer ends in the ellipsis where the browser's does. It is the width of the mount it was read in: in a wider row the layer does not follow. Any other part narrower than what is in it is can't compare. |
| In a new component's stylesheet, a text cut off after one line | Written as a count of lines (`-webkit-line-clamp: 1`), like any other number. Code that keeps a text on one line and ends it in an ellipsis (`white-space: nowrap`) reads `1` too. The two cut at different places: the first at the last word that fits, the second at the last letter. |
| In a new component's stylesheet, a box that holds an out-of-flow part | It gets `position: relative`, also where it is itself a part among others. Nothing the tool reads changes with that. A `z-index` on a part makes it a layer of its own for what is in it. |
| A picture's file named in the contract after its component was written | The stylesheet is not written again: it is written once. The path stays in the contract while its hash is the contract's, and code's `By hand` line names the file. |
| A path in the contract for a picture code does not show, whose file is not there (a person's slip, or a file deleted after a conflict was settled against code) | The path stays, and the `By hand` line names a file that is not there. Nothing checks it, but for a new component's stylesheet, which says so. |
| A text that hugs and runs out of room | In code it wraps, or shrinks and is cut off. In Figma a text that hugs is one line, and its frame grows. |
| A text that is cut off, in a variant whose own frame hugs | Not cut off in the drawn variant: the frame is as wide as the words. It is cut off in an instance that is made narrower. In code the component is as wide as the place it is put in. |
| A line break by an element (`<br>`); `text-overflow` with other words than an ellipsis, a fade | Not read. The words on both sides of a `<br>` are joined with nothing between them. |
| Where a repeated picture starts | Not read. Figma starts a tiled one at the top left. |
| Which picture a browser picks from `srcset`, `picture` or `image-set()` | The one the reader's browser picked is carried. |
| A picture a contract names that neither code nor Figma has | Figma cannot be given it: the plugin refuses the change, by the picture's hash. |
| `background-size`, `background-position`, `background-repeat` on a gradient | Not read. A gradient is taken to cover the whole box once. In CSS it covers the box inside its border, and starts again under the border. A `background-clip` or `background-origin` that is not the usual one is named, and the fill is still read as covering the box: gradient letters (`background-clip: text`) read as a box with a gradient. |
| Two colors of different opacity next to each other in a gradient, neither of them none | A browser and Figma mix them differently on the way from one to the other. |
| A frame with a gradient that a designer resizes in Figma's own panels | It keeps its fill. A gradient at an angle that is not straight up, down or sideways then stands at another angle, and reads as changed. A line to a corner and a gradient around the middle stay right. |
| A gradient a designer draws from corner to corner | Reads as an angle in degrees, true for the size the frame has. Code gets that angle as a line to do by hand, and the two are the same picture only at that size. Only a corner the tool wrote reads as the word. |
| A resting value a person writes for a field that no side has ever agreed on (a `gap` of `0px` on a box neither side can read a gap from) | Left out the next time the tool writes the contract, and then read as not said. A value that is not at rest is kept. |
| A contract whose last agreed copy is lost | Every field its parts leave out has no value, and the sides fill it again. Where code and Figma then say different things, it is a conflict. |
| A contract in the long form, with every resting value written out | Means the same. It is written short the next time one of its values changes, and not before. |
| A corner in percent on a box whose size comes from what is in it | Carried as the pixels it has with the text the reader mounts. With other words in it the box has another size, and the corner in Figma stays as it was. |
| A token that holds a percent, on a corner | Not named. The corner is carried as its pixels. Figma has no variable that could stand for a percent. |
| A change to such a corner that starts in Figma or in the contract | The line for code names pixels, where code says a percent. |
| A corner in percent in a page that is written top to bottom (`writing-mode`) | The width and the height are taken for each other. A corner with one share (`50%`) still reads right. One with two (`50% / 25%`) can read as round when it is not, or the other way. |
| A drawing whose markup changed after it was drawn; a part's `svg` edited in the contract | Written to Figma only when the part is first drawn; not compared or written after that. Code that no longer has the contract's markup is named under `not carried`. A designer's change to the shapes is not seen. |
| A drawing that takes shapes from elsewhere (`<use>` on a sprite outside the element), has a picture in it (`<image>`), or uses a font | The markup has only what is in the element. Figma's import leaves a picture out, and sets a `<text>` in a font of its own. A `use` on a symbol inside the drawing and a `text` keep their paint, and `preserveAspectRatio` is kept: Figma's import follows all three (tried 2026-12-07). |
| A color in a drawing that is not the text color | A plain value inside the markup. A token that gives it is not named. The color `#010203` stands in for the text color while Figma imports the markup, so a shape that really has that color would take the text color. |
| A component that renders a fragment, or nothing where it is mounted (a portal) | Only the first element is read. A component that renders nothing reads can't compare, without a line under `Needs attention`. |
| Text written straight inside an element that also has child elements | Joined into one string; where it stands among the children is lost. |
| A prop the reader does not carry that the component needs to render (a function, an object) | Never passed, so the component may throw or render less. |
| White space inside a part that is not displayed | Its room is not measured: a browser lays out no line there. In those combinations the part's gap reads without it, which can show as a difference between combinations for a part nobody sees. |
| A part code renders only where a text prop is given (a toast's description, an alert's body) | The reader gives every text prop words, so the part is always read, and it is drawn in every variant with the property's words. A component with that text left out looks different in code (a toast with a title alone) and has no variant like it; a designer hides the layer by hand. Record [0052](decisions/0052-a-part-shown-where-its-text-is-given.md) says how it would be carried. It is not in the stack. |
| How the two draw letters | Chrome draws the same font a little heavier than Figma at the same size and weight, most of all light letters on a dark fill. Seen by eye; nothing compares it. Still so with both sides drawing the same file (looked at again on 2026-12-07, with the font the fixtures ship): it is how each draws letters, not the font. |
| Two files of one family: the font Figma draws a family with is another file than the one code ships or the machine has | Nothing says which file a side drew, and the width of a text that hugs is not compared. Seen on 2026-12-07: Figma draws "Inter" from a copy of its own (Inter 3 by its style names; its widths are those of 3.19), and Chrome drew the fixture with the Mac's Inter 4.001. At 14 px the semibold was up to 1.6 percent wider in Figma, the regular up to 0.8 percent narrower, the medium about the same; at 16 px another 0.7 percent, because Inter 4 has an optical size and Inter 3 has none. The Toast's long title was 2.5 px wider, and of 32 paragraphs in a box 288 px wide one broke into another number of lines. With a font both sides take from the same file none of 24 did. The fixtures now ship Inter 3.19, so their two sides draw the same letters; a system whose Figma font and web font differ still gets no word. |
| The size of a text box that hugs, in Figma | Figma rounds it up to a whole pixel, so each such text is up to a pixel wider than in the browser, and so is what hugs around it. A text that fills is not rounded. |
| The letter spacing after the last letter | CSS adds it after every letter, Figma not after the last. A text with letter spacing is one spacing narrower in Figma (the Badge's capitals: 0.5 px). |
| A long run of letters, even from the same file | Of 15 strings tried in Figma in a font both sides take from the same file, 4 came out one pixel more than the browser's width rounded up (a title of 44 letters, a hundred of one letter). Under a pixel. Kerning and ligatures agree. The rule was not found: "each letter's advance taken up to the next hundredth of a pixel" fits all 15, and may be chance. |
| An italic (or a weight) the family has no file for | The browser slants the upright letters, or thickens them, by itself. Figma has a real italic for its own fonts, so the letters differ in shape. Nothing says it: the question about fonts the machine lacks is asked of the family, not of a style. So a family the page declares is not named either while one of its fonts came and another, which the words need, did not. Seen on 2026-12-07 with the Mac's Inter, which has no italic; the fixtures ship one now. |
| A picture's path where the project's source folder is a link | The bundler follows the link, so the contract names the picture by the link's target, which can lie outside the project and hold a person's home folder. A contract written in a real folder and then read through a link has that path written anew by sync. |
| A style the tool cannot compare, written only where a part is not displayed | Reads as the value of the nearest combination that shows the part, and status says match. What a hidden part cannot say is asked where it shows, whatever the reason it could not be said, not only where the layout alone could say it. |
| What a part that is not displayed would read with another option than the nearest mount that shows it has | Read as in that mount: the one in the same state with the most values alike. Where two options hide a part together, its values there are those of a combination that shows it. |
| A part that is displayed in no mount | Read as its element is, with `display: none` for how it lays out: its direction and the sizes of what is in it may read otherwise than they would show. |
| A selector in the contract names the class as the bundler wrote it (`p.Toast_title`) | Renaming the stylesheet, or swapping the import order of two stylesheets with the same file name, cuts parts loose or swaps them. Their values read can't compare, and `dsc check` can still end in agreement. |
| A built stylesheet that is older than the components (a class added and no build after it), where git does not pass over the stylesheet, or there is no git | The class has no style, which reads as the style being gone: "code has 0px", and sync writes that to the contract and to Figma. A stylesheet git passes over is held against the scripts of the component ([0073](decisions/0073-a-built-stylesheet-older-than-a-component.md)): there the look is not read and the report says to build. A committed one, or one in a folder with no git, is read as it is. Seen on 2026-12-11 on the first Tailwind project. |
| A stylesheet a library writes at build time from what the project's pages use (Panda CSS; the fifteenth system, 2026-12-13) | A variant no page uses has no rule. The reader mounts it, reads the bare element, and the set is drawn that way with "all in agreement": the first Button read had a layout and a transparent background and nothing else. The tool cannot tell a variant with no styles from one that is meant to be bare. The guide says to have the library write every variant (`staticCss: { recipes: "*" }`). |
| A setup file without `code.styles` while the styles use the tokens | The tokens are undefined in the page, so the browser falls back: zero paddings, no fill, black borders. That is read as the look, and nothing says a custom property was undefined. |
| A number typed into a Figma field that is bound to a variable | Figma may bind a variable whose name matches what was typed (6 becomes `space-6`, 24px). The tool reads the token it finds, which is right, but it is not what the person meant. |
| Text that runs right to left | `text-align: start` and `end` are read by the direction, and a row's direction reads can't compare. Where a column's items stand across it, and a grid, are read as written left to right. |
| A decoration set on an element above an inline block, or above something positioned out of the flow | Read as drawn through it. A browser does not draw it there. |
| A decoration's own color, style or thickness; text alignment that the last line has to itself | Not read. |
| A press with hover | A press is read with hover on as well, so `active` is a state only when it changes something hover does not. |
| A state a script marks with an attribute (`[data-hovered]`, `[data-pressed]`, `[data-focus-visible]`; the fourteenth system, 2026-12-13), in a setup that does not name the attributes | The reader forces the pseudo-classes and no script runs, so no rule is met: the contract has no state and the set is drawn at rest, with no line that says a state is missing. `code.states` names the attributes ([0144](decisions/0144-a-state-a-script-marks.md)); nothing tells a person the key is needed but the guide. A class a script adds is not set. |
| A margin of an element that is the one thing in a block, and its shift | `margin is not carried` and `transform is not carried`, by part, under "Not carried" and not in the first lines: the set has the thing in its box's corner. What a stylesheet draws there (`::before`) is read ([0147](decisions/0147-drawn-alone-in-its-box.md)); an element has no code. |
| A grid with a named area over two rows | Its direction is can't compare, so the set has no auto layout and its parts lie on each other; the report says so under "Can't compare" and the count differs after every write. One row of areas is read (0142), and rows that are each one area across or an area for each column ([0148](decisions/0148-rows-of-named-areas.md)). |
| An item of a grid that is narrower than its track and does not fill it (`justify-items: center`, or `start` on an item that is not the last) | The last item at the start of the room that is left hugs, and the grid is a row or a column ([0159](decisions/0159-the-last-item-at-the-start-of-its-track.md)). Of any other the grid's direction is can't compare (`an item of its grid does not fill its track`), so the set has no auto layout; the report says so under "Can't compare", and the count differs after every write. |
| An element a grid places in a track by a line (`grid-column-start: 2` in a grid of `0fr 1fr 1fr`), or one of several things in such a grid, or a line counted from the end | "fill" is read against the whole grid, not the track: the set has it as wide as the grid, with "0 differ". Nothing in the first lines says so. What a stylesheet draws alone there (the knob of the sixteenth system's Toggle) is read ([0157](decisions/0157-a-knob-a-grid-places-by-a-line.md)). |
| A shape cut out of a box with a gradient as its mask | `mask-image is not carried` under "Not carried": the set has the whole box, and nothing in the first lines says so. An empty box of one color cut to a polygon (a check drawn as a clipped, turned `::before`; the sixteenth system's Checkbox) is a drawing of that shape, in a new contract ([0230](decisions/0230-a-box-cut-to-a-shape-is-a-drawing.md)). Any other cut by `clip-path`, or by a picture as the mask, is said in the first lines ([0158](decisions/0158-a-box-cut-to-a-shape-is-said-first.md)). |
| What a picture in the background marks where two props each have to be on (the eleventh system's field, valid and with its clear button) | `an element has no part: ::picture` under "Not carried", and the pictures say the variants look different: a part is made for what one prop brings, not for what two bring together. |
| A font family that is the system's by a word of its own (`ui-sans-serif`, `-apple-system`, `system-ui`) | Read as what the browser shows in its place, and never called lacking ([0229](decisions/0229-a-word-for-the-systems-font.md)). Figma needs a family named for it under `figma.fonts`. |

### The look, in Figma

| What | What happens |
|---|---|
| A component whose own box is no row and no column in code (a check box that floats beside its label), once drawn | The variant's frame has no auto layout, so its layers stand one on another at the top left. Every report after it counts their sizes and places as differences ("Changed in the contract; sync writes \"auto\" to Figma") and says `dsc sync --apply` settles them. It does not: Figma takes no "auto" and no "hug" in a frame with no auto layout, and the same lines stand after every write. The report's first lines do not say why; "Can't compare" does (`its layout is not a row or a column`). Seen on the tenth system's check box on 2026-12-13: 1,080 values, before a float that takes no room in its line was read as placed by its side ([0134](decisions/0134-a-float-that-takes-no-room.md)). Any other float is still this case. |
| A drop shadow on a box with no background that clips (`overflow: hidden`) | Figma draws no shadow around such a frame, and a rectangle in it would be cut off ([0132](decisions/0132-a-shadow-on-a-box-with-no-background.md)). The set shows none; the sides agree on the value. |
| A token with a dot in its name (`--space-0\.5`), as a variable's code syntax (0137) | The syntax is `var(--space-0.5)`, which is no valid CSS: a stylesheet writes the dot with a backslash before it. The tool reads and writes it the same way; a person who copies it out of Figma adds the backslash. |
| A box with no background whose shadows are on the rectangle (0132) | The rectangle has a color at 1%, black where the frame has none: the inside of the box is a hair darker than what is behind it. |
| A root that is not the set's own layer (a set whose top layer is a column with a label above what code calls the root) | The two roots are compared as if they were one thing, and the parts under code's root read `Figma has no layer`. A path (0059) names a layer under the layer of the part above, and the root has none above. Seen on the first real kit: the TextField and the TextArea. |
| A part whose layer is named by a path (0059), where the layer is not there: a new set, a new variant | `Figma cannot follow yet`: "its layer is named by a path ("wrap/label"), and the tool makes no layer at a path. Draw it in Figma first". The part, and the parts under it, are not drawn. |
| A part whose layer's own name has a slash in it (a kit's `Icons / check`) | Read and written as that layer, where a layer under the layer of the part above has the whole name. Where none has (a variant that is still to be drawn), the name is taken for a path, and the line above says the tool makes no layer at one: the tool never makes a layer with a slash in its name. |
| A state code has and a set does not draw (a kit with no `focus-visible`), where the set is not the tool's to write to | `can't compare`, every value of every combination in that state: "Figma has no variant for this combination". The line that the state is missing is under "Differs", as something sync would settle by drawing it. A prop or a part can be kept on one side (0054, 0057); a state cannot. At least 33,000 values against the first real kit. |
| A contract paired by hand with a set, in a system whose Figma file is not the tool's to write to | `dsc sync --apply` would write to the file, so what the sides agree on is never recorded, and values the pairing brought in stay "only in code". Reading code alone first (a setup file with no `figma.file`) records them. 18,564 values against the first real kit. |
| A part one side draws as many pieces and the other as one (a spinner of twenty elements in code, one instance in the set) | Kept in code (0057) it is not compared at all. Nothing says the two are the same thing. |
| A new component written from a contract (0039) that keeps a part in Figma | The part gets an element like any other. |
| A `z-order` that names its parts, in a box with a part kept on one side | The other side does not have that part, and the order is compared as written. |
| A run in which Figma could not be read | The line saying so is first under "Needs attention", but the counts under "Facts" are then the contract against code alone and look like any other counts. Seen on 2026-12-09: a Card read as "0 differ" while its page in Figma had not loaded. |
| A part renamed in the contract | The tool draws a second layer under the new name, and the old layer is listed as no part of the contract. Name the old layer in `bindings.figma.layer` to keep it. Renaming a part and changing its look in one edit gives conflicts; sync once in between. |
| A layer renamed in a set a person drew, before the tool ever wrote to it | Found by name only, so it is lost: the tool draws a second layer. |
| A part out of the flow that one pair of sides holds while the contract leaves the other pair at `auto` (`top: 4px` with `left` and `right` at `auto`), written by hand | Never settles. A layer out of Figma's layout always stands somewhere, so its place along the other pair reads as a distance, and that differs from `auto` on every run. Seen in Figma on 2026-12-06. Nothing is written wrongly, and the window says which side still differs. |
| A picture tiled at another size that is then changed to cover or fit | Carried: the scale Figma keeps in the paint counts only for a tile. Seen in Figma on 2026-12-06: a tile at 50% changed to Fill keeps `scalingFactor: 0.5`, and reads `cover`. |
| A marked layer renamed to the name of another part that has no layer yet | Taken for both parts. |
| A set made by the Stage 1 build (gray boxes without the not-drawn mark) | Read as a designer's drawing, not as something still to draw. |
| A designer's edit to a copy the tool made and has not drawn yet | Drawn over without a word. |
| A layer's link to its text or true/false property | Written when the part is first drawn, never compared after that. A designer who unlinks it gets no word. |
| A value code has plain and the kit as a variable, where the two are worth the same (a corner code computes with `max()` that the kit has a variable for) | A match where code has no token of the variable's name, said once under "Not carried" ([0061](decisions/0061-a-variable-compared-by-its-worth.md)). Still a conflict where code has such a token (a corner code computes to `9999px` that the kit binds to `radius-full`), where the worth is another, and the other way round (a token in code, plain in the kit). Against the first real kit on 2026-12-10, of 41,023 values that differed: 6,360 became a match, 345 of the same worth stay a conflict because code has the token, 5,664 are a variable of another worth, and 3,649 the other way round were not counted for their worth. |
| An outline code draws as a shadow of one spread and no blur (`inset 0 0 0 1px`) and the kit as a stroke | Three conflicts for one outline: the border's widths (0px against 1px), its color (transparent against the stroke's) and the shadow (against none). Against the first real kit on 2026-12-10: 5,488 widths, 1,372 colors and 1,354 shadows with such a ring in them, at most 8,214 of the 40,906 values that differ (a fifth). Whether each stroke meets a ring in the same combination was not checked. |
| A variable that is another value in another mode (a kit's accent), named for a token that is not (`figma.variables`) | The line is true in one mode. With that mode named in `code.modes` the value differs there and "Tokens" says so (0161); else nothing does. |
| Two variables that stand for one token | Both read as the token. A write binds to the first in the file's list. |
| A family named as a stand-in in `figma.fonts`, used as itself too in the same system | Read from Figma it is taken for the family it stands for, so the text that really is in it differs. |
| The line `created variable ... = ...` for a family's token with a stand-in | It prints code's family. The variable in Figma holds the stand-in. |
| A paint bound to a color variable, at an opacity that is neither full nor the variable's own | Reads as its plain color at that opacity: a designer changed it. Figma gives a frame's bound fill the variable's own opacity and leaves a text's at full (both seen 2026-12-10, for variables at 6% and 77%); why they differ is not known, and whether the text is shown at the variable's opacity was not checked. |
| A frame that hugs and has nothing in it | Figma keeps it at the size it was made at, 100 by 100. So code never says "hug" for a box with nothing in it (a field to type in, an empty element held open by its padding): it reads the size the browser laid it out at, and Figma gets that. Seen on 2026-12-10: a first `<input>` was drawn 100 high where the browser shows 38, and the report said 0 differ. An element in the line with nothing in it still reads "hug". A frame the tool makes starts at no size ([0083](decisions/0083-a-new-frame-with-nothing-in-it.md)): where code cannot state the size of a box with nothing in it (a bar's fill at `0%`), the box is drawn at none, not at Figma's 100. A set drawn before 2026-12-12 keeps such frames at 100, and its report says `Changed in Figma`: remove the set and draw it again. |
| A part a true/false prop shows, which its own styles hide as well | By `display: none` in some variants it is drawn with no property there, and hidden (0236). By a largest height of 0 it differs in every run: Figma takes none, so it reads "none". Nothing says that Figma cannot have it. Seen on 2026-12-10 on the second system's radio button, whose warning text is in the page and shown only by a rule of its group. |
| A look that code picks by what a text says (an avatar that sets two initials larger than a longer text; a round tag that is a circle around one letter) | Read with the words the contract has under the prop's `default`, where they are a person's or code's ([0099](decisions/0099-the-words-a-contract-has-are-the-words-code-is-shown-with.md)). With the words the tool makes from the prop's name it is read with the sample text, which is long, and nothing says that the look goes by the words: a person has to know to write some. One set of words holds for every variant: a tag whose round variant is right with one letter shows that letter in its other variants too. |
| A text that may be left out, where the component then shows something else in its place (its own parts, another word) | No property can say both, so the set has the look with words and the first lines of the report say so, by component and prop ([0108](decisions/0108-other-elements-with-no-words.md)). Where the element is only left out, a new contract has a true/false prop that shows it ([0236](decisions/0236-a-text-that-may-be-left-out.md)). The same elements standing elsewhere with no words are not seen. |
| Two texts that may be left out, both off, where the component then leaves out the box they share (a card with neither title nor extra) | Each text has a property that shows it, and the box has none: the set keeps it, empty. No line says so: the component is read with one text off at a time. Seen on two of 22 sets on 2026-12-14 (0236). |
| A tag in the line (`display` not said) with an icon in it, or inside another component; a link whose focus ring stands around its letters | A browser paints such a box as high as the letters, and the set as high as the line. Carried for a component that holds words alone and shows a background, a border or a shadow (0240). Radix's Link has its ring 2.5px too far out, over and under. The pictures say it. |
| A contract made before 2026-12-14 whose component leaves a text's element out (`error?: string`, `hint = ''`) | It has no property that shows the text. The line of 0108 stands in the report until the contract is made again, or a person adds the prop and the part's `visible`. |
| A part that is one drawing at rest and another with a prop on (a check, and a bar where the box is indeterminate) | A part has one drawing: the set shows the contract's in every variant, at the size code gives the other. The report says so at its top ([0115](decisions/0115-a-drawing-that-changes.md)), and "Not carried" has the line. The other drawing is made in Figma by hand. |
| A stylesheet in the indented form of Sass (`.sass`), and a plain one in Sass or Less that puts its class names together (`.m-#{$size}`) | A designer's change of a style is left as a `By hand` line ([0246](decisions/0246-a-change-through-the-projects-own-build-step.md)) |
| A person's words for a text prop that stand in one element with other words (`Name: {children}`) | The element found does not show the prop alone, and the report says so (`the element found in code does not show the … prop`). With the sample text the tool keeps such an element apart. |
| A box whose stated width is less than its own padding (1px wide with 10px of padding: a label kept for screen readers only) | Differs in every run: code reads the stated 1px, and Figma reads 10px. Which of the two is as wide as the browser makes it was not checked. Seen on 2026-12-10 on the second system's checkbox. |
| Two systems drawn into one Figma file | A variable is found by its name alone, whatever its collection. A token of the second system that is named like one of the first gets the first one's variable and its value. |
| `figma.variables`, under Paste in the plugin's window | Paste has no setup file: a variable stands for its code syntax or its own name. |
| A line of `figma.variables` that fits no variable of the file | Nothing says so. |
| A variable named like a token, whose code syntax names another token | Used as the token's variable when one has to be made. |
| A hand-made set whose variants have things that are not carried | The same line once per variant, because the variant's own layer has the variant's name. |
| Rules the tool added over many runs | Never folded together. The contract can say in five rules what two could say. |
| `sync --apply` on a new set, or on new variants | Figma gets two changes, so undoing takes two steps. |
| Variables from a library | Not seen. A layer bound to one reads can't compare; a token whose variable is in a library gets a second, local variable. |
| The collection named in `figma.collection` is not in the file | The plugin makes it, and no line says so. A misspelled name gives a second collection. |
| A part's fixed words (`text: "×"`), and a part's `text` or `visible` changed in the contract after its layer was drawn | Written to Figma only when the part is first drawn; not compared or written after that, and nothing is said. |
| A layer a designer puts under the rectangle that holds a frame's shadows, or a shadow they add to the frame itself beside it | The layer keeps its place. The frame's own shadows are read before the rectangle's, and all of them go where the next write puts them. |
| A token inside a shadow (`0 4px 12px var(--color-shadow)`), or a whole shadow in a custom property | Carried as plain values. Nothing says a token was there. |
| A focus ring a designer drew by hand | Not a frame the plugin marked, so it is a layer that is no part of the contract, and the outline reads `0px`. Sync then draws a second ring. |
| An outline's distance, or a layer's distance to a side, from a token | Figma cannot bind a position, so the value is written and the variable is noted on the layer. The distance reads as the token while the layer stands at what the variable is worth. It does not follow when the variable changes: it then reads as its pixels, a change from the token ([0029](decisions/0029-notes-that-check-what-they-say.md)). |
| A later write to a layer's border | Makes the border sit inside, undoing what a designer set there without a word. |
| A font weight the file has no style for, or a style spelled another way ("Semibold") | Needs attention, by name, but the layer is left at the style it had, and the same write goes out on every run. |
| A border width of `0px` written in the contract | The border color becomes `transparent` on both sides, and putting the width back does not bring the color's token back. |
| A frame drawn without auto layout whose box becomes a flex box in code | The contract takes the direction, gap and paddings; Figma is sent nothing for them, because it reads can't compare there. |
| Edits to the contract that are malformed in ways the check lets through (`"bindings": null` on a part, a root that is a text, a font family written as a CSS list, a weight as a JSON number) | The check passes, and a later step stops with an engine message or never settles. |
| A rule's note, or two rules that do not overlap swapped | `dsc check` reports the agreement as not recorded yet, though every fact matches. |
| The answer to an apply lost after Figma made the change | Sync says Figma did not take the changes; the next run reads what is there. |
| Anything a Figma layer has outside the fields and the named list (a text's alignment from top to bottom, its paragraph spacing, a layer's constraints in a frame with no auto layout) | Not read. |
| A token whose variable has another value in a second mode, under Paste | Paste takes what the variable is worth in its collection's first mode. The layer is bound to the variable all the same, so it follows the mode in Figma; only the plain value Paste sets beside the binding is the first mode's. |
| A number variable that stands for something other than pixels, a font weight or an opacity, under Paste | Read as pixels. |
| A set a sync wrote to before the plugin kept names (a plugin built before 0036) | It has no note, so it counts as never written to, until the next sync that writes to it. |
| A font the file does not have, under Paste | The set is drawn with the font it had, and the window names it. It does not stop Paste. |
| A write by Paste that stops halfway | What was done stays: a set whose variants are partly still gray placeholders. The window says the set is not drawn in full. |
| A shape in a drawing the tool made, after a designer takes its fill or its stroke away | The plugin's note still says the shape takes the text color that way, so the next write of the color puts it back. Read from the code, not tried. |
| The Figma window with the file is behind another window, or another app is in front of it | Figma runs the plugin slowly there. A read still answers at once, and a write of a few values goes through. A first draw does not: on 2026-12-08 the four fixture sets took 30 seconds with the window in front, and with Chrome in front of it the Alert's four variants alone took about nine minutes. Sync waits 120 seconds and 2 more for each variant the write makes or draws ([0066](decisions/0066-a-big-write-gets-more-time.md)), then says `Figma did not take the changes: the plugin did not answer within 128 seconds` (the seconds it waited), and Figma goes on drawing after that. While it draws, the plugin answers nothing else. The message does not say that the draw may still be going on, or to bring the window to the front. Seen once each way, with the plugin started again in between; what Figma does with a hidden window is not written down by Figma. What a sync that was cut off this way leaves for the next one was not tried. |
| A part over the border of a frame that clips with "Clip content" (no outline beside it) | CSS cuts it off at the inside of the border, Figma at the frame's outer edge, so Figma shows it. The facts agree; the picture check says the set looks different (0318). |

### Not checked anywhere yet

- `children` from React's types (0064) and `figma.fonts` (0065): one test each, and one
  component of the first system drawn into the project's Figma file and looked at
  (`Kbd`, 2026-12-10). No person has used either.
- A prop named as an attribute (0063), by a person: the agent chose the fourteen
  names for the second system from the lines the tool printed and from what it knows
  of HTML. Nobody who owns that system has looked at the list.
- `dsc init` (0062), by a person new to the tool: nothing. Two tests hold what it
  writes and prints, and it was tried once on a copy of the first real system.
- A variable compared by its worth (0061), in Figma itself: nothing new is written or
  read for it; the plugin already sent the value beside the variable. Two tests hold
  it against the stand-in. On the first real kit three components were read with it
  (6,360 values), four more to see that they did not change, and the other seventeen
  not again.
- A prop that takes one of its options or a table of them (0060), on a second system:
  nothing. Two tests hold it; the first real system's 23 such props were read and
  rendered at each option. A table typed some other way than by an object type's own
  keys, and an option sync adds to such a prop in code, are held by no test.
- A write to a layer at a path (0059), in Figma itself: nothing. Two tests hold it against
  the stand-in. On the first real kit three parts were read at a path, and nothing was
  written.
- A token written to a variable the setup file names for it (0058), in Figma itself:
  nothing. Two tests hold it against the stand-in. The first real kit was read with a
  table of 72 lines, and nothing was written.
- A part kept on one side (0057), in Figma itself: nothing. One test draws a set without
  a part kept in code, against the stand-in. On the first real kit three components were
  read with parts kept in code, and nothing was written.
- A contract that says how far it reaches (0056), in Figma itself: no write. The plugin
  did not change for it and the loop has no step for it. The loop passed with both
  builds of that day (17 of 17 on 2026-12-09), which holds only that nothing from before broke. Six
  such contracts were read against the first real kit that day, and nothing was
  written to it.
- Most of a contract that keeps something on one side (0054), in Figma itself. The
  loop's step 17 draws one set for a contract with one prop kept in code and one kept in
  Figma, and carries a designer's change to a combination only Figma shows. An option
  kept on one side, a state, a set a designer made first, and a prop kept in code where
  the set already has a property of that name were drawn by the stand-in alone. The
  first real kit is only read.
- Most edits made in Figma's own panels during Stage 2. In the loop the designer's changes
  go through the plugin. By hand, once (2026-12-06): a corner radius set on ten variants,
  and one text layer renamed; both were read as the demo says. Whether a layer keeps its
  mark when a person copies or regroups it was not tried.
- Variables were made in one file, in one collection.
- A part that fills inside a frame that hugs: the plugin sets it and Figma keeps both as
  they are (seen on 2026-12-06). What Figma's own panels do with that pair when a designer
  touches it was not tried.
- The look was compared by eye twice: on 2026-12-06, before most of what Stage 3 draws
  existed, and on 2026-12-07 at the end of it. The second time: every variant of the four
  sets (the Button's ninety in one picture, twelve of them alone), a set drawn from a
  contract alone with a true/false property on, and two components the tool wrote from
  Figma beside their sets, each next to the browser's rendering of the same combinations.
  At 100 percent nothing differed that both sides show, but for the width of texts and
  letters that look a little heavier in the browser. The widths were called "about a
  pixel" then. Measured later that day they were up to 4 px on the Toast and 1.3 on the
  Alert and the Button, from another file of Inter on each side, Figma's whole-pixel
  text boxes and the letter spacing after the last letter (the rows on fonts under "The
  look, in code"). With the font the fixtures ship since, the fixture's nine texts that
  hug were measured again: each is the browser's width rounded up in Figma, the Badge's
  less the spacing after its last letter. That is those nine, not a rule: a long run of
  letters can come out a pixel more, and a text that fills is not rounded (the same
  rows). No picture is kept, and nothing compares pictures. Not looked at:
  anything larger than life, a page as a whole, instances.
- Instances of a set the tool draws or changes: whether they keep their overrides.
- A copied variant's layer links inside nested instances, and what is left after a failure
  halfway through adding an option.
- Whether a true/false or text property renamed in Figma's own panel keeps its id. One
  renamed by the tool does.
- Any browser other than Chrome on macOS. Nothing ran on Linux, on Windows or in CI.
- Any styling method other than CSS Modules and Tailwind. The reader looks only at what
  the browser computed, so it should not matter. The same four components styled with
  Tailwind's utility classes give the same facts
  ([0038](decisions/0038-the-same-components-in-tailwind.md)): a test compares the two
  fixtures, fact by fact. That is two ways of styling on four small components, not
  proof for a third, or for a real Tailwind system: its classes there come from a
  theme of its own, not from these tokens by name.
- The stand-in for Figma in the tests is more forgiving than the plugin in a few corners.
  Only the live loop checks the plugin itself.
- Live, a render of the fixture's components at the wrong width, but for two places.
  Nothing the tool reads of these four components changes between 320 px and the page's
  width. The loop's step 16 uses two widths that do change something, each in a run
  that writes nothing: 100, where the Alert's title breaks into two lines, and 400 with
  a largest width in the Alert's CSS, where the Alert is not as wide as its box. A render
  that was not made again fails either check, and a comparison that passes any width
  fails the second (each seen on 2026-12-07, with the fault in a copy of the tool). At
  the 400 the step ends with, in the run that writes, the loop cannot tell whether code
  was rendered again. That `generate` renders at the declared width before it writes it
  is held by tests, not live.
- A variant's own frame that Figma reads as filling its set. The tests set that reading
  by hand: their stand-in for Figma never gives it, and the loop's sets are not made
  that way. Making one is a person's work in Figma's own panels (see the demo page).
- A first run in which the tool edits code and the render after that edit fails. Read
  and not run: the last agreed copy would then be recorded from a look made without
  code, while the contract was written from code's look.
- The window's own wiring for Paste and Copy: the click, the text box, the clipboard. The
  live loop presses the buttons over the bridge, which runs the same code behind them
  and passes the window by. The window itself was tried once, on 2026-12-06, by driving
  it through the Mac's accessibility: the box filled, a button given the focus and
  pressed with the space key. The pointer was never used, so a set was only ever
  selected by the plugin. Not tried: Copy on a set a person selected by hand, or on a
  set a designer made; Paste into a second file; the clipboard in Figma in the browser.
- Names other than the defaults are not in the live loop. They were tried once, on
  2026-12-06, in the loop's copy under title case and a "Status" property that rests
  at "Rest": the repo's contracts pasted onto their own sets had nothing to do, one
  more option in the contract came out as one more option, and Copy gave the file
  `generate --from figma` wrote, apart from the id.

## Known limits of the bridge

The bridge listens only on this machine (`127.0.0.1`) and only while a command runs.
The plugin dials `localhost`, the one form Figma's manifest takes for a development
server; a program listening on `[::1]` beside the CLI might get the plugin instead. It
takes the first client whose origin is `null` (or that sends none) and presents the
right file key. A client whose hello is wrong (another build, no file key, another file)
has its socket closed, and the wait goes on. The other way round is open too: the
plugin's window connects to whatever listens on that port, tells it the file's key and
name, and carries out any read, apply or press that names the key. Its window passes
on nothing else that comes over the socket.

Another program on the same machine that knows the file key could pose as the plugin,
and so could a sandboxed web page, which sends the origin `null` just as the plugin's
window does. The key is no secret: it is in the Figma link and in the setup file.

- **What a poser reads:** what the CLI sends Figma: names, tokens with their values,
  texts, the markup of drawings and the bytes of pictures.
- **What a poser can make the CLI write:** its answers are taken for Figma's reading.
  `dsc sync --apply` and `dsc generate --from figma` write them into contracts, last
  agreed copies and props types. **With `code.create` in the setup file they also
  become a new component and its stylesheet.** What is written there is quoted and
  checked as any name from Figma is (0039, 0040, 0044), and the files stay inside the
  setup file's folder. **A token swap too:** an answer that binds a layer to a variable
  whose name is a token code has makes the contract take that token, and where a render
  proves the swap, that one name is changed in the component's own stylesheet (0037).
  A number a designer typed is written the same way (0088), as the writer of a new
  stylesheet would write it: a length, a number, a color, one of the field's words.
  The new name is a token code already has, the trial must move exactly what was
  asked, and a stylesheet outside the setup file's folder is never the component's own.

That is accepted for a development tool; it is written here so nobody is surprised. A
secret the CLI and the plugin share would close it, and is the owner's to decide
([0044](decisions/0044-harder-edges.md)). One Figma file runs one plugin at a time, so
the plugin has to be the one running while a command needs Figma.

Two more things a setup file's owner should know, listed and not fixed:

- **A symlinked folder on the way to a new component is followed**, so the file can land
  outside the setup file's folder. It never replaces a file.
- **`code.browser` is run as given.** A setup file names a program, so a setup file from
  someone else is to be treated like code.

## Stages

Each stage ends with a demo the owner runs. The next does not start before that. For
Stage 3, record [0051](decisions/0051-the-stage-is-ours-to-evaluate.md) holds the owner's
words of 2026-12-07 and how his coordinator reads them.

- **Stage 1 (built, accepted): the interface loop.** Props, options, defaults and states
  through every joint: CLI, core, plugin, bridge, both writers. Demo:
  [demo-stage-1.md](demo-stage-1.md).
- **Stage 2 (built, accepted): the look loop.** Parts, fifteen style fields,
  tokens and variables, `when` rules. Figma is drawn and kept in step. Code's styles are
  changed by hand, line by line. Demo: [demo-stage-2.md](demo-stage-2.md).
- **Stage 3 (built; checked by the agent on 2026-12-08; merged that day): the rest of the look, and the
  Figma-first half.** More of the vocabulary first: the owner handed the picks to the
  agent on 2026-12-06, and each is a record in [decisions](decisions), 0002 onward.
  Then: `--prefer` for conflicts (built, 0034). A token swap in CSS Modules where a
  render proves it (built, 0037). The plugin gains Paste and Copy (built, 0036), and
  `generate --from figma` arrives (built, 0035). The same components styled another way
  (Tailwind) give the same facts (built, 0038, as a second fixture and a test; planned
  for Stage 2 at first). A new component from a template (built, 0039: the
  component's file with its interface; and 0040, which goes beyond the plan's words:
  its stylesheet, written from the contract). After five review rounds: a part that
  is not displayed (built, 0047), a table of ordinary CSS (0049), and a component that
  fills shown at a declared width on both sides (built, 0050). A part that is there
  only where its text is given (0052) is recorded and not in the stack. Demo:
  [demo-stage-3.md](demo-stage-3.md).
- **Stage 4: first reading on a real system.** The owner names one React library and one
  Figma kit. The tool runs unchanged. Only general rules get fixed. Its demo ran against
  a kit in the owner's own files, outside the repository.
- **After Stage 4 (the agent calls it Stage 5; the owner has named no stage after the
  fourth): counts that mean what they say.** A prop that takes one of its options or
  a table of them is a choice (built, 0060). A variable code has no token for is
  compared by what it is worth (built, 0061). `dsc init` (built, 0062). A second
  system is read from code alone, and a prop that is an attribute is declared
  (built, 0063). Its kit is not read yet. Its demo ran outside the repository, as Stage 4's did.
- **The private beta (the goal since 2026-12-10, "Yes, code first"):** code comes
  first and the tool draws the set. Twenty components of the two systems are drawn
  into the project's Figma file and counted. Built for it so far: `children` from React's types (0064),
  `figma.fonts` (0065), a see-through variable read as bound.

Not planned; each needs the owner's decision: automatic style edits for Tailwind and
StyleX, finding nested components without declaring them, publishing, Code Connect
output, YAML.

## Calls the owner has not confirmed

From the plan:

1. No code is carried over from the earlier attempt.
2. Our own plugin with one localhost WebSocket, so the tool depends on no other tool.
3. JSON only.
4. A rename in Figma changes only the Figma label.
5. Deleting needs `--allow-delete`.
6. Code-side changes are automatic only where the type check proves them safe. (Stage 3
   adds one for styles, proved by a render instead: a token swap, 0037.)
7. Paste, Copy and creating a React component from Figma wait for Stage 3.
8. Real systems are rendered through their own Storybook. This is not built: Stage 2
   mounts each component itself, with the stylesheets the setup file names. Whether that
   is enough for a real system is a Stage 4 question.
9. Names: `dsc`, `core`, `cli`, `plugin`, pnpm, Node 20.
10. The size budgets.
11. A same-named Figma set is offered for pairing, never adopted silently.

Made while building Stage 1:

12. **Inherited props are not carried.** An `aria-label` the component declares itself
    becomes a Figma property. The dozens of `aria-*` and DOM attributes a component
    inherits from React's types do not; they are counted in the report. Carrying them all
    would put some fifty text properties on every Figma component. Since
    [0113](decisions/0113-props-a-component-is-given.md) the setup file can name the
    ones a system wants read (`code.props`).
13. **A text prop with no default in code gets its own label as the default** (`children`
    gets "Children"), and an `aria-*` prop gets an empty one, because Figma needs every
    property to have a default. Edit the contract to change it.
14. **`contracts/.base/` is meant to be committed** with the contracts. It is the last
    agreed copy the merge compares against, not a measurement. Without it a teammate's
    sync cannot tell a removal from an addition.
15. **Option labels come from the naming rule** (`md` becomes "Md"). A nicer label
    ("Medium") is written once in the contract under `bindings.figma.values`.
16. **A state property a designer leaves with only its resting option is left alone.**
    It says the same as "no states". When the tool itself removes the last state, it
    removes the property.
17. **The exit codes** above, including code 1 when Figma is named in the setup file but
    could not be reached.
18. **What sync passed on goes back with its source**, without `--allow-delete` (see
    "How sync decides"). The other choice was to leave it in the contract until a person
    removed it.
19. **The state of the default variant is the designer's.** The tool sets it once, when it
    makes the state property, and reports it after that instead of moving it back.
20. **Names that would collide on one side block the contract**, by name, instead of one
    silently winning.
21. **`dsc sync` (the dry run) and `dsc status` write nothing, not even the last agreed
    copy.** When only that copy is behind, they say so and point at `dsc sync --apply`.

Made while building Stage 2:

22. **Fifteen fields first.** Decision 0001 lists more: hug, fill or fixed size, shadow,
    opacity, letter spacing. Shadow, opacity and letter spacing are named `not carried`
    for now, and so is alignment, which is not in the decision. A fixed size in code is
    not read or named yet. Carrying
    more is the owner's choice, field by field.
23. **Three short names.** `border-width`, `border-color` and `border-radius` each stood
    for one value on all sides or corners. Stage 3 replaced the first and the last with
    the CSS longhand names ([0006](decisions/0006-border-sides-and-corners.md)).
24. **The installed browser, driven directly.** No browser package was added. The reader
    starts Chrome, Chromium or Edge and talks to it over its own pipe. So `dsc check`
    needs a browser on the CI machine.
25. **How a token finds its variable is a rule in the engine**, not something declared:
    the variable's code syntax for the web, else its name with `/` as `-`. The plan had it
    in the setup file.
26. **New variables** go into the one collection named in the setup file, named after the
    token, with a value in the default mode, and since 0161 in each mode the setup names.
27. **One last agreed copy of the look per side.** The interface has one shared copy. The
    look needs two because code's styles are changed by hand, so code is often behind.
28. **By-hand lines name the component's file, the part, the field, both values and the
    combinations.** They do not name a place in the CSS.
29. **A part is found in code by one selector step**, and in Figma by its mark, then by
    its layer's name.
30. **The plugin writes notes into the file**: on every layer it makes or writes to, and
    on variants it has not drawn yet. Stage 1 already marked the sets it made.
31. **The tool rearranges the variants inside a set it made**, because drawn variants
    change size. It never lays out again a set a person made, and never moves a set. In a
    person's set the one thing it moves is the default variant: when the default changes,
    two variants trade places.
32. **Parts are proposed once**, from the default combination at rest. After that the
    anatomy is edited by hand.
33. **Pointer states come from the look.** Code adds hover, active or focus-visible to the
    contract when something the look carries changes under it, and never removes one.
34. **What the browser supplies is a fact.** A button's own padding or font is recorded
    like a value the stylesheet gives. The fixture's inner buttons got
    `font-family: inherit` for this reason.
35. **Up to two changes to Figma per `sync --apply`:** properties and variants, then their
    look.
36. **The dry run lists every variable it would make**, one line each. On the fixture's
    first run that is 52 lines.
37. **The loop removes the sets its last run drew itself, and leaves the variables.** It
    keeps a list of its own of each set it draws, and removes those and no other (after a
    review, 2026-12-06: its eleventh step took every set on the page into the copy, and
    the next run asked the plugin to remove each). That step reads the four sets by name,
    and before a Paste that could draw the loop goes to the configured page.
38. **A prop named `state` in a contract takes no part in the look.** Rules use that word
    for the state. Since 0200 the tool names a new one `stateProp`.
39. **The last agreed copies got bigger.** They now hold each side's look as rules. They
    are still meant to be committed.
40. **Four repairs the design review suggested were named instead of built:** a set from
    the Stage 1 build read as a drawing, a box part found by its place, a part renamed in
    the contract, and sets that grow sideways. Each is under "Known limits".

Made while building Stage 3's vocabulary. The owner handed the picks to the agent; each
field is a record, 0002 to 0008. These are the calls inside them that go past what the
owner was shown:

41. **`text-align` was added** though it was not among the seven choices, because a text
    wider than its words looks wrong without it (0005).
42. **`border-width` and `border-radius` were replaced, not kept beside the longhands**
    (0006). The report still says the short name when all four change the same way.
43. **Every shadow is carried, never as a token** (0007). The tool turns clipping on for a
    frame whose shadow has a spread, because Figma draws a spread only there.
44. **The order of shadows is turned around for Figma**, which draws the last one on top
    where CSS draws the first. Seen by eye, once.
45. **A variable for an opacity token holds a hundred times the value** (0003).
46. **A component that fills is left hugging in Figma, and any size it has there agrees**
    (0008). The other choices were a mark on the variant, or a width declared in the setup
    file. Since 0050 this holds only where no width is declared and none was last agreed
    (call 152): a frame left at a width the contract has taken out is written back to
    hugging.
47. **A part that fills inside a box that hugs is written as it is** (0008), on what the
    plugin was seen to get from Figma, not on anything Figma documents.
48. **A `button` element is read as putting its text in the middle from top to bottom**
    (0008). It is the one place the engine knows an HTML tag.
49. **An element with a width or a height of its own is proposed as a box**, with its text
    as a part inside it, so the text has somewhere to sit.
50. **A decoration is read from the nearest element above that sets one** (0005).
51. **The fixture grew** so the loop can show each field: an accent border and square
    corners on the Alert, a fixed size on its dismiss button, capitals and letter spacing
    on the Badge, a dimmed close button, an underline and a second shadow on the Toast, a
    smallest width on the Button.
52. **A plain block of blocks is read as a column, and margins between items as its gap**
    (0009). It adds no field. Inline flow stays `can't compare`: the space between inline
    elements comes from the spaces in the markup, which no style states.
53. **An inline SVG is a third kind of part, a drawing** (0010), with its markup in the
    contract. The other choice was to keep it out of the contract and name it. An image's
    picture stayed named until record 0025: carrying it means sending the file's bytes
    to Figma.
54. **A drawing's markup is rewritten by the reader** so that it stands on its own, and a
    fill or stroke that follows the text color is found by changing that color once.
55. **An outline is drawn as a frame of its own** (0011), so its distance from the box is
    exact whatever is behind it. The other ways, a second stroke or a shadow, cannot show
    the gap without knowing the background.
56. **A true/false prop that changes the look is a variant in Figma** (0012), declared on
    the prop and proposed once. The other choices were to guess it on every run, which
    would rebuild a designer's set when a style changed, or to leave such props named.
57. **A pseudo-element is read as a child element** (0013), so the contract, the rules and
    Figma need nothing new for it. One in the line stands in a row with the words, which
    inline elements still do not: between it and the words there is no markup.
58. **A corner in percent is carried as pixels** (0014), read from the box as laid out.
    The other choice, a percent in the contract, has nothing in Figma to stand for it.
59. **A part out of the flow is told by four sides, with no field for the position**
    (0015). All four `auto` is in the flow. The other choice, a `position` field beside
    them, would let a contract say "out of the flow" with no place, which neither side
    can draw. Only what is placed against its own parent is carried: that is the one case
    where code's containing box and Figma's frame are the same thing.
60. **The middle is a word on the near side** (0016): `top: center`, `left: center`. The
    other choice, the pixels the middle comes to, would be right in the drawn variant
    and wrong as soon as the frame is another size; Figma has a constraint that says
    what code means. Only one side says it, so a contract cannot say two things about
    one pair.
61. **Which part lies over which is a value of the box they are in** (0017): `z-order`,
    one list. The other choices were the order of the parts in the contract itself, which
    is proposed once and cannot differ by state or follow a designer; and a number on
    each part, where moving one layer changes the numbers of the others. Code's order is
    worked out from what CSS fixes, never from `z-index` alone.
62. **A frame clips only where code says so, and a spread is drawn from a rectangle of
    its own** (0018). The other choices are in the record: clip for a spread as before;
    draw a hairline spread as a second ring; clip with a mask; put every shadow on a
    layer of its own.
63. **A contract leaves resting values unsaid, and a field that is left out is read
    beside the last agreed copy** (0019; the owner was told and can say no on the pull
    request). The other choices: silence always means "at rest", under which a contract
    would claim the resting value for a field that joined after it was written; or a
    number in the contract that says which vocabulary it was written with, which every
    new field would have to be registered against.
64. **A short object is written on one line** (0019), by one fixed rule: at most 100
    characters, and never a part's `styles`, a rule's `set`, or a list of parts, props
    or rules.
65. **A box that both clips and has an outline is clipped with a mask** (0020), and no
    other box is. The other choice was to leave the outline cut off. A mask everywhere
    would be one way in place of two, but it is not what a designer looks for when a
    frame clips.
66. **Cut-off text is one field, the number of lines** (0021), for the one-line ellipsis
    and for the limit on lines alike. The other choice, a field for `white-space` and
    one for the ellipsis, would carry `nowrap` without an ellipsis too, which Figma has
    no way to show for a text of a set width.
67. **Core plans how a frame clips, and puts it back where a designer changed it**
    (0022). The other choice left the choice in the plugin, where no test reaches it,
    and left an outline cut off until something else changed. The put-back is the one
    write to Figma that is no fact of the contract; it always has a line in the report.
68. **A set is left as a fresh draw would leave it** (0023), after every write to it. The
    other choice was to list it: one contract, two drawings, depending on what a layer
    held before.
69. **A gradient is told by its angle, as CSS tells it** (0024), and the plugin turns it
    into Figma's fill for the frame's size. The other choice, Figma's own numbers in the
    contract, would hold only for one size. Only gradients along a line are carried;
    the others are named.
70. **A picture is its path and the hash of its bytes, compared on the hash alone**
    (0025). The other choices: the path alone, under which a file that changes its
    bytes would not differ and one that moves would; or the hash alone, which nobody
    can read. The bytes go to Figma and never come back.
71. **A line to a corner keeps its word, and Figma's fill reads as that word only where
    the tool wrote it** (0026), by a note on the frame. The other choices: read every
    fill that runs to a corner as the word, under which `135deg` on a square box would
    differ after every sync; or have code say the word where its angle comes to a
    corner, which breaks where the two sides lay a box out a fraction of a pixel apart.
    A gradient around the middle is carried in its plain form only.
72. **A grid of one row or one column is read as that row or column** (0027), with no
    new field and no new kind of frame. The other choice was Figma's own grid for every
    grid: new fields for tracks, a second gap and spans, and a second kind of frame in
    the plugin, for a designer to meet a grid of one column where a stack would do. A
    grid with more than one row and more than one column stays named.
73. **A side's own color is a field beside `border-color`, and Figma draws it as bands of
    one gradient stroke** (0028). The other choices: four colors in place of the one,
    which would change every contract; one value holding four colors, where a field
    holds one token at most; layers or inner shadows for the sides, which the look
    reads for other things. Dashes are drawn in the lengths Chrome draws, and only those
    read back as dashes.
74. **`flex-shrink` at `0` or `1` gets no line** (0030), where the other styles that are
    not carried each get one. `0` is what Figma draws, and `1` is on every element, so a
    line would stand on every part. The other choice was a line for every item that
    says `flex: none`, which is most icons.
75. **Words with elements in them are one plain text, and the elements' own styles are
    named** (0031). The other choice was ranges of one Figma text, which would carry the
    styles but cannot follow a text property and have no layer to mark. The room of a
    space between two pieces in a line is asked of the font, not left to a text's end,
    where Figma drops it.
76. **Two items pushed apart are `space-between` only where no other room stands between
    them** (0032). In a frame that hugs, Figma puts two such items side by side and does
    not use the gap, where a browser keeps a gap or a margin. The other choice was to
    carry it with a gap too, and be wrong at the width a variant's own frame has.
77. **A tool-made set that grew over something is put at the end of the page, and
    nothing else moves** (0033). The other choice was to push its neighbors along, which
    moves things that did not change and cannot be done past a person's own layer.
78. **`--prefer` names one side for every conflict of a run, and only conflicts** (0034).
    The other choices: a side per fact, which needs a way to name facts on the command
    line; or the named side winning everywhere, which would overrule changes nobody
    disputed. `dsc status` does not take it, so a status never shows a conflict as
    settled.
79. **From Figma, a layer gets a part only where it is a frame or a text in every
    variant** (0035). The other choice was a part for every layer of the default variant,
    under which the next sync would draw the part wherever a variant lacks it, and the
    first sync after `generate` would have something to write. The count of layers left
    out is given for each set.
80. **Under Paste, a contract holds every field: what it leaves out is drawn at rest**
    (0036). A contract file leaves out resting values, and in sync the last agreed copy
    says which fields it holds. Paste has no such copy. The other choice was to leave a
    field the contract is silent on as Figma has it, under which a set would keep what a
    placeholder or a designer had put there, and read back as values nobody chose.
81. **Under Paste, the contract counts wherever the set differs, and nothing is taken
    from Figma** (0036). It is `--prefer contract` with nothing agreed before. The other
    choice was to stop at a difference, which would make Paste useless on a set that
    was ever touched.
82. **Paste refuses a picture the file does not have, as it refuses a token** (0036).
    The coordinator decided the token. A contract carries a picture's hash and not its
    bytes, so the same reason holds. The other choice was to draw the rest and name the
    picture, which is a drawing with a hole.
83. **Under Paste, a number variable is pixels, but for a font weight and an opacity**
    (0036). A variable does not say its unit, and the field it is used for does.
84. **Paste selects the set and brings it into view** (0036). The other choice was to
    leave the view alone, and a person would have to look for what was drawn.
85. **The plugin takes its placeholder's gray and corners away before it draws**
    (0036). The other choice was to have core write every resting value on a new
    variant, which is twenty more values in every write and still depends on core
    knowing what the plugin's placeholder looks like.
86. **A set with no note has only its look changed by Paste** (0036). The coordinator
    decided that Paste never adds options because it does not know a set's names. For
    a set nothing was written to, the other choice was to refuse it altogether, also
    where the defaults fit and only a color differs.
87. **Reading leaves no note** (0036). `generate --from figma` and a sync with nothing to
    write do not note the names on a set. The other choice was to have every read with
    a setup file write the note, which makes a read change the file.
88. **Where the bound set is on another page, Paste goes there** (0036). The other
    choice was to draw nothing and name the page, which makes the person go there and
    press again for the same result. Either way no second set is made.
89. **The live loop's press goes over the bridge, to the code behind the buttons**
    (0036). The other choice was to drive the window itself, which needs a way to click
    in it that only a person, or one Mac's accessibility, has.
90. **Paste adds a property or an option only where the contract knows everything the set
    has** (0036). It also refuses where a designer added something of their own and the
    contract adds something else, which is no rename. The other choice was to guess a
    rename from what two properties share, which is a guess.
91. **With more than one set marked for a contract, Paste names them and tells how to go
    on, and takes none** (0036). The coordinator set the outcome. The agent's part is
    the way on: delete all but one, or bind the contract to one with what Copy gives.
    A contract that is bound is drawn on its set whatever copies there are.
92. **A trial proves a swap only when nothing else moved** (0037). Everything code reads
    differently after the change must be a value code was asked to change, and be
    exactly what was asked. The other choice was to accept a change that brings code
    closer, which would write half-right edits.
93. **Only a stylesheet that styles the rendered component alone is edited** (0037):
    the component's own file is the only file of the project that imports it, and that
    file exports nothing else. The stylesheet of a component inside it, or one that two
    components of one file share, styles more than was rendered; there nothing is tried
    and the report says why. And a proven swap is written only into the text it was
    proved on, never on top of another write of the same run. The coordinator's terms
    (2026-12-06), after a review found that the first words, "one file of the project
    imports it", let both through. The other choice was to render every component that
    uses it, which the tool cannot list for sure.
94. **At most eight places are tried for one component in one run** (0037). Each trial
    renders the whole component once more. With more places, all of them stay by hand.
95. **Places that pass by themselves are tried once more together; if that fails, only
    the first is written** (0037). The other choice was every subset, which is too many
    renders.
96. **A run without `--apply` runs the trials too** (0037), so it can say what it would
    swap. They write nothing. `dsc status` and `dsc check` run none.
97. **A key the setup file does not know ends the command with code 2**, as every other
    mistake in the setup file does ("Five commands"): one kind of mistake, one way out.
    The coordinator first said code 1 and confirmed 2 on 2026-12-06.
98. **A new component is written in `dsc sync --apply`, for a contract that names none,
    once the setup file has `code.create`** (0039). The coordinator set that it happens
    in sync and adds no command.
99. **`code.create` has four keys, all needed, and a `file` that lands outside what
    `code.components` finds is a mistake in the setup file** (0039; the second half is
    the coordinator's term).
100. **The template is not a language**: four places to fill, no loops, no conditions
    (0039). The other choice was sections that repeat for each prop, which lets a system
    say more of its house style and is a language to keep.
101. **The component's name is the contract's name as one word; a name that gives no
    identifier stops it, with no guess at a repair** (0039; the coordinator's term).
102. **Every prop of the contract is written, optional, with the contract's default**
    (0039), so that the component reads back as the contract.
103. **The disabled state is written as the prop the setup file declares for it; the
    other states are styles** (0039).
104. **One element for each part; a box and a text are the elements the setup file
    names; a part a true/false prop shows is written only when it is true** (0039).
105. **Each enum and true/false prop is on the root as `data-<prop>`, in kebab-case**
    (0039). The other choice was a class for each option, which needs a stylesheet.
106. **No class names and no stylesheet with the component's file** (0039), so that the
    piece stands where the look's piece is dropped.
107. **The file is proved before it is kept, as an edit is: written, checked, and taken
    away again if it does not hold** (0039). The coordinator's terms: made with the flag
    that fails where a file exists; only what the run made is taken away; a file left
    by a run that died is named by the next run. And (2026-12-06, after two reviews):
    a file is kept only with a contract that names it, so where the contract is not
    written after all, the file goes again; a part's name is checked where contracts
    are checked and quoted where it is written, so that no text from a contract or
    from Figma ends an attribute or a string in a file the tool writes.
108. **A part is found by a mark on its element, `data-scope` and `data-part`, not by
    its tag** (0039). The coordinator asked that a selector survive a changed tag and
    never match another component's part; the two attributes are the agent's way.
109. **A drawing gets no element in a new component** (0039). It is named, and the
    contract finds it by its mark like any other part, so nothing else is taken for it.
110. **The tool does not know what element a set should be**, and says so once, when it
    writes the file (0039).
111. **What a component the tool has just written shows is where code stands, not what
    code says** (0039). Otherwise the browser's own look of the bare component would
    stand against the contract's, value by value, as conflicts. It is the rule a new
    option already has.
112. **`code.create.styles` names where a new component's stylesheet goes; it is not
    needed, and it must be a CSS Module** (0040). The coordinator's term: its path is
    checked like `file`.
113. **Each part has a class of the stylesheet, on its element, beside its mark** (0040).
114. **A rule's selector is the part's own path from the root, child by child** (0040),
    so that it reaches no other component, also the same component nested inside.
115. **A rule's conditions stand on the root inside `:where()`** (0040), so that the
    later rule wins, as in the contract. Without it a rule with two conditions would
    always outweigh a later one with one.
116. **The stylesheet is one the token swap can edit: a CSS Module that one file
    imports, tokens as `var(--name)`, one declaration on a line** (0040).
117. **The writer writes a field only where the CSS property has the field's own name and
    takes the contract's value as it is** (0040). A part's own styles leave out what is
    at rest.
118. **Three things go along: a flex box with a direction, every box as the contract's
    resting box, an outline's style with its width** (0040).
119. **Not written: where an out-of-flow part stands, the order of layers, gradients and
    pictures, shadows, a number of lines, a part's hug and fill** (0040). A part's hug
    and fill is written since 0041, the rest since 0042.
120. **A declaration is kept only if a render reads back exactly the contract's value
    wherever that rule gives it; the file is made empty and written once proven**
    (0040). A declaration whose rule gives its value nowhere is not kept either: no
    render shows it. The coordinator's terms: every declaration a render proves is written; a
    value that agreed without the stylesheet and differs with it is a `By hand` line,
    named apart once, and never travels to the contract or to Figma. (The first term,
    no declaration at all where one such value shows, held back 216 values of the
    fixture's alert for 8, and the coordinator changed it.)
121. **Where the template does not import the stylesheet the way the class names need,
    both files are taken away again, and the reason says exactly that** (0040).
122. **A part's size in a new stylesheet is said the way the reader reads it** (0041): a
    fill along the direction of the box above as `flex: 1`, across it as
    `align-self: stretch`, a hug as nothing. The coordinator's terms: written as the
    reader reads it, on both axes, proved by a render, in the declarations a person
    would write.
123. **`flex: 1`, not `flex-grow: 1`; `align-self: stretch`, not `width: 100%`** (0041).
    The reader reads each pair alike, so a render cannot choose. `flex: 1` is what a
    person writes, and it shares the room evenly, as Figma was seen to draw layers that
    fill; `100%` would take the whole row along the direction.
124. **A `when` rule says the whole size: the length or `auto`, and whether the part
    grows or stretches** (0041), because it may be taking any of it back. A part's own
    styles leave out what a bare item has.
125. **Which way the box above runs comes from the contract, where the rule gives the
    size. A row here and a column there: nothing is said of hug and fill** (0041).
126. **A root that fills in height is not written** (0041). What it would fill is
    outside the component.
127. **A part out of the flow has its size written as a part in the flow, until where it
    stands is written** (0041). Taken back by 0042: where it stands is written, and
    nothing is said of its hug or fill.
128. **An out-of-flow part is `position: absolute` with its sides; the box above it gets
    `position: relative`; held to the middle is `50%` and one `translate` back for both
    directions** (0042). `translate`, not `transform`: it says only the shift.
129. **Where the top and the left are not held the same way in all of a rule's
    combinations, the side is written with no way back, and the render tells** (0042).
130. **The order of layers is a `z-index` on each part of the box, its place in the
    order, and is written only where the order is not the contract's without it**
    (0042): the stylesheet is tried once more without them. A box that holds an
    out-of-flow part always says its order for that trial, also where the contract has
    `auto`.
131. **A text cut off after some lines is the same four lines for any number, also for
    one** (0042).
132. **Gradients and shadows are the contract's text with each color as CSS has it**
    (0042).
133. **A picture that covers or fits also gets its size, `center` and `no-repeat`, said
    for every background of the box** (0042). The coordinator's term: a picture is
    written only where the contract names its file.
134. **A background with a picture that cannot be written is left whole, gradients too,
    and the report says what a person does, before the write and at it** (0042).
135. **A trial of a new stylesheet that throws takes the new files away again** (0042).
136. **A path in the contract stays while its hash is the contract's; where code shows the
    picture it is code's path; the `By hand` line names the file** (0042). The
    coordinator's term, in place of 0025's "a picture code does not have is written
    with no path".
137. **Parts that fill one box along its direction and were not laid out evenly read
    can't compare there** (0043). The coordinator's term: the reader renders, so it can
    see that they are not even. Even is within half a pixel, among the items in the flow
    that grow and state no size of their own.
138. **A hello that is wrong closes that socket and ends nothing; the window passes on only
    read, apply and press** (0044, the coordinator's terms). No shared secret: the
    design accepts a poser, and that is the owner's to change. The plugin still dials
    `localhost`: Figma's manifest did not take `127.0.0.1` (the plugin stopped when it
    was tried).
139. **A token's name is letters, digits, `_` and `-` before it is written as
    `var(--...)`; a path from a contract is held to the folder after it is resolved;
    every printed line has its control characters replaced by `?`** (0044, the
    coordinator's terms).
140. **The plugin's own code is tested against stand-ins for Figma's nodes**
    (`packages/plugin/test`): plain objects with the fields the code touches, each
    encoding what was seen in Figma for its case. They hold what the plugin reads and
    what a write leaves alone. Only the live loop and a person check Figma itself.
141. **A refit after a write writes only where a gradient's line runs, and only on a
    frame whose size changed** (after a review, 2026-12-06). The coordinator's term: a
    write changes nothing it was not asked to write.
142. **After a write, no layer the write did not name is changed, and on a named layer no
    field it did not name** (the second review round, 2026-12-06). Three passes run over
    the whole set after any write, because a change of words or of a size reaches other
    layers: layers that fill are let hug for a moment, shadows stand where the frame's
    clipping lets Figma draw them, and a border in bands is as deep as its sides. Each
    now leaves what it finds: a text keeps a fixed size on its other axis; shadows move
    only when a frame starts or stops clipping, as the effects they are; a border is
    fitted again only where the tool drew it and its frame has another size, and only
    its paint is written. A write of a color keeps the paints that are turned off. An
    order of layers is refused where two layers carry one mark. It is held by a check,
    not a list of cases: in the plugin's tests, everything of every layer of a set, raw,
    before and after an unrelated write, on a set with one of each thing a designer
    might add. The live loop's step 14 holds the part a contract can say, through
    the plugin's ordinary read: a text with a fixed height that fills, and a hidden
    layer held on two sides. A hidden shadow, an effect style, a variable on a shadow
    and a border of a person's own cannot be made with the operations the plugin has,
    and no request that writes raw fields is added for them (the coordinator's call):
    they are a check for a person in `docs/demo-stage-3.md`.
143. **A distance that comes with a token stands at what the variable is worth in the
    Figma file** (the same round): a side's distance, an outline's width and its
    distance. A bound field does that by itself; a position cannot be bound, so the
    plugin places it and notes the variable. Placed at code's number, the note did not
    count where the file's variable is worth another, and every sync wrote it again.
144. **Two sides that meet in two colors read can't compare in code, unless one is 1px**
    (0045, the coordinator's rule). The other choices: to carry them and call a bar a
    triangle, or to draw each side as a shape of its own, which is a fourth helper layer
    and an estimated 120 to 180 lines.
145. **What the plugin's window says is made in core, and what the contract does not say
    is said by itself** (the fourth review round, 2026-12-06; the coordinator agreed).
    A set is said to be as the contract says only where every value the contract says,
    written out or at rest, was read from it and agrees. A field the contract is silent
    on that has no resting value (how wide a part is) is no difference and no
    agreement: it gets a line of its own. Above three part-and-field pairs a reason is
    said with a count, as in the report.
146. **How a size is read in code** (0046, the coordinator's nine rules). The agent's
    calls in it: a stated length is held against the layout only along a flex box; a
    form control hugs in a plain block and is stretched across a flex box, in a grid and
    where both sides hold it, as Chrome lays it out; a `flex-basis` in pixels is read
    as the length and no longer named as not carried.
147. **The room of white space is as wide as a space is where the white space lies**
    (the same round). Whether there is room is asked of where the parts' words stand in
    the line. How wide it is is asked of a space put into the element that holds the
    white space, so that the same space reads the same number wherever in the line it
    stands: measured between the words themselves it came out as 4.44px in one place
    and 4.45px in another.
148. **A last agreed copy with no contract beside it is replaced** when `generate`
    writes that contract again (the same round). It is the tool's own file. A new
    contract never writes over a file, whatever the case of its name, and the copy of a
    living contract is named after that contract's file, so it is caught with it.
149. **A new component comes from the contract the run leaves** (0048, the coordinator's
    term, in the fifth review round). The agent's calls in it: what the contract takes
    in that first look is noted as passed on from Figma, as in any round; a merge that
    would not be valid makes no component; a component taken away again leaves code
    read as "the contract names no component".
150. **A table of ordinary CSS, and what it made the reader say** (0049, the
    coordinator's order, in the fifth review round). The agent's calls in it: the line
    about a font the machine does not have is said first and does not change how a
    command ends; whose font a room of white space was measured in is taken from the
    row, the box and its items; a property that is handed down is named on the part
    where it starts; `white-space` is named for `nowrap` and `pre`, not for the values
    that wrap; the fonts a page loads are waited for. In the tenth rule of 0046: where
    `fill` is not held against the layout (along a flex box, in a grid, out of the flow,
    with a minimum or a maximum, in a box that scrolls), and `hug` only for the width.
151. **A part that is not displayed is carried as `display: none`, and its other values
    read as it would show them** (0047, the coordinator's term for carrying it). The
    agent's calls in it: the element is asked how it lays out by the `display` it has in
    the nearest mount that shows it (the same state, and the most values alike); an
    image or a drawing, which is laid out at no size where it or what holds it is not
    displayed, has the size it has in that mount, and what else only the layout says of
    a hidden part (a corner in percent) is read there too; a layer that a true/false property shows always reads `shown`; a
    variant's own frame is never hidden. The first try kept the other values at can't
    compare, and blank values of Figma's hidden layer came into the contract: taken back.
152. **A component that fills is shown at a declared width, on both sides** (0050; the
    coordinator's terms: the contract holds the width and the setup file gives the
    first value, the fixture declares 320px, a token bound to the width of a root that
    fills is the declared width, `generate --from figma` reading a fixed root as a fixed
    width stays a limit, with no width declared nothing changes but one line, and the
    rules the record lists; after a second review, also the coordinator's: the fact has
    two sides, the contract and Figma, code is mounted at the width and checked outside
    the merge, a root that is not as wide as declared ends the run with code 1, a width
    left where the root does not fill is refused and never deleted for a person, and
    `generate` never writes a width the check would fail). The agent's calls in it: the field is `shown-width`, a value of the look on
    the root, so one option can have its own (a full-width form, one variant a designer
    resized alone); the setup file's value is tried only for a contract with no parts
    yet; a mount takes its width from the contract's rules for its own combination,
    also for an option the contract does not have yet; a plain number in Figma counts
    as its word only where a width is declared or was agreed (the reading of rule 2);
    the two widths agree within 1/64 px; code is rendered again at most three times
    before a component is said not to settle; a zoomed root's width is counted in the
    pixels of the box it stands in.

From Stage 4, made by the agent under the owner's word of 2026-12-08 ("set a goal, and
then I give you permission to make the recommendations that you see fit"):

- The system of the first reading is Radix Themes, and it lives outside the repo. The
  agent cannot know whether the owner holds it out.
- `code.wrapper`: the setup file names the one component every component is mounted
  inside ([0053](decisions/0053-what-a-component-is-mounted-inside.md)).
- A component gets 30 seconds and 50 milliseconds more for each mount, one that runs
  out is not read alone, and two in a row are the browser's trouble.
- A look with more than 6,000 combinations of options and states is not compared, and
  the component is blocked with the count. The number is what was seen to fit on
  2026-12-08, not a rule of the design.
- How 0054 was built, after the owner's "Yes, build it" (2026-12-09): the word is
  `only`; options can be kept as well as props; the resting option has to be on both
  sides; a rule that names both sides' own is refused; one name that means two things
  is two props; a combination nobody has a word on starts as the one at rest; a
  true/false prop kept in code keeps `"kind": "VARIANT"` as its word for changing the
  look; no new component is written from a contract that keeps something in Figma
  ([0054](decisions/0054-combinations-that-do-not-multiply.md), "What was decided in
  building it").
- A default code does not write is the one option the component looks like with the
  prop left out ([0055](decisions/0055-a-default-that-is-seen.md)). Measured, not
  declared: the agent took that to be within "declared, never guessed", as a state read
  from the look is.
- A contract can say how far it reaches (`"reach": 2`: the combinations with at most two
  props away from rest), and the tool writes that once, for a new contract whose mounts
  are over the limit ([0056](decisions/0056-how-far-a-contract-reaches.md)). What is
  beyond is not in the contract: nothing is filled in. Decided in building it: no set
  is made in Figma that would have combinations beyond the reach; a part a true/false
  prop shows is held one prop nearer to rest; the mounts go around the contract's rest.
  Decided when the kit was paired: the steps are counted in what code has, so an option
  only Figma has is none.
- A part can be kept on one side, with the word a prop is kept with (`"only": "code"` or
  `"only": "figma"` on the part): the other side has no word on it and is not given it
  ([0057](decisions/0057-a-part-kept-on-one-side.md)). The owner was asked about pairing
  parts by name; measured, it was not names, and the agent decided this instead. Built
  the same day.
- The setup file can say which variable stands for which token (`figma.variables`,
  [0058](decisions/0058-a-variable-named-for-its-token.md)), for a kit whose variables
  have no code syntax. Measured first: names are a small part of what differs against
  the first real kit (2% of the values, once built), not most of it, as the agent had
  told the owner. Built the same day.
- A part's layer can be named by its path (`"layer": "checkbox-container/checkbox"`,
  [0059](decisions/0059-a-layer-named-by-its-path.md)). The tool reads and writes the
  layer at the end and makes none there. Built the same day.
- A new contract whose mounts pass the limit only once its true/false props are drawn
  as variants gets its reach in the run that writes it
  ([0056](decisions/0056-how-far-a-contract-reaches.md), point 10). Code is then read
  once more in that run.
- A prop that takes one of a list of words, or a table whose every key takes one of
  them (an option for each screen width), is read as a choice of those words; the
  table is not carried, and that is said
  ([0060](decisions/0060-a-prop-that-takes-a-table.md)).
- A value Figma holds as a variable that code has no token for is compared by what
  the variable is worth on its layer, and is a match where that is what the contract
  says; it is said once a component under "Not carried"
  ([0061](decisions/0061-a-variable-compared-by-its-worth.md)).
- `dsc init` writes a first setup file from where the components are, with the same
  first values for every system, guesses nothing from the project, and says what the
  file leaves to a person
  ([0062](decisions/0062-init-writes-a-first-setup-file.md)).
- A prop the setup file names as an attribute (`code.attributes`) is not carried and
  is given no sample text, and a text prop whose sample text no combination shows is
  said under "Not carried"; the tool names no prop itself
  ([0063](decisions/0063-a-prop-that-is-an-attribute.md)).
- `children` that React's types give is read where the contract has it, and a new
  contract keeps it where a render shows its text
  ([0064](decisions/0064-children-that-react-gives.md)).
- The setup file names the family Figma draws for one it does not have, and the CLI
  alone applies it ([0065](decisions/0065-the-family-figma-draws.md)).
- A paint bound to a color variable counts as bound where it stands at full opacity or
  at the opacity the variable has. No record: it is a fix to how Figma is read.
- The run that draws a new set gives the contract what the drawn layers have where
  it says nothing and code has no word, and decides once more. No record: the report
  already said "sync adds them to the contract"; this is the run doing it.
- A mixed color is read as plain red, green and blue. No record: two rows of the
  table of CSS had it as a named gap.
- What a beta user is given ([0067](decisions/0067-what-a-beta-user-is-given.md)): a
  packed CLI, the plugin as a folder, one page. Nothing is published; the package's
  name and version are the owner's to change.
- A box with nothing in it is read at its laid-out size, never as "hug". No record: a
  fix to how CSS is read, with two rows in the table.
- Content given as a prop ([0068](decisions/0068-content-given-as-a-prop.md)): a prop
  that takes what React can show is a text prop. Found by looking at the drawn sets.
- A prop that only some shapes of a union props type have is read
  ([0069](decisions/0069-a-prop-some-shapes-have.md)), where the shapes agree on its type.
- An element whose classes change with a true/false prop is the same part. No record:
  a fix to how the parts are read, with a row under the limits.
- A big write to Figma gets more time ([0066](decisions/0066-a-big-write-gets-more-time.md)):
  2 seconds a variant on top of the 120. The number is a guess from two draws.
- The rules of a look are unfolded and settled a field at a time, the conditions tried
  are made from the combinations still wrong, and the report gathers its reasons in
  place. The answers are the same; the agent changed how they are
  reached, without a record of its own, because the first real system's Button did not
  finish otherwise.
- The words for a set of combinations ("size=1", "6 of 18 combinations") are read off
  what the combinations share, and no longer found by trying every condition. Where
  none are given the answer is the count, also where a prop is kept on one side.
- The kit of the first reading is a community file, copied into the owner's drafts on
  his word of that evening, and only read.
- A float whose margins take back its whole width is read as out of the layout,
  held to the side it floats to
  ([0134](decisions/0134-a-float-that-takes-no-room.md)). The box it is in is said to
  have a position of its own, which among its own box's parts puts it over those
  with none: the agent took that for the smaller fault.
- The report's first lines say a picture at a size or a place of its own, as they
  say a gradient that does not fill its box (0131, added to on 2026-12-13).
- A picture a background shows once is a part of its own, an SVG as a drawing
  ([0135](decisions/0135-a-picture-shown-once-is-a-part.md)). In `main` since the owner raised the line cap on 2026-12-13.
- A prop can be named an attribute for one component, by its file
  ([0133](decisions/0133-an-attribute-named-for-one-component.md)): the form of the
  entry (`"src/Card.tsx:bg"`) is the agent's choice.
- A part alone in its box that code moves or scales from its place in the flow is
  said where the browser shows it
  ([0138](decisions/0138-a-part-moved-in-its-row.md)). In `main` since the owner raised the line cap on 2026-12-13. It was narrowed
  after its first build, and changes no older folder since.
- A part that code draws as another drawing in some combination has a drawing for
  each, as one more field of its look, `drawing`
  ([0139](decisions/0139-a-drawing-for-each-combination.md)). In `main` since the owner raised the line cap on 2026-12-13. It
  takes the place of 0115's line, and every contract with a drawing shows a line
  once that a sync settles.
- Two drawings that two true/false props bring to one place are told apart, where
  the props are variants, by the drawing each prop shows alone
  ([0140](decisions/0140-two-drawings-at-one-place.md)). In `main` since the owner raised the line cap on 2026-12-13.
- An item of a row with a margin above or under it is read as standing in a box of
  its own, with the margin as its padding, and a set gets a frame for it
  ([0141](decisions/0141-a-margin-across-its-row.md)). A margin under zero, the same
  above and under, makes the box lower than the item. Only for a new contract, or
  one that has a part for such a box. In `main` since the owner raised the line cap on 2026-12-13.
- So is every other item whose margin shows and is not the gap of its box, in a
  row, a column or a block's flow
  ([0164](decisions/0164-every-margin-that-shows.md)): above the first item, across
  a column, and between items that are not spaced evenly. A margin under zero at an
  edge is taken from the padding there.
- A grid whose named areas are one row, each name once, is a row where every item
  stands in one area by its name, in the order of the areas; a column with nothing
  in it is left out where it takes no room
  ([0142](decisions/0142-one-row-of-named-areas.md)). In `main` since the owner raised the line cap on 2026-12-13.
- White space a stylesheet puts at the end of an inline element's words, or before
  them, is room in the line, and content that is nothing but white space in the
  line is no part ([0143](decisions/0143-a-space-a-stylesheet-puts-after-words.md)).
  In `main` since the owner raised the line cap on 2026-12-13.
- A prop that takes one of its words, a list of them, or a table whose keys take a
  word, a list or a table again is a choice of the words
  ([0136](decisions/0136-a-list-of-its-options-and-a-table-in-a-table.md)). The line
  for the table names its keys in the alphabet's order, six at most, also for a
  table of 0060: that changed a line in reports that exist.
- The variable of a token with a dot in its name is named with `_` for the dot
  ([0137](decisions/0137-a-token-with-a-dot-in-its-name.md)): the sign is the
  agent's choice, and its code syntax keeps the dot.
- A state a script marks with an attribute is named in the setup file, `code.states`
  ([0144](decisions/0144-a-state-a-script-marks.md)): the key and its form are the
  agent's choice. A line its dashes leave undrawn is no part of a drawing
  ([0145](decisions/0145-a-line-its-dashes-leave-undrawn.md)); an empty box that fills
  a box that hugs is the size it is laid out at
  ([0146](decisions/0146-an-empty-box-that-makes-its-box-wide.md)); what a stylesheet
  draws alone in its box, with a margin or a shift, is out of the layout at its
  margin ([0147](decisions/0147-drawn-alone-in-its-box.md)); a grid whose named
  areas are rows is a column of those rows
  ([0148](decisions/0148-rows-of-named-areas.md)); the inner shadow of a frame with
  no fill is on a rectangle of its own
  ([0149](decisions/0149-an-inner-shadow-of-a-box-with-no-fill.md)); a folder's
  index is found as `.mjs` and `.mts` too
  ([0150](decisions/0150-a-folder-whose-index-ends-in-mjs.md)); more than ten props
  not carried for one reason are one line
  ([0151](decisions/0151-props-not-carried-for-one-reason.md)). All in `main` since
  the owner raised the line cap on 2026-12-13.
- A variable of another kind than a token's value is not the token's variable, and
  one of the right kind is made beside it
  ([0152](decisions/0152-a-variable-of-another-kind.md)): two variables of one name
  in a file, in two collections, is the agent's choice over refusing the write.
- A shadow whose color is `oklch(…)` is read
  ([0153](decisions/0153-a-shadow-in-oklch.md)); a layer of a background that is
  `none`, or sized at nothing, is left out
  ([0154](decisions/0154-a-background-layer-that-is-none.md)); a size worked out
  from a percent is the pixels the browser gave where a plain percent would be,
  and a `clamp` laid out at its middle value is that value
  ([0155](decisions/0155-a-size-worked-out-from-a-percent.md)).
- The values of tokens are kept in step, light and dark
  ([0161](decisions/0161-a-tokens-new-value.md)), so a variable that is worth
  something else than its token is a difference and ends a run with code 1. That was the
  question 0072 left to the owner.
