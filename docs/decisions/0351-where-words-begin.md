# 0351: Where words begin

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`moved words forgiven`. Where one side lacks a font, the picture check leaves out where words stand, as far as words in another font
may reach, from either end (0226). Ring UI's alert, drawn with its gap missing, had its words 12px sooner than the browser's, against
its icon: four variants passed as the same. Another font changes how far a run of words reaches; it does not move where a run that
starts a line begins.

## What was decided

For a run of words with nothing before it in its row, and not in the middle of the component, Figma's picture may not have ink in
three of the four columns just before where the browser's run begins (short of two columns) where the browser's has none there.
A first window of eight columns caught Gestalt's icon, drawn 4px further right, in one saved picture that is right: cut to four, it
changes no saved picture but Ring's four. A run in the middle of the component is held as before: in another font it begins sooner by half of what it is wider.

Held against every saved picture of the beta folders before it went in (`replay-all.sh`, the record of 0335).

## What it costs

A run of words that is right-aligned, in another font, may count as different where it is not. No such set was among the saved ones.
