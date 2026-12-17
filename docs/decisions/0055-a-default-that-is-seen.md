# 0055. A default code does not write is seen in the look

Date: 2026-12-09. The agent's call, under the owner's word of 2026-12-08 ("set a goal,
and then I give you permission to make the recommendations that you see fit"). The owner
has not read this record. It is listed in `docs/design.md` under "Calls the owner has
not confirmed".

## What was wrong

The reader took a prop's default from one place: the component's parameters
(`{ size = "md" }`). The first real system (Stage 4) writes none of its defaults there.
It keeps them in a table beside each component, and some props have none at all: left
out, the color is the theme's. So for every option prop the report said `can't compare`,
and a new contract took the first option as the default. That was wrong for some (the
Kbd rests at `classic`, and the contract said `soft`), and since 0054 it counts for
more: a side that lacks a prop is compared with the prop at rest.

There is no general way to read such a table. Where it is, what it is called and what
shape it has is the system's own business.

## Decision

**Where code writes no default for an option prop that may be left out, the default is
the one option the component looks like with the prop left out.**

- The reader mounts the resting combination once more for each such prop, without it.
  One mount a prop, beside the combinations the mount limit counts.
- That mount is held against the mounts of the same combination with the prop at each
  of its options, at rest and at the same width. "Looks like" is exact: the same
  elements, words and drawings, and the same value for every style the reader reads, all
  the way down. Class names do not count.
- **One option looks like it: that is the default.** It is a fact of code like a written
  one, and goes to the contract and to Figma the same way.
- **None does, or several do: no default is seen**, and the report says which, under
  can't compare, as before: `left out it looks like none of its options`, or
  `left out it looks the same as 2 of its options ("x", "y")`.
- A default that is written in the parameters is read as before, and no mount is added
  for it. Both fixtures write all of theirs, so nothing changes for them.
- Nothing is declared and nothing is guessed: it is measured, the way a state is (a
  state counts when it changes something the look carries).

## What it does not do

- **A look of its own.** A prop whose true resting value is none of its options (left
  out, a size that follows the text around it) still has no default, and the contract
  still has no word for "left out". It is named in the report, once a prop.
- **A component whose look is not read has no default seen**: one over the mount limit,
  one that does not render alone. Its report says what it said before.
- **The other props stand at rest while one is left out**, and at their first option
  where their own default is not known. A prop that shows nothing there (a color, with
  a variant that has no color) looks like all of its options, and none is taken.
- **What the theme gives is taken as an option.** Left out, the first system's color is
  the theme's accent, and under the theme the setup file names (`code.wrapper`) that is
  the look of `indigo`. So the default reads `indigo`. Under another theme it would
  read another.
- **A contract written before this has the first option as its default.** Code now says
  another, and they have not agreed before, so it is a conflict a person settles
  (`--prefer code`). The tool does not tell its own old filler from a person's word.
- **The writer does not change such a default.** A change to it from the contract or
  from Figma is a `By hand` line: the component has no parameter to edit.
- A true/false prop that may be left out is still taken as false.

## What it showed

The first real system, read again from code alone on 2026-12-09 (one system, read once,
not proof): 37 defaults that were unknown are seen, and 29 of them are another option
than the first. Each one the agent held against the library's own tables is what the
table says. 17 props have no one option to see, and the report says which way for each.
Held against the kit, code's seen default is the option the kit's designer marked as the
default on every set that marks one for a prop both sides have (`surface ✦` on six,
`soft ✦` on one). The numbers and what is broken first are in `docs/handoff.md`, "A
default that is seen".
