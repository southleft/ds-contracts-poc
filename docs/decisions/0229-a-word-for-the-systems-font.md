# 0229. A word for the system's font

- **Date:** 2026-12-14
- **Decided by:** the agent, on the owner's word that coverage is to be total
- **Status:** decided

## What is wrong

`apple-system-is-lacking`. A great many stylesheets begin their font list with `-apple-system` or
`ui-sans-serif`. These are words for the system's own font in one browser. Chrome, which the tool
reads with, does not know them and takes the next name in the list, as it does for every person
who looks at the page in it. The report began with `This machine does not have the font
-apple-system`, on a Mac, and numbers that were measured right read can't compare.

## What was decided

1. A first family that begins with `-` or `ui-` is never called lacking. What the browser showed
   in its place is what is seen, and what was measured there counts.
2. The contract still names the family code names first, and Figma still needs a family for it
   under `figma.fonts`.
