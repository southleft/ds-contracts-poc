# 0287. What an option brings, told by its place

Date: 2026-12-16. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-16 ("Keep this going throughout the night"). The owner has
not read it. This record was written before any code for it.

## What was wrong

Gestalt's banner shows an icon for each type but the neutral one, which rests: a `div.xuA` with
the type's drawing in it, before the message's `div.ujU.xuA`. What one other option brings is a
part (0084) only where a class of its own tells it from the elements beside it, and `xuA` is
the message's too. So the icon had no part, the report said `an element has no part` five
times, and every typed variant of the set had no icon, with "0 differ".

## Decision

**What an option brings that has no class of its own is found by its place among its tag
(`div:nth-of-type(1)`) where every other element of that tag beside it is told by a class of
its own** (the line for 0084 in `partOf` in core's `code-look.ts`). In a mount without it, its
place lands on one of those, another part's element, and 0096 says it is not there; 0084 hides
it. Where another element beside it has no class of its own, it stays without a part, as
before: its place could land on an element no part holds.

## What it costs

Two lines in `partOf` and a test.
