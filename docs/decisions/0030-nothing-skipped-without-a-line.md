# 0030. Nothing skipped without a line

Date: 2026-12-06. Decided by the owner's coordinator, on the worker's end-of-climb report
of that day. Built by the agent.

The report listed styles that change how a component looks and were not read at all,
with no line in any report: italics, `flex-wrap`, `flex-basis` and `flex-shrink`,
`aspect-ratio`, a filter, a backdrop blur, a blend mode. The tool said "all in
agreement" over them. The coordinator's word: carry italics; give each of the others a
`not carried` line; carry one only where it is a few lines and exact.

This widens [0001](0001-vocabulary-v1.md) and [0008](0008-size.md).

## Decision

### Italics are carried

- **A text has one more field, `font-style`: `normal` or `italic`.** `normal` is the
  resting value, which a contract leaves unsaid ([0019](0019-shorter-contracts.md)).
- **In code** it is the computed `font-style`. `oblique` reads `can't compare`.
- **In Figma** a font comes in styles, and an italic is one of them: "Italic" for the
  regular weight, "Medium Italic", "Bold Italic" and so on. So the style is written with
  the family and the weight, as one font, and read back from the style's name. A family
  that has no italic for the weight is named under "Needs attention", and the text is
  left upright.

Tried against Figma on 2026-12-06, before this record: a text whose weight is bound to a
variable keeps its italic. Setting the style takes the binding away, as any plain value
does, and binding the weight again leaves the text italic at the variable's weight. The
plugin already binds after it sets.

### `aspect-ratio` is carried where it is exact

A part with an `aspect-ratio`, one size in pixels and the other left to the ratio has
that other size in pixels too: the one the ratio gives, as long as the browser laid the
part out at that size. Where it did not (the part is stretched, or what is in it pushes
it), or where the size the ratio starts from is not in pixels, the size reads `can't
compare` with the reason. Before, it read `hug`, and an empty box with a ratio was drawn
with no height.

### The others get a line

Each is named under "Not carried", by part, with its value, once:

| Style | When it gets its line |
|---|---|
| `flex-wrap` | on a flex box that wraps |
| `flex-basis` | on an item of a flex box, when it is not `auto`. Not when it is nothing (`0px`, `0%`) on an item that grows: that is what `flex: 1` says, and it is how a layer that fills behaves in Figma. |
| `flex-shrink` | on an item of a flex box, when it is neither `0` nor `1` |
| `filter`, `backdrop-filter` | when not `none` |
| `mix-blend-mode`, `background-blend-mode` | when not `normal` |
| `clip-path`, `mask-image`, `border-image-source` | when not `none` |
| `rotate`, `scale`, `translate` | when not `none`. They turn, scale or move an element as `transform` does, which already has a line. |
| `visibility` | when not `visible` |
| `writing-mode` | when not `horizontal-tb` |

The last five rows were not in the report. They are the same kind of thing, and a line
costs one entry each.

**`flex-shrink` at `0` or `1` gets no line**, and that is a call. `0` is what Figma
draws: a layer that hugs or has a size does not get smaller when its frame does. `1` is
what every element has when nothing is said, so a line would stand on every part. What
`1` does shows only in a box that is too small for what is in it. It stays under "Known
limits".

**Why none of these is carried.** Figma can wrap a row, blur a layer and blend one, but
each needs more than a few lines to be exact: a row wraps only at a width a variant's
own frame does not have, a blur's radius is counted differently, and a blend mode mixes
with what is under its frame, where CSS mixes within a stacking context.

### In Figma

Three things a layer can have that were not read and had no line get one, by layer: a
rotation, a blend mode, and auto layout that wraps.

## Outside the decision

Still not read, with no line. Listed under "Known limits":

- Text: `font-variant`, `font-stretch`, `font-feature-settings`, `text-indent`,
  `word-spacing`, `text-decoration-style`, `-webkit-text-stroke`, `text-wrap`,
  `white-space` (but for one line with an ellipsis), `direction`.
- Boxes: `object-position`, `columns`, `list-style`, `zoom`, `overflow-wrap`.
- What moves over time or with the pointer: transitions, animations, `cursor`. None of
  them shows in a drawing that stands still.

## Changing it

A new numbered record in this folder.
