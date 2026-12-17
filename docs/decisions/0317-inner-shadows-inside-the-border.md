# 0317: Inner shadows inside the border

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

rsuite's focus ring is an `::after` over the button with a black 2px border and a white 2px inset shadow. The frame has no
fill, so its inner shadow goes on the rectangle the plugin draws shadows on (0149). That rectangle was the frame's size,
and its spread was the shadow's and the border's together (0165), since a frame's own inner shadow starts at its outer
edge. But the rectangle is a layer in the frame, and the frame's border is painted under its layers: the shadow covered
the border, and the ring was white where the browser's is black. The picture check said so (24 of 120 variants looked
different) with every fact in agreement.

## The decision

A rectangle that holds only inner shadows stands inside the frame's border, its corners that much smaller, where CSS
starts the shadows. Their spread there is the one CSS gives, with nothing added for the border. Where it is read, and
where a write makes the border wider, the border is added back first, so every other place sees the shadows as on the
frame (`sunk` in the plugin's `look.ts`). A rectangle that also holds a drop shadow stays the frame's size.

## Costs

A few lines in the plugin, and a test there.
