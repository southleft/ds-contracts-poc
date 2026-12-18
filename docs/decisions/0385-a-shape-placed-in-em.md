# 0385: A shape placed in em

**Status:** decided by the agent on 2026-12-18, under the owner's standing word to make the calls.

## What was wrong

`a track that was not drawn`. BigDesign's spinner is an `svg` whose gray track is `<circle cx="0.5em" cy="0.5em" r="0.4375em">`. The markup
went into the contract as it was, and Figma's import of an SVG knows no `em`: the set's loading buttons had the blue arc and no track. The
pictures said so (40 of 80 variants); the facts compare the markup, and agreed.

## The decision

A place or a size of a shape that its markup gives in a unit of type or of the screen (`em`, `rem`, `ex`, `ch`, `vw` and the like, and the
absolute units) is written in the drawing's own units, as the browser resolves it, as 0290 does for one its styles give: `svgOf` in the page
of `render.ts`. A contract made before keeps its markup until code is read again for it (`--prefer code`).
