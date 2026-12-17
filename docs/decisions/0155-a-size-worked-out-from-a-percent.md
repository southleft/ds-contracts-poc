# 0155. A size worked out from a percent

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it.

**Status: decided. It adds no line of source, so it is built in `main`.** This
record was written before any code for it.

## What was seen

The sixteenth system (2026-12-13), daisyUI 5.8 on Tailwind 4, gives its text
field a width between two limits, and the label in it a height a little under
the field's:

    width of root (code: its width is clamp(48px, 320px, 100%))
    height of label (code: its height is calc(100% - 8px))

Both read can't compare, so the set's field hugged its label and stood 107
wide where the browser's is 320, with "0 differ". Nothing in the report's
first lines said so.

A size in percent of a box whose size is known in pixels is the pixels the
browser gave since 0107, and since 0125 also in a box that fills up to a
declared width. A size worked out from a percent (`calc`, `clamp`, `min`,
`max`) is the same case with one more step, and was left out.

## Decision

**A width, a height or a side stated as `calc(…)`, `clamp(…)`, `min(…)` or
`max(…)` with a percent in it is the pixels the browser gave, wherever a plain
percent there would be** (0107, 0125): in a box whose size is set in pixels,
or one that fills up to a width the mount is shown at. It is said by the
reader's page, in the one test that asks whether a stated value is a percent.

**A `clamp(…)` whose middle value is in pixels, laid out at that value, is
that value, wherever it stands.** The middle value is the size the component
asks for, and the two others are limits it did not meet. This is the field's
own width: a component's own element stands in the reader's page, at no
declared width unless it fills (0050), so the first rule does not reach it.

Elsewhere such a size stays can't compare, as a percent does: the browser's
pixels would then be those of the reader's own page.

## What it does not do

- The limits are not kept. A field read at 320px is 320px in Figma also in a
  frame narrower than that, where the browser's would shrink to its box.
- A size worked out from pixels alone (`calc(1rem + 4px)`) was never a
  problem: the browser gives it back as pixels.

## What it does to a contract that exists

Where such a size read can't compare, the contract took what Figma had after
the draw. It now comes as a conflict ("have not agreed on it before"),
settled with `--prefer code`. Status is run in every beta folder to see which
have one.
