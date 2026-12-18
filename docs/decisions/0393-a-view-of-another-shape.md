# 0393: A view of another shape

**Status:** decided by the agent on 2026-12-18, under the owner's standing word to make the calls.

## What was wrong

`a dash drawn as a square`. Wix's indeterminate check box and its large switch draw a dash as an `svg` whose view is 8 by 2 in a box of 8 by
8. The browser keeps the view's shape and stands it in the box's middle; Figma stretches a drawing to its frame, and drew a square.

## The decision

Where a drawing's view has another shape than its box, and its `preserveAspectRatio` is the default, the markup says a view of the box's
shape around the old one, centered and as large as fits (`svgOf` in `render.ts`, after 0327). Another `preserveAspectRatio` is left as it is.
