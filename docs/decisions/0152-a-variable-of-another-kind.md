# 0152. A variable of another kind is not the token's variable

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it.

**Status: decided. It adds no line of source, so it is built in `main`.** This
record was written before any code for it.

## What was seen

The sixteenth system (2026-12-13) is a project's own components over daisyUI
5.8 on Tailwind 4. daisyUI has a token `--border`, a width: `1px`. The Figma
file the sets were drawn into already had a variable named `border`, a color,
from another system's work. The first `dsc sync --apply` made five sets and
drew none:

    Figma took only some of the changes: in setBoundVariable: variable of
    resolved type 'COLOR' cannot be bound to 'strokeTopWeight'.

All five sets stayed gray placeholders, 377 variants, and no later run could
get past it. The dry run before it had listed the variables it would make and
`border` was not among them, with no word on why.

A variable is found by its name alone, and the tool took the color for the
width. That file holds fifteen systems, which the guide says not to do. But a
file of one system gets there the same way: a designer's own variable named
`border`, `radius` or `spacing`, of one kind, and a token of that name in
code, of another.

## Decision

**A variable whose kind is not the kind of the token's value (a color, a
number, a text) is not the token's variable.** The tool makes one of the
right kind in its own collection (`figma.collection`), under the token's
name, as it does for a token with no variable, and the dry run lists it.
Figma holds a name once in a collection, not once in a file, so the two stand
side by side.

Both places that find a variable for a token ask it: where a write is planned
(`way` in `planLook`), for a token code has a value for, and where the plugin
looks for a variable of a name before it makes one (`variablesFor`).

## What it does not do

- A token that code does not have, and a variable does (design first), is
  taken by its name as before: there is no value to hold its kind against.
- Where the tool's own collection already has a variable of that name and
  another kind, Figma refuses the second and the write ends with Figma's
  words. That is a clash inside one system's own collection.
- Two variables of one name and one kind in two collections are still taken
  first come: two systems in one file, which the guide says not to do.

## What it does to a contract that exists

Nothing, where every token's variable is of the token's kind: a binding of
another kind was refused by Figma before, so no drawn set has one.
