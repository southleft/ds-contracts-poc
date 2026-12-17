# 0305: An old font file is bundled

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

PrimeReact 10's icon font (`primeicons.css`) names its font in five files, among them an `.eot`, the kind only
Internet Explorer read. The reader's bundle had no loader for `.eot`, so it stopped at the stylesheet, and every
component of the system was blocked: `No loader is configured for ".eot" files`. The message then sent a user to
`code.plugins` for Sass or Less, which is not their case. Every project on PrimeReact 10 that imports its icons has
this file, and a build such as Vite takes it without a word.

## The decision

`.eot` is among the font files a stylesheet can name (`FONTS` in `render.ts`). It is bundled as the others are; no
browser the reader starts reads it, and it changes nothing in a look.

## Costs

One word in one list, and a case in `packages/cli/test/look.test.ts`.
