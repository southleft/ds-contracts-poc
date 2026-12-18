# 0382: A layer over the shadow

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`a shadow drawn and not seen`. NHS.UK's button has `box-shadow: 0 4px 0` and a `::before` out of the layout that reaches 4px below it
with a clear border. The plugin put the shadow on the button's frame, as Figma's own drop shadow with `showShadowBehindNode` off, as CSS
draws it. Figma then leaves the shadow out under everything the frame holds, the `::before`'s layer too, clear or not: the set had every
button without its shadow, read back as there.

## The decision

A frame that does not clip and holds a layer out of the layout that stands outside its box has its drop shadows on the rectangle of 0132,
under everything in it, as one with no fill has: Figma leaves that rectangle's shadow out only under the rectangle. Whether a layer stands
out is known once every layer is drawn, so `settle` asks again for each frame a write gave shadows (`casted` and `outward` in the plugin's
`look.ts`). A set drawn before keeps the shadow on its frame until its shadows are written again.
