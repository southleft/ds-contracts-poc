# 0302. A transform that moves nothing

Date: 2026-12-16. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-16 ("Keep this going throughout the night"). The owner has
not read it. This record was written before any code for it.

## What was wrong

A drawing whose styles change a shape beyond its paint (a turn, a scale, a place) is not carried: its
markup does not have it, and every value of the drawing reads can't compare. The reader tells it by holding
each shape's styles against a copy of the shape with no class and no style. Twilio Paste's spinner turns
one circle by an animation that is read where it ends (0264): there the circle's `transform` is
`matrix(1, 0, 0, 1, 0, 0)`, which moves nothing, and the copy's is `none`. The two words differ, so the
loading Button's spinner read 440 values that can't compare, and its color was left to what the plugin
drew (0303).

## Decision

**A transform that is the identity matrix is `none`** where the reader holds a shape against its copy.
Any other matrix still changes the shape.

## What it costs

One word in `changed` in the page of `render.ts`, and a test of the drawing's markup.
