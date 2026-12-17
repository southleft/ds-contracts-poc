# 0116: A trial is not seen through a project's own plugins, and the line says so

**Replaced on 2026-12-14 by [0246](0246-a-change-through-the-projects-own-build-step.md): a trial is seen through them now.**

Date: 2026-12-12. The agent's call, under the goal set on 2026-12-12 ("both
directions, finished"), on the seventh real system. Not read by the owner yet.

## What was seen

A designer gave the seventh system's Badge corners of 10. Sync found the place
in the Badge's own CSS Module (`--badge-radius: 1000px`), tried 10px there, and
said `changing it alone changed nothing the tool renders (it may stand under a
media query, in a state that is not forced, or in a rule that never wins)`.
None of the three is so. The folder's stylesheets go through PostCSS, by a
script under `code.plugins` (0093) that reads each file itself; the tool hands
a trial's text to its own reader of CSS Modules, which that script answers
before. The trial was never rendered.

## The decision

Where the setup file names `code.plugins` and a trial moved nothing, the line
names that as a fourth reason: the project's own plugins may read the file
themselves, and a trial is not seen through them. The change stays a `By hand`
line, as before.

## What it does not do

A trial is still not carried through a project's plugins: the tool writes
nothing to disk for a trial, and a script of the project's reads the disk. So
on a system whose stylesheets need a build step of their own, every change of
a style for code is by hand. That is C's edge, and it is named in the limits.
