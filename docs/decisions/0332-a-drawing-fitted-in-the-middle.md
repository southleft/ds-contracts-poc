# 0332: A drawing fitted in the middle

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

Base Web's check box draws its tick and its dash as SVG pictures in `background-image`, not repeated, in the middle,
`contain`. 0135 gives a picture shown once a box of its own (`::picture`), and a picture that is a drawing that box with
its markup, since Figma takes no SVG as a fill. It left out a picture fitted (`contain` or `cover`) in the middle: Figma
fills a frame that way by itself. For a drawing it cannot, so the tick was named under "Can't compare" and the set had
none. The picture check flagged three of eight variants; it passed the two disabled checked ones, whose light tick on a
light box is under its measure.

## The decision

A drawing fitted in the middle gets its `::picture` box as any drawing shown once does (one condition in `render.ts`,
beside 0135's). Any other picture fitted in the middle stays a fill.

## Costs

One condition in the page and a row of the case table.
