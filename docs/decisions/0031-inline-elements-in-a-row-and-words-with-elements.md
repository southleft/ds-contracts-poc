# 0031. Inline elements in a row, and words with elements in them

Date: 2026-12-06. Decided by the owner's coordinator, on the worker's design of that day
(`internal/designs-text-with-elements-and-uneven-spacing.md` in the Project's store).
Built by the agent.

A box whose children are not all blocks read `can't compare` for its direction ("its
layout is not a row or a column"), and its frame got no auto layout, so its parts lay on
top of each other in Figma. That was the heaviest thing left in the end-of-climb report.
Two shapes fall under it: elements side by side in a line, and words with elements in
them. The coordinator's word on the second: one plain text with the words exact and the
inner elements' styles named `not carried`. No ranges.

This widens [0009](0009-block-layout-and-margins.md) and [0013](0013-pseudo-elements.md).

## Decision

### Elements side by side in a line are a row

- **A box that is not a flex box or a grid, whose children in the flow all sit in the
  line on the baseline, is a row** with `align-items: baseline`. In the line: `display`
  is `inline`, `inline-block`, `inline-flex` or `inline-grid`. This was so for
  pseudo-elements around a box's own words; it is the same rule for real elements.
- **The box's own words stand in the row where they are, as long as they are one
  piece**: before the elements, after them, or between two of them, with no element in
  the middle of the words. The reader now keeps where the words stand. A text part for
  them is proposed at that place among the parts, so the layers come in the same order.
  The words can still show a prop.
- **White space between two pieces is room, and is read as the room the browser gave
  it**, in pixels. It adds to the margins between those two, and where the room is the
  same between every two it is the row's gap. It is a measured value, like the size of
  an image: it depends on the font.
- The same holds one level up for blocks: a plain block's own words in one piece, with
  blocks before or after them, stand in the column at their place.
- No new field, and nothing new in the plugin: in Figma it is an ordinary row.

Tried against Figma on 2026-12-06, before this record: a row can sit on the baseline,
with texts of two sizes lined up, and a frame in such a row stands with its bottom on
the baseline. A text that hugs drops a space at its end and keeps one at its start, so
the room of a space cannot be left to the text before it. That is why it is read as
room.

### Words with elements in them are one plain text

- **Where a box's own words come in more than one piece, with elements between them**
  (`Some <b>bold</b> text with a <a>link</a>.`), the box is read as having all those
  words, in order, with every run of white space as one space, and no child elements.
  So it is one text, and a sentence reads as a sentence.
- **The elements in the words are no parts, and their own styles are not carried.** One
  line says so, by part, with the elements: bold, a color, an underline, a background.
- This is done only where it is exact for the words:
  - every element between the words is `display: inline` and has words of its own (an
    icon or a line break in a sentence is not words);
  - none of the words is a prop's. A text property in Figma replaces all the words of a
    text, so a sentence that shows a prop in the middle of other words cannot be one
    text and still follow the prop. Such a box is left as it was: named.
  - the box has nothing put before or after its content by a stylesheet.

### Found on the way: the size of a layer that is hidden

The fixture's new sentence is shown by a true/false prop, hugs its height and fills its
width. It was the first such part, and it showed a fault that was there before: in Figma
it read as a fixed size, and sync did not settle. Figma answers "fixed" for the size of
a layer that is hidden, whatever it is set to, and does not take a size the way it is
told while the layer is hidden (tried on 2026-12-06). A part that a true/false property
shows is hidden in its component. So the plugin now shows such a layer for as long as it
sets its sizes, and reads a hidden layer's size from what stays set on it: whether it
stretches or grows in its frame, and how a text or a frame takes its own size.

## Outside the decision

Reads `can't compare` for the direction, as before:

- **An element in the line that is not on the baseline** (`vertical-align: middle`).
- **A box with both blocks and elements in the line** among its children.
- **Words in more than one piece that cannot be one plain text**: a prop among other
  words, an icon between words, an `inline-block` between words.

Not read, and listed under "Known limits":

- **A line that wraps.** A row does not: in Figma the pieces stay side by side.
- **White space next to a pseudo-element.** The browser gives no place for a
  pseudo-element, so the room is not measured, and reads as none.
- **Where a box with text in it sits on the baseline.** Figma puts a frame's bottom on
  the baseline. A browser puts the baseline of the words inside an `inline-block` there.
  For an element with no padding under its words the two are the same line.
- **Ranges.** One text in Figma can carry styles on parts of its words. That is not
  built: replacing the words throws the styles away (tried on 2026-12-06), and a part
  that is a range has no layer for the plugin's mark.

## Changing it

A new numbered record in this folder.
