# 0215. One line at most, in a text that hugs

- **Date:** 2026-12-14
- **Decided by:** the agent
- **Status:** decided

## What is wrong

Figma keeps "truncate text, one line at most" on a text that is as wide as its words. It cuts nothing there.
Code's side reads a limit of lines on such a text as none, for the same reason. So a contract made from Figma said one
line, the stylesheet said it too, and code still read none: a difference nothing could settle.

## What was decided

- A text that hugs its width, with no largest width, has no limit of lines on Figma's side either. The
  setting in Figma is left as it is.
- The limit that is set there is a second word for the same look (0211): where the contract has it, it stands. One real
  Badge is cut off after one line in code and hugs in one of its variants, and read as a designer's change without this.
