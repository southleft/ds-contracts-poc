# 0371: A drawing on a ground

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`the paint of a drawing's own box`. Grafana's switch has its knob as the `svg` of its tick icon: the svg element's box has a background
color and a radius that makes it a circle, and the tick in it is `transparent` until the switch is on. A drawing's markup is its shapes
only, and the plugin writes nothing to a drawing's layer, so the set had no knob in any variant, and no line said why (only the box's
shadow was named).

## The decision

Where an `svg` element's own box has a background of one color, no padding and no border, every corner rounded alike, and a view of the
box's shape, its markup begins with that ground: a rectangle over the whole view, with the radius in the view's units and the color as
the browser computes it. The browser draws the same. Where any of that does not hold, the drawing reads can't compare with the reason
(`altered`). Said in `svgOf` in `render.ts`.
