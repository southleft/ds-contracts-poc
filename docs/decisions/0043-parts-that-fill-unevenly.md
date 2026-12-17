# 0043. Parts that fill one box unevenly read can't compare

Date: 2026-12-06. A small piece on the owner's coordinator's word, as a pull request of
its own on top of [0042](0042-the-rest-of-a-new-components-look.md). The coordinator's
terms are marked. What is not marked is the agent's call, listed in `docs/design.md`
under "Calls the owner has not confirmed". The owner has not read this record.

## What was wrong

A part's size along its box reads `fill` where it grows (0008). Figma draws layers that
fill one frame evenly: two of them in a frame 400 wide came out 200 and 200, with a
short text in one and a long one in the other (seen on 2026-12-06, record 0041). Code
does not always:

- Two items with `flex-grow: 1` and no basis each keep the size of what is in them and
  share only the room left over. With a short text and a long one they come out uneven.
- Two items that grow by different shares (`flex: 2` beside `flex: 1`) are uneven by
  design.
- An item with more in it than its share is never made smaller than that by a browser.

In all three both items read `fill`, Figma draws them even, and the tool said the sides
match. That was a difference in the look with no name.

## Decision

**Where two or more parts of one flex box fill it along its direction and the browser
did not lay them out evenly, their size along it reads can't compare, with the
reason** (the coordinator's term: the reader renders, so it can see that they are not
even).

- **Which parts count:** the box's items in the flow that grow and state no size of
  their own along the direction. A part that grows alone fills what is left, in a
  browser and in Figma, and reads `fill` as before.
- **Even** means their laid-out sizes along the direction are within half a pixel of
  each other, in the combination and state at hand. So `flex: 1` on both reads `fill`
  where the browser made them even, and `flex-grow: 1` on both does too, where what is
  in them happens to be as large.
- **The reason:** `it fills its box unevenly with another part that fills it; in Figma
  such parts are even`.
- Where the browser gives no laid-out size, nothing changes: the part reads `fill`.
- Only the size along the box's direction changes. Across it, and everything else about
  the parts, reads as before.

## What follows

- **A contract that already has `fill` for such parts keeps it.** Code then reads can't
  compare, and status says so with the reason. Nothing is written for it.
- **A new contract made from such code** states no size along the direction for those
  parts, and the report names them under "Can't compare" with the reason.
- **A new component's stylesheet says `flex: 1`** (0041), which a browser lays out
  evenly unless one part has more in it than its share. There the render reads can't
  compare, the declaration is not kept, and the size is a line for a person.

## Outside the decision

- **A box whose direction is a column and whose height what is in it decides.** Its
  growing items have no room to share, so they are as high as what is in them, and
  uneven where that differs. They read can't compare by the same rule.
- **Items of a grid** are read from their tracks (0027) and do not change.

## Changing it

A new numbered record in this folder.
