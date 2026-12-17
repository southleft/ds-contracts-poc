# 0329: What a timer brings

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

Spectrum's Button shows its spinner only once it has been pending for a second (`setTimeout(…, 1000)` in the
component). The reader reads a page of many mounts as soon as it has settled (0293, a second at most): mounts read
early had no spinner yet, mounts read later had one. Two of the pending Buttons were drawn with their label and the
others with a spinner, from one reading, and which ones depended on time. Nothing that depends on time belongs in a
reading: the same input has to give the same bytes.

## The decision

In the reader's page, a timer a component sets for two seconds or less runs at once (`soon` in `render.ts`, put before the
bundle): what it brings is read where it ends, as an animation is (0264). The page's own waits keep the clock
(`dscWait`). A timer set for longer (a toast that closes itself) is left as it is, and what it would bring is not read.

## Costs

Three lines in `render.ts` and a row of the case table.
