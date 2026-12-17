# 0266. Words that are missing are missing, in any font

Date: 2026-12-15. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-15 ("Yes, 16,500", for the faults that systems read
cold turn up). The owner has not read it. This record was written before any code for it.

## What was wrong

Blueprint (CF-b, 2026-12-15) names the system's font first, and its setup has Figma draw
another family (`figma.fonts`). Where one side draws words in another font, the picture
check leaves out the pixels where the words stand (0226): letters of two fonts never lie
on one another. So a set whose texts were 0 wide in Figma, and showed no words at all,
read "60 of 80 look the same as the component (but for its words, which are in another
font)". Twenty variants that are only a word read the same with nothing in them. The
check said a wrong set was right, which is the worst thing it can do.

## Decision

1. **Where words are left out, each run of words is still asked whether it is there.** The
   check counts the columns where the browser's picture has ink over the words, and the
   columns where Figma's has ink over the same place made wider by as much as words in
   another font may be (`WORDS`, from either end, and 3 pixels up and down).
2. **Fewer than half as many columns in Figma is words that are missing**, and each pixel
   of them counts as far apart. That holds for no words, and for an ellipsis where the
   words were: a text that filled a row while it was 0 wide kept "…" once its font was put
   right (seen on Blueprint's Tag on 2026-12-15). Figma's ink counts at half of what
   stands out in the browser's picture, since light letters on dark are thinner in Figma.
   Words the browser draws in the color of what is behind them have no ink and are not
   asked.
3. Nothing changes where neither side lacks the font: there words are held pixel by pixel
   as before.

## What it costs

A few lines in `HOLD` in `packages/cli/src/react/pictures.ts`, and a case in
`packages/cli/test/pictures.test.ts`.

## What it does not do

It does not say whether the words are the right words, or in the right place within the
wider room: a set with words in another place along its row, in another font, still
looks the same. That was so before.
