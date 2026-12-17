# 0226. What wider words push along

- **Date:** 2026-12-14
- **Decided by:** the agent, on the owner's word that coverage is to be total
- **Status:** decided

## What is wrong

`pushed-along`. Where one side does not have a font (a system that asks for the machine's own,
`-apple-system`, has Inter in Figma by `figma.fonts`), the pictures leave the words out, and let
the whole component be a share wider. But what stands after the words in a row stands further
along by as much as the words are wider: a check box after its label by four pixels, the line
between a label and its field by three. Three right sets out of 105 were said to look different
in up to a fifth of their variants.

## What was decided

Where words are left out, and only there, a piece of the picture may stand further along the
row, either way, by up to the share a word may be wider (15 of 100 of the widest, 12 pixels at most). It is held
in strips 17 pixels wide: all of a strip has to fit at one such step. A thing that is missing,
has another color or stands higher still counts.

The first and the last 8 pixels of the component, and what is outside it, never move that way:
its own edges are where they are. (Added the same morning. Without it a button that shrinks when
pressed, Braid's, counted as the same: its two ends were each let to move inward.)

What it gives up: in such a set, a gap that is wrong by a few pixels is not seen in the
pictures. The facts hold it, as they hold every gap.
