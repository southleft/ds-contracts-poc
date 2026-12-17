# 0240. A tag as high as its letters

- **Date:** 2026-12-14
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`painted-in-the-line`. A `<span>` with a background and a padding is the plainest way to write a tag. Its
styles do not say `display`, so it is in the line, and a browser paints such a box as high as the font's
letters, whatever its line height: 14px Inter with 2px of padding is 21px high at any line height. Figma has
no such box: a frame that hugs its text is as high as the line, so at a line height of 24px the set
was 28px high, a third more than the component, with "0 differ".

Found by asking what a smaller fault meant: Radix's Link draws its focus ring around the letters, and the
set around the line.

## What was decided

1. **A component whose own element is in the line, holds nothing but words, and shows a background, a border or
   a shadow in some mount** is said by the reader's page as a box whose words have the line height `normal`. That is what
   a browser paints: the font's own line, whatever line height the styles tell. Figma has the same
   under the name Auto, so the frame hugs its words, and a padding or a letter size a designer changes is seen
   there and is written to the stylesheet. The line height the styles tell is not in the contract: it moves the lines around
   the tag and nothing of the tag.
2. Where no mount paints more or less than the line (the line height is the letters' own), nothing changes.
3. It is the same in every combination of the component: one that is bare at rest and has its background on hover is
   as high in both.
4. **A link with nothing but a focus ring keeps its line.** Its place among other words matters more than 2.5px of a
   ring. It is in the limits of `docs/design.md`.
5. A tag with an icon in it, or one inside another component, is read as before. A tag whose words break over several lines
   keeps its line under "Not carried".

A contract that exists reads the line height as a change in code, and sync draws it.

## What was tried first

The frame had the painted height in pixels, with the words keeping their line height in its middle. It looked right in
all 27 variants of a trial set, and one walk from an empty project showed what was wrong with it: a designer's padding
changed nothing to see in Figma, since the frame was as high as before, and it could not be written to code, since the
tag there became higher than the contract said.
