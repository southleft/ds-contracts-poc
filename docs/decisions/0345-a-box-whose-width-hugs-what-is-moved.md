# 0345: A box whose width hugs what 0138 would move out of it

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`hug lost to a shift`. 0138 says an element alone in its box and moved from its place (a side on `position: relative`, a translate)
as the browser shows it: out of the layout, in a box that holds it. It asked for a box with a height of its own, since a box that hugs
the element would stop hugging it. It did not ask the same of the width. Geist UI's button is `inline-block` with a height of its own
and `width: auto`, and its words stand in a `div` moved up by `top: -1px`. Taken out of the layout, the words left the button with
nothing to hug, and it read the width it was laid out at, which the reader measures with its own sample words: 91px for a button
the browser shows 66px wide with "Label". 120 of 120 variants were too wide. The pictures said so.

## What was decided

0138 moves an element out of its box only where the box holds it along both sizes: a height of its own, as before, and a width of its
own or one its layout gives it whatever is in it (a block in a block, which fills). A box that hugs it across keeps it in the layout,
and the shift is named under "Not carried" as any other side on `position: relative`.

## What it costs

A shift of an element alone in a box that hugs it is not carried: Geist's words stand 1px lower in Figma.
