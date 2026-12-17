# 0021. Text that is cut off

Date: 2026-12-06. Decided by the agent, under the owner's word of that day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

This is the next piece of what still made a drawn set look different from code. A text
that is too long for its place is often cut off with an ellipsis: a title on one line, a
description after two or three. That was not read, so in Figma the same text ran on over
as many lines as it needed.

Where a text wraps needed nothing new. A text whose width is `fill` or pixels wraps, in
code and in Figma; one whose width is `hug` is one line in Figma
([0008](0008-size.md)). What was missing is where it stops.

## Decision

**A text carries one more field, `line-clamp`: `none`, or the number of lines after which
it is cut off with an ellipsis.**

| In code | Reads as |
|---|---|
| `-webkit-line-clamp: 2` on an element that does not show what is over (`overflow` is not `visible`) | `2` |
| one line that ends in an ellipsis: `white-space: nowrap`, `text-overflow: ellipsis`, and `overflow` not `visible` | `1` |
| anything else | `none` |

The styles are those of the element that holds the text: the part's own element, or for
a text with none, the element of the box it is in.

**In Figma** it is the text layer's truncation: "ending" with a largest number of lines,
or off. Tried against Figma on 2026-12-06, before this record: a title set to one line
ends in an ellipsis, and a description set to two lines stops after the second with one.

- The number is never a token.
- At rest it is `none`, which a contract leaves unsaid
  ([0019](0019-shorter-contracts.md)).

## Outside the decision

Reads `can't compare`, with the reason:

- **Lines that are limited while what is over them still shows** (`-webkit-line-clamp`
  with `overflow: visible`).
- **In Figma, a text that is cut off at its height**, with no number of lines.

Not read, and listed under "Known limits":

- **`white-space: nowrap` with no ellipsis.** In code a text that is too long then stays
  on one line and runs out of its box, or is cut off without an ellipsis. In Figma a text
  whose width is `fill` or pixels wraps. They look the same until the text is too long.
- **A text that hugs and runs out of room.** In code it wraps, or shrinks and is cut off;
  in Figma a text that hugs is one line and its frame grows.
- **How wide a hugging frame is drawn when a text in it is cut off.** A text that fills a
  frame that hugs keeps the width it had. So what is cut off in the drawn variant
  depends on the words the layer had before.
- **Line breaks in the words, `pre-wrap`, how words break (`word-break`, `hyphens`),
  `text-wrap`.**
- **Other ways to end a text**: `text-overflow` with other words than an ellipsis, a
  fade.

## Changing it

A new numbered record in this folder.
