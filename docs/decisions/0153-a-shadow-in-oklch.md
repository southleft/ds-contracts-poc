# 0153. A shadow whose color is written in `oklch`

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it.

**Status: decided. It adds no line of source, so it is built in `main`.** This
record was written before any code for it.

## What was seen

The sixteenth system (2026-12-13), daisyUI 5.8 on Tailwind 4, writes every
color as `oklch(…)`, also in a shadow, and a browser gives a shadow back with
its color as written:

    box-shadow of root (135 of 300 combinations) (code: its shadow is not one
    the tool reads (oklch(1 0 0 / 0.06) 0px 0.5px 0px 0.5px inset))

Every one of its five components had such lines. The tool reads `oklch` as a
color everywhere else since 2026-12-11. A shadow was looked for with a color
in `rgb`, `rgba`, `color(…)` or `oklab(…)`, and `oklch` was left out of that
one list.

## Decision

**A shadow whose color is `oklch(…)` is read as any other shadow,** through
the same reading of the color as a fill has.

## What it does to a contract that exists

A component with such a shadow read can't compare there, and the contract
took what Figma had after the draw: none. It now comes as a conflict ("have
not agreed on it before"), settled with `--prefer code`, which draws the
shadow. Status is run in every beta folder to see which have one.
