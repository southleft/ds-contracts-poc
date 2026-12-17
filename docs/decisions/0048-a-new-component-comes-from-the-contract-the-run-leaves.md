# 0048. A new component comes from the contract the run leaves: Figma is read before any code file is made

Date: 2026-12-06. A change of the order of a run, on the owner's coordinator's word, in
the fifth and last review round. It is made in the piece that writes a new component's
stylesheet (0040), and the pieces above are put on top of it again. The coordinator's
terms are marked. The owner has not read this record.

## What was wrong

A contract that names no component in code gets one from the system's template (0039),
and a stylesheet proved by render (0040). The component was the first thing a run made,
before Figma was read. So it was written from the contract as it was on disk.

The same run then read Figma and merged what Figma had into the contract. The fourth
review round made the stylesheet's proof use the contract as the run leaves it, because a
combination Figma took away was asked for and never rendered. That fixed one direction
and opened the other. Where a designer adds an option before the component is written,
the proof asks for combinations the new component cannot show, and nearly every
declaration is dropped. Where a designer changes a value, the declaration is written with
the new value and held against the old one.

A contract with no parts had the same root: its parts come from its set in Figma, which
was read after the component would have been written. So one run took the parts and a
second wrote the component, and the words for that were wrong for half the commands.

## Decision

**Figma is read and the first look is merged before any code file is made. The new
component, its stylesheet and the proof all come from the one contract the run leaves**
(the coordinator's term).

- The order of a run, for a contract that names no component in code: code is read (there
  is none), Figma is read, the three sides are decided once, and the contract takes what
  that merge gives it. Then the component is written from that contract, code is read
  again as it now is, and its stylesheet is written and proved against the same contract.
- What the contract takes in that step is taken as in any run: nothing a conflict holds,
  nothing a removal waits for leave to do. What it takes from Figma is noted as passed on
  from Figma, as always. What `--prefer` settles in that merge is kept and said as in
  any round, in the one place every merge the run takes a contract from goes through:
  the later look sees a contract that already agrees, and would say nothing (the closing
  read of the fifth round, 6z2-2).
- **A contract with no parts gets its parts and its component in one `dsc sync --apply`**,
  where it has a set in Figma. With no set there is nothing to take them from, and the
  report says to write its parts into the contract first.
- A run that writes no code file (`dsc sync` without `--apply`, `dsc status`, `dsc check`,
  `dsc generate --from figma`) decides the same way and says which file `dsc sync --apply`
  would write.
- **A component that is taken away again** (its look could not be read, or its stylesheet
  could not be tried) leaves the contract as one that names no component, and code is read
  again as that: the report has the counts a run without `--apply` gives.

## Not built, and named

- A run that is cut short between writing the component and writing the contract still
  leaves the file, as 0039 says.
