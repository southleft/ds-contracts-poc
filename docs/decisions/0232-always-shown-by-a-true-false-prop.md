# 0232. Always shown where a true/false prop is on, and a slot that is

- **Date:** 2026-12-14
- **Decided by:** the agent
- **Status:** decided

## What is wrong

A kit's Alert Dialog has a place for content that a property shows. In its variants with `Inset content` on,
no property is on that layer: the content is always there. 0216 carries this for an option prop and for
a layer that is no slot. Here the variants are those of a true/false property, and the layer is a slot and
the box around it, so the written component showed no content there until it was given some. The facts said
`0 differ`; half of the set's pictures were another height.

## What was decided

- `visible.always` can name a true/false prop too, where the set has a variant for each of its two
  values: `"always": { "insetContent": ["true"] }`. A new component asks `content || insetContent`.
- A contract made from Figma says it for a slot, and for the box around one, as for any other layer.
- A slot that is always shown in a combination is given its stand-in in the picture of that
  combination. The set shows something there, and a component that was given nothing shows nothing: that
  is no difference in how the two look. The box around it is there in code either way.

## What it does not do

A component is not made to ask for the slot in those combinations. TypeScript would need a props type of
two shapes for it, and the template writes one.
