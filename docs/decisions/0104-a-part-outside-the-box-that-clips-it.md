# 0104: What lies wholly outside a box that clips it is not displayed

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), on the sixth system's Toggle. Not read by the owner yet.

## What was seen

The Toggle's track is a box that clips (`overflow: hidden`), with a colored fill
in it. While the Toggle is off the fill is moved 48px to the left by a
`transform`, out of the track: a browser paints nothing of it. The set drew the
fill over the whole track in every variant, so an off Toggle looked on.

## The decision

An element with a size, no part of which lies inside a box above it that clips
along that way (`overflow` of `hidden` or `clip`), is not displayed, as one
scaled to nothing is (0102). The reader's page says so, from where the browser
laid both out; nothing else knows it. In Figma the layer is hidden in those
variants (0047).

## What it does to a contract that exists

Such a part reads `display: none` where the contract has it shown: "changed in
code", and the next `dsc sync --apply` hides the layer there.

## What it does not do

- A box that scrolls (`overflow` of `auto` or `scroll`) hides nothing: what is
  outside it can be scrolled to.
- An element partly outside stays, with the place it has. Figma clips it as code
  does where the box's `overflow` is carried.
- What a stylesheet puts before or after an element's content is not asked: the
  page has no box to measure for it.
- An element moved out of the window with no box that clips it (a `left` of
  `-9999px`) stays, at that place.
- A new stylesheet says `display: none` for such a part, not the move.
