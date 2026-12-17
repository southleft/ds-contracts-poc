# 0294. A box held by its sides

Date: 2026-12-16. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-16 ("Keep this going throughout the night"). The owner has
not read it. This record was written before any code for it.

## What was wrong

Elastic's EUI Switch is a 44px button with a track out of the layout over all of it (`inset: 0`).
In the track, its two icons stand in a row twice as wide, at `left: -75%`, and its knob is held to
the sides (`inset: 0 24px 0 0`) with `aspect-ratio: 1 / 1`. The reader read neither: the percent was
of a box whose size is set by its sides, not stated, so 0107 left it can't compare; and the knob's
width "follows its height, which is not in pixels". The set had no knob, its icons cut at the left
edge, in all eight variants. The report named both, and the picture check said all eight differ.

## Decision

**A box out of the layout whose size is not stated, held to both sides along it in pixels, in a box
whose size is set in pixels, has its size set in pixels too, for 0107** (`set` in `read` in
`render.ts`): its percent sides and sizes are the pixels the browser gave. A percent under zero
(`-75%`) is one too: 0107's pattern had no minus sign.

**A part out of the layout that is held to both sides along a size fills there, whatever its
`aspect-ratio`** (`sizedBy` in `code-look.ts`): a box held so is stretched to its sides, and the ratio
gives only a size that is left open.

**A size left open that follows another of `100%` by the part's `aspect-ratio` is the size laid out**,
where the browser laid the part out as the ratio says (`sizedBy`): EUI's knob is `width: fit-content;
height: 100%; aspect-ratio: 1` and states no `right`, so it reads 20px wide and filling its height.

## What it costs

A few lines and two rows of the case table.
