# 0402: One stand-in for several families

**Status:** decided by the agent on 2026-12-18, under the owner's standing word to make the calls.

## What was wrong

`a family with no styles in Figma`. Visa's Nova names a family for each weight (`visa-font-regular`, `visa-font-medium`,
`visa-font-semi-bold`, `visa-font-light`), and a beta user had Figma draw all four as Open Sans in `figma.fonts`. What comes back from
Figma is read in code's words through the table turned round, and turned round it keeps one family for Open Sans, the last. So three of
the four had no styles in the file: their texts were never written ("is not a font this Figma file can use"), and a variable worth Open
Sans read as `visa-font-semi-bold` whatever its token was.

## The decision

1. Every family the setup has Figma draw as another has that one's styles (`asCode` in `sync.ts`).
2. A token whose variable reads as a family that the setup has Figma draw as the same family as code's value is at code's value
   (`shared` beside `stale` in `holdTokens`).

## What it does not do

A family written on a layer as a plain value, not through a token, still reads back as the last family mapped to its stand-in. Named in
`docs/design.md` under the known limits.
