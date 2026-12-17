# 0184. A field the tool learns later is no difference where nothing is there

- **Date:** 2026-12-13
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`learned`. With three new fields of a box (0176, 0182) every contract made before them read
`differs`: 89 of the 93 components of 18 systems, each with lines such as `6 values only in code and
Figma; sync adds them to the contract`. No row of any of them wraps. Code and Figma both have the
resting value, so nothing is different, nothing is added to the contract's file, and a person who
takes a newer version of the tool is told that all their components are out of step.

[0019](0019-shorter-contracts.md) has this case in its table: "at rest, at rest: the file does not
change, the last agreed copy now holds F". What it did not say is that the report calls it a
difference until a sync has run.

## What was decided

A field with a resting value, which neither the contract nor either last agreed copy has ever held
for a part that they do hold, and where every side that was read has the resting value in every
combination, is agreed: the contract says "at rest" there, as its silence reads. The next copy that
is written holds it.

Where one side has anything else there, nothing changes: the sides fill the value, or it is a
conflict, as 0019 has it.
