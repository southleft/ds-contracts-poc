# 0398: Words at size zero

**Status:** decided by the agent on 2026-12-18, under the owner's standing word to make the calls.

## What was wrong

`an alert Figma would not draw`. The Washington Post's alert keeps a label for screen readers ("Close alert banner") at `font-size: 0`.
Figma refuses a font size under 1 (`in set_fontSize: Property "fontSize" failed validation`), and the refused write left the whole set as
placeholders: 2641 values could not be compared.

## The decision

Words at size 0 show nothing. The reader's page gives an element with words of its own at `font-size: 0` the least size Figma takes, `1px`,
and says it is not displayed where its box has no room either (beside the lines for 0122 in `read` in `render.ts`). A line height of 0 goes
to 1px with it. Nothing in core knows it.
