# 0013. Pseudo-elements

Date: 2026-12-06. Decided by the agent, under the owner's word of that day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

This is the fourth piece of what still made a drawn set look different from code. A
stylesheet can add something before or after an element's content (`::before`,
`::after`): a dot in a badge, an arrow after a link, a star after a label. The reader saw
elements only, so these were not read, not drawn and not named.

## Decision

**A `::before` or `::after` that has content is read as a child of its element**: the
first child or the last one. It is a part like any other, with `::before` or `::after` as
its selector.

```json
"before": { "bindings": { "code": { "selector": "::before" } }, "styles": { "width": "6px", "height": "6px" } },
"after": { "text": " →", "bindings": { "code": { "selector": "::after" } } }
```

- **What it is.** Content that is one piece of words is a text, with the words as they
  are written, spaces at the ends too. Empty content is a box. Words that come from an
  attribute the component fills with a text prop show that prop.
- **Its place.** In an element that has words of its own, the order is: before, the
  words, after. A proposed anatomy has its parts in that order, and so has Figma.
- **Layout.** In a flex box a pseudo-element is an item like any other. The room between
  it and the box's own words is the box's gap plus the pseudo-element's margin on that
  side. In a box that is not a flex box:
  - pseudo-elements that are blocks stand in a column with the words, as plain blocks do
    ([0009](0009-block-layout-and-margins.md));
  - pseudo-elements that sit in the line (`inline`, `inline-block`, `inline-flex`) on the
    baseline stand in a row with the words, on the baseline. Record 0009 left inline
    items out because the room between them comes from spaces in the markup. Between a
    pseudo-element and the words there is no markup.
- **Sizes and margins as stated.** The browser gives no typed map for a pseudo-element.
  The reader asks for its sizes and margins while its element is not drawn, which gives
  them as the styles state them (`auto`, `6px`), and draws the element again.
- **In Figma** nothing is new: a frame or a text layer, in its place.

## Outside the decision

- **Content that is not words** (an image, a counter, quotation marks, several pieces) is
  `not carried`, by part.
- **A pseudo-element placed out of the flow** (`position: absolute` or `fixed`) is not
  proposed as a part, so it is named as an element with no part. Drawn in the flow it
  would push the rest aside, which looks worse than leaving it out. The piece on
  out-of-flow placement takes it up.
- **A pseudo-element in the line that is not on the baseline** (`vertical-align: middle`)
  reads `can't compare` for the direction, as inline items did before.
- **A contract that already has its parts** is not given new ones: a pseudo-element it
  does not know is named as an element with no part, and a person adds the part.
- **Other pseudo-elements** (`::marker`, `::placeholder`, `::first-letter`,
  `::selection`) are not read.

## Changing it

A new numbered record in this folder.
