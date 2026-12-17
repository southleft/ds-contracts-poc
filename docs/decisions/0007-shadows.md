# 0007. Shadows

Date: 2026-12-06. Decided by the agent. The owner was shown the choice with a
recommendation and answered, the same day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

[0001](0001-vocabulary-v1.md) lists a drop shadow. The recommendation shown to the owner
was one drop shadow as a plain value. With looks as the aim, this record takes every
shadow a box has, outer and inner.

## Decision

A box carries `box-shadow`.

- **Written as** `none`, or its shadows in order, joined by a comma and a space. Each is
  `x y blur spread color`, with `inset` and a space in front for an inner shadow:
  `0px 4px 12px 0px #0f172a/16%`, or
  `inset 0px 1px 2px 0px #000000/20%, 0px 4px 12px 0px #0f172a/16%`. The lengths are
  pixels and the color is written as every color is.
- **In code** it is the computed `box-shadow`, in its order.
- **In Figma** it is the layer's visible drop shadows and inner shadows, in turned order:
  CSS draws the first shadow on top and Figma the last, so the first one written is the
  last one in Figma. This was seen by eye on 2026-12-06, with a red ring over a blue one,
  and added to this record then.
  The tool writes all of a layer's shadows at once and leaves its other effects alone. A
  drop shadow is written so that it does not show through the layer, as in CSS.
- **No token.** The field is always plain values. A shadow in a custom property
  (`--shadow-raised`) is not a color, a length, a number or a font family, so the reader
  does not name it; and a Figma variable cannot hold a whole shadow. An effect style
  could, but the tool makes variables only, and the look does not need the style.

## Outside the decision

- A layer in Figma with a visible effect that is not a plain shadow (a blur, a shadow
  with a blend mode) reads `can't compare`.
- A shadow whose color the browser does not print as `rgb()` reads `can't compare`.
- A token inside a shadow (`0 4px 12px var(--color-shadow)`) is carried as its value.
- A shadow on a text (`text-shadow`) is named `not carried`.

## Changing it

A new numbered record in this folder.
