# 0095: Items that overlap evenly

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), on the sixth real system read from a clean start. Not read by the
owner yet.

## What was seen

A box whose items had a margin under zero between them read `gap: can't compare
(its items overlap)`, and nothing was written for it: Figma drew the items with no
space between them.

The sixth system trims every text to the height of its capitals with two such
margins, one over the words and one under them (0094 has the shape). Every
Badge and Button drawn from it was 9 to 12 pixels higher than in the browser,
with "0 differ".

Figma has a word for it: an auto layout's space between items can be under zero,
and the items then overlap by that much.

## What Figma was seen to do (the same day, after the first build)

A probe was drawn through the plugin: a column of three boxes with a space of
-5px between them. With boxes 20px deep the set is 50px deep, as in a browser.
With the first and the last 0px deep, as the trims of a text are, Figma kept the
set at 20px: **an overlap is drawn only as deep as the thinner of the two
items.** The first sets drawn with a gap under zero were as high as before, and
their reports said "0 differ".

## Decision

**A gap under zero is a gap.** Where the space between every two items of a box
is the same and under zero, code reads it as that length (`-4.5px`), and it is
compared, written to Figma and read from Figma as any other gap.

- In a plain block, margins that meet collapse as a browser collapses them: the
  largest one over zero plus the one furthest under zero.
- Where the space is not the same between every two, it stays can't compare
  (`its items are not spaced evenly`), as before.
- Where one of two items is not as deep as the overlap between them, the gap is
  can't compare, with the reason: `its items overlap by 4.5px, more than one of
  them is deep, and Figma draws no such overlap`. The margins are then listed as
  not carried, as before.
- The margins that make a gap that is read are no longer listed as not carried.

## What it does not do

- A text trimmed to the height of its capitals by two empty elements with a
  margin under zero is still drawn at the height of its line: the sixth
  system's Badge and Button are 12px higher in Figma than in a browser. Figma
  has a trim of its own for a text (to the height of the capitals). Reading
  one for the other is the next gap, and has no code yet.

- A new stylesheet (0040) gets no `gap` under zero: CSS has none. The proof of the
  stylesheet drops the declaration, and the look is left by hand there.
