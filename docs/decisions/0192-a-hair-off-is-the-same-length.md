# 0192. A length the browser laid out a hair off is the same length

- **Date:** 2026-12-13
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`a hair off`. A browser lays a page out in steps of a 64th of a screen pixel and cuts what is
between two steps. Which way it cuts is the browser's affair: it changes with the screen (0186), and
can with a new version of the browser. A contract holds such a length to a hundredth, and a length is
the same or it differs. After 0186 nothing had changed in any component, and 9 of the 91 on real
systems read as changed in code: `width of svg: the contract has "19.19px", code has "19.2px"`, the
farthest by 0.03px. A team whose members have two versions of a browser would pass such a line back
and forth for good.

## What was decided

A length code was laid out at that is at most 0.04px from what the contract says is what the contract
says. So is one that close to the last agreed copy, where the contract was changed by a person since:
code is not what changed. It holds for what a layout gives (a size, a place, a gap, a padding) and
for pixels on both sides. It does not hold for 0px, which is nothing and not little of something;
for a token, which is a name; nor for a font size, a spacing between letters, a line or a corner,
which are as they were written and not laid out.

Nobody sees 0.04px, and Figma's own panel shows two decimals. The report has no line for it.

What a new contract takes is what the browser gave, as before.
