# 0228. A component that covers the page

- **Date:** 2026-12-14
- **Decided by:** the agent, on the owner's word that coverage is to be total
- **Status:** decided

## What is wrong

`covers-the-page`. A loading overlay (`position: fixed`, every side at 0) is as large as the
browser's window. Its set has no window to cover, and is as large as what is in it. The facts
agree: it fills. The pictures held 88 pixels against a whole page and said every variant looks
different.

Beside it: a circle drawn in part whose middle is a percent (`cx="50%"`) was drawn around the
corner in the combinations where the component is not displayed, because a browser does not know
the size of a drawing it does not show.

## What was decided

1. While the pictures are taken, a component placed against the window is given its set's size,
   as one that fills its width is given the set's width (0162).
2. A combination in which the component shows nothing is not held as a picture. Figma cannot hide
   a variant, which the report says (0070).
3. A percent on a circle is of the drawing's own view (its `viewBox`), where it has one.
