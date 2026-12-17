# 0179. The picture check sees a thin thing that is somewhere else

- **Date:** 2026-12-13
- **Decided by:** the agent, on the owner's word of 2026-12-13 (the picture check, 0162)
- **Status:** decided

## What is wrong

`faint`. The check of [0162](0162-pictures-beside-the-facts.md) blurs both pictures before it holds
them, so that letters drawn a little otherwise do not count. Blurred, a line one pixel wide is
hardly there. The first system's RadioButton had its circle at the end of the row where the
browser has it in the middle, and 10 of 12 variants were said to look the same. Its text area was
60px too low in all 48 variants, and 8 of them were said to look the same.

## What was decided

A third way of holding, with no blur: a pixel beside which something stands out (by more than 24 of
255) counts where the other picture has nothing that stands out (6 of 255) within 8 pixels of it.
Asked both ways, and the largest of the three counts stands against the same limit of 20 pixels.

The numbers were held against the saved pictures of 22 sets, up to 24 variants of each that
passed before. On 19 of them it counts at most 9 pixels. On three it counts 150 and more, and each of those is wrong to
look at: the text area, the circle, and a progress bar whose done mark is missing. A reach of 6
pixels was tried first and counted the last letter of a word that is drawn a little wider.

Counts made before this are too high by the sets it finds, and are made again.
