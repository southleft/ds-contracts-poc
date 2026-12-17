# 0032. Two items pushed apart

Date: 2026-12-06. Decided by the owner's coordinator, on the worker's design of that day
(`internal/designs-text-with-elements-and-uneven-spacing.md` in the Project's store).
Built by the agent.

Where an item of a flex box is pushed away with an `auto` margin, the gap read `can't
compare` ("an item is pushed away by an auto margin") and Figma packed the items
together. The whole answer to spacing that is not one gap waits on the owner's
coordinator. This is its first step, the part the look already has a word for.

## Decision

**A flex box with two items, an `auto` margin between them and no other room between
them, reads `justify-content: space-between` and a `gap` of `0px`.**

- Two items: two elements in the flow, or the box's own words and one element.
- The `auto` margin is on the side one item turns to the other. An `auto` margin on an
  outer side is another thing (it centers, or pushes both), and is not this.
- No other room between them: no gap on the box, and no other margin on those sides.
- An `auto` margin takes the room that is left before `justify-content` does, so
  whatever the box says there does not count.

**Why "no other room".** Tried against Figma on 2026-12-06: a frame that hugs, with two
items and `space-between`, puts them side by side with nothing between them. Its gap is
not used: with a gap of 8 the frame was 60 wide for two items of 30, and 68 when packed.
At 200 wide the items stood at the two ends. In a browser a gap or a margin beside the
`auto` margin is room the items always keep. So with other room the two would differ
whenever the box is as narrow as what is in it, which a variant's own frame always is.

## Outside the decision

Reads `can't compare` for the gap, as before:

- **Two items pushed apart with other room between them** (a gap, a margin). Figma has
  no word for "at least this far apart".
- **Three or more items, one of them pushed away.** `space-between` would put the same
  room between every two.

Both wait on the design for spacing that is not one gap. Tried for it on 2026-12-06,
with no code: one space cannot be an empty frame that takes its width from two paddings
(it stayed 100 by 100, also when told to hug inside a row). Two empty frames side by
side, each as wide as its variable, worked: 8 and 4 from their variables, in a row that
hugged at 72.

## Changing it

A new numbered record in this folder.
