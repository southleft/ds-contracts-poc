# 0109: A prop that takes its words or any other text is a choice of the words; a style handed through is no prop of the set

Date: 2026-12-12. The agent's call, under the goal set on 2026-12-12 ("both
directions, finished"), on the seventh real system walked from a clean folder
(CSS Modules through PostCSS, with style props on every component). Not read by
the owner yet.

## What was seen

The system types its sizes and variants as their words or any other text:
`size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | (string & {})`. TypeScript keeps the
words apart from the text that way, so an editor still offers them. Many
systems write it. The tool read such a prop as a text: the Badge's `size`,
`variant` and `color` became three text properties, and its set would have had
no variant at all.

On the same component two props that hand a CSS property through (`ta` for
`text-align`, `pos` for `position`) were read as choices of 23 and 12 words,
among them `inherit`, `initial` and `-moz-initial`. They multiplied the
combinations until the browser did not answer in time.

## The decision

1. A prop whose type is some words and, beside them, text that TypeScript keeps
   apart from the words (`string & {}`) is a choice of the words. "Not carried"
   names it: `it also takes any other text, which is not carried`. A table of
   the same words beside them is as before (0060).
2. A choice whose words include `inherit`, `initial` and `unset`, the three
   words every CSS property takes, is a CSS property handed through, and no
   prop of the contract: "Not carried" names it with `a CSS property handed
   through, which only code can express`. The words are CSS's own; the engine
   names no system by knowing them.

## What it does to a contract that exists

A prop that was a text and is now a choice reads as a change in code: its type,
its options, and with them the combinations. In the folders walked before, a
status after this build says which contracts that is, before anything is
written.

## What it does not do

A prop that takes words or a number (`radius?: 'xs' | 'sm' | (string & {}) |
number`) stays as it was read. A prop whose every word is free text stays a
text. The tool does not pick which of the choices a set needs: `color` with
fourteen words is a choice like `size`, and a person cuts it under
`code.attributes` or with `only` (the guide's third step).
