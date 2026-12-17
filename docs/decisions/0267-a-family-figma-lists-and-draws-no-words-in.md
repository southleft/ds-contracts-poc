# 0267. A family Figma lists and draws no words in is one it cannot use

Date: 2026-12-15. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-15 ("Yes, 16,500", for the faults that systems read
cold turn up). The owner has not read it. This record was written before any code for it.

## What was wrong

Blueprint's font token names "SF Pro" first. Figma lists SF Pro among the file's fonts,
with 45 styles, so the tool took it as a family Figma can use, and drew the Tag and the
Callout in it. Every text in SF Pro came out 0 wide: the sets had no words, with "0
differ". A probe of two components drawn through the plugin on 2026-12-15 held it: a text
in SF Pro that hugs, bound to nothing, is 0 wide and 15 high in the running Figma. The
dry run says a family the file cannot use before a set is drawn (0117), but it asks only
whether the family is listed.

## Decision

1. **The plugin tries each family it is asked about once while it runs.** It makes a
   text in the family's Regular style (else its first), gives it two letters, reads its
   width and removes it again. A family whose text is 0 wide, or that Figma refuses to
   load, is left out of the fonts it sends, as one the file does not have.
2. Everything that follows is 0117's: the dry run names the family and says to name the
   one Figma draws in its place (`figma.fonts`), and a write does not draw the family.
3. The text is made and removed within the read. Nothing is left in the file.

## What it costs

A few lines beside `fileInfo` in `packages/plugin/src/look.ts`, and a case in
`packages/plugin/test/look.test.ts`.

## What it does not do

A set drawn in such a family before is not changed by it, and a mapping in `figma.fonts`
added after a set was drawn is not applied to that set: Figma's family reads back as the
same as code's. That is a gap of its own.
