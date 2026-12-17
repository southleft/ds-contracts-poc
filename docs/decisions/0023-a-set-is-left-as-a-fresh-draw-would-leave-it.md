# 0023. A set is left as a fresh draw would leave it

Date: 2026-12-06. Decided by the agent, under the owner's word of that day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

The owner's coordinator asked for this on that day: "it breaks 'same input, same output'
for what gets drawn. The same contract gives two drawings depending on history. See
whether the plugin can settle such a frame as a fresh draw would, whenever it writes
words or sizes into a frame that hugs."

In Figma a layer that fills a frame that hugs keeps the size it had. The tool makes such
layers: a variant's own frame hugs ([0008](0008-size.md)), and what is in it may fill. So
a variant was as wide as the words its texts held when it was first drawn. Given longer
words later, it stayed as wide, and cut them off or wrapped them. Drawn with those words
from the start, it was as wide as they are. One contract, two drawings.

## Decision

**After anything is written to a set, the plugin leaves every variant as a fresh draw
would.** Every layer that fills is let hug for a moment, so that each frame takes the
size of what is in it now, and is then set to fill again, a frame before what is in it.
That is the order a fresh draw goes in: everything hugs first, then what fills is told
to.

- It is done once, at the end of everything that is written to a set in one go: its
  properties, its words, its look. Words can change without the look being written,
  through a text property's default.
- Nothing reads differently afterwards. A layer that filled still fills, and a frame
  that hugged still hugs.
- A set the tool made is fitted to its variants after that, as before.

Tried against Figma on 2026-12-06, before this record, on the fixture's Toast: drawn with
short words and then given long ones, a variant went from 259 to 514 wide; drawn with
the long words from the start, it was 514 wide.

## What follows from it

- **A text that is cut off is not cut off in the drawn variant**, where the variant's
  own frame hugs: the frame is as wide as the words. It is cut off in an instance that is
  made narrower. In code the same component is as wide as the place it is put in. This is
  [0008](0008-size.md), not new.
- **A layer a designer set to fill a frame that hugs** is settled too, in every set the
  tool writes to, also one a person made.

## Changing it

A new numbered record in this folder.
