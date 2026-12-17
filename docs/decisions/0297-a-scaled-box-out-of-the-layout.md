# 0297. A scaled box out of the layout

Date: 2026-12-16. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-16 ("Keep this going throughout the night"). The owner has
not read it. This record was written before any code for it.

## What was wrong

The knob of Elastic's EUI Switch is out of the layout and held to its track's sides, and its compressed
size scales it to 0.9 (`transform: scale(0.9)`). Figma has no scale on a layer, so the reader named the
transform under "Not carried", and the set drew the knob at its full size, touching the track's edge,
where the browser shows a gap around it. 0138 says an element moved or scaled from its place in the
flow as the browser shows it; one already out of the layout was left out.

## Decision

**An empty element out of the layout whose box is the one it is in, scaled with no turn, is
said as the browser shows it: at the place and the size it is seen at, with no transform**
(`scaled` beside `moved` in `read` in `render.ts`). Only an element with nothing in it: words or other
elements scaled would read at another size than they are drawn. A shift alone is told with the sides,
as before (0100). The fixtures' table had a row for a scaled box out of the layout that said the scale
is not carried (M117): it now reads the size and place seen.

## What it costs

A few lines and a row of the case table.
