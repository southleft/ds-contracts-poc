# 0117: A font Figma does not have is said before the first draw

Date: 2026-12-12. The agent's call, under the goal set on 2026-12-12 ("both
directions, finished"), on the seventh real system. Not read by the owner yet.

## What was seen

A system's stack begins with a family Figma does not have (`-apple-system`).
The run that plans a write to a set that exists says so, with what to do
(0065). For a set that is not there yet, a dry `dsc sync` says "create the
component set" and "then draw the look of the new variants", and no more: the
look is planned once the variants exist. So the first `--apply` made five
sets, drew none of their texts as code has them, and only then gave the line.
On the seventh system that was four minutes and five sets to draw again.

## The decision

A run without `--apply` that would draw a new set names each family of the
component's look that the Figma file cannot use, under "Would write", right
after the line for the draw, with the same words on what to do
(`figma.fonts` in the setup file). It asks what the read already brought: the
styles of the families the look names.

## What it does not do

It is said only where Figma was read. A run with `--apply` is as before: it
makes the set and says the line then.
