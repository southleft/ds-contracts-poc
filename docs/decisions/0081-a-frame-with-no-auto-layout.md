# 0081: A frame with no auto layout has a size, and what is in it has a place

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"). Not read by the owner yet.

## What was seen

A kit's progress bar was made into a React component that is a thin line: the
bar has no height and its filled part no width. Its report said "0 differ", and
under "Can't compare": `2,268 values of the look (Figma: it has no auto layout)`
and `432 values of the look (Figma: its frame has no auto layout)`.

The designer drew the bar as a plain frame, with the filled part held to its
left side at a width. Until now a frame with no auto layout had no word for its
size, and a layer in one had no word for its place or its size. The same two
reasons stood on five of the ten sets tried: a focus ring, a checkbox's box, a
switch's track.

Both are known. A frame with no auto layout is as large as it was made. A layer
in it stands where its constraints hold it, which is what a layer taken out of
an auto layout does, and what `position: absolute` is in code.

## Decision

1. **A frame with no auto layout reads its size in pixels**, along both sides.
2. **A layer in a frame with no auto layout is read as one out of the layout**
   (as since 0070 for a layer taken out of an auto layout): its distance to each
   side its constraints hold it to, "fill" along a pair it is held to on both
   sides, pixels along the others. Held to the middle and not standing there, or
   scaling with its frame, it still has no word, with the reason it has today.
3. A contract made from such a set says so, and the component written from it
   places the part with `position: absolute`, as it does for any part out of
   the layout.
4. What only an auto layout has (direction, gap, padding, how items are
   placed) stays `it has no auto layout` for such a frame: can't compare.
5. **Read only.** The plugin still moves a layer only inside an auto layout. A
   place or a "hug" the contract gets later for such a layer is not written to
   Figma; the variant then stays in the count of those not drawn as the
   contract says.

## Why not the others

- **Leave it can't compare.** Then a set drawn without auto layout becomes a
  component with no sizes, and its report says "0 differ".
- **Give the frame auto layout.** That edits a designer's set in a run that was
  asked to read it.
- **Write places in such frames too.** After a write the plugin puts every
  layer that is out of a layout back where it stood. Doing that in frames a
  designer laid out by hand risks moving what the write did not name, and the
  first need is reading.

## What it changes for a set the tool drew

Where a designer takes the auto layout off a frame of such a set, its sizes and
the places of what is in it were "can't compare". They are now a change made in
Figma, as they are: sync takes them into the contract, and code gets them as
lines by hand.
