# 0019. Shorter contracts

Date: 2026-12-06. Decided by the agent and the owner's coordinator. **Not confirmed by the
owner**: he was told, and can say no on the pull request, which holds nothing else so that
it can be dropped alone. The word it rests on is his of that day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

A contract is meant to be read and edited by hand, and every piece of the climb added
fields to every part. On 2026-12-06 the fixture's four contracts were 1,433 lines for 22
parts. 297 of those lines said that nothing is there (`0px`, `none`, `transparent`,
`auto`, opacity `1`), and most of the rest were braces: every key had a line of its own.

## Decision

### 1. A value at rest is left unsaid

Each of these fields has a resting value, the value it has when nothing is there:

| Fields | At rest |
|---|---|
| `top`, `right`, `bottom`, `left`, `z-order` | `auto` |
| `gap`, the four paddings, the four border widths, the four corners, `min-width`, `min-height`, `outline-width`, `outline-offset`, `letter-spacing` | `0px` |
| `max-width`, `max-height`, `box-shadow`, `text-transform`, `text-decoration-line` | `none` |
| `background-color`, `border-color`, `outline-color` | `transparent` |
| `overflow` | `visible` |
| `opacity` | `1` |

Every other field has no resting value and is always written: the direction, where the
items sit, `width`, `height`, `color`, the font fields, `line-height`, `text-align`.

**Writing.** In a part's `styles`, a field whose value is its resting value is left out.
A rule (`when`) still says it: a rule that sets a resting value over something else has
to.

**Reading.** A field that a part's `styles` leaves out reads as its resting value **when
the last agreed copy holds that field for that part**: in what code last agreed to or in
what Figma last agreed to, in the `styles` or in any rule. Where the last agreed copy has
never held the field, a field that is left out has no value, as it has had so far, and
the sides fill it.

So silence means "at rest" for everything the sides and the contract have agreed on, and
"not said yet" for everything else. The second is what silence meant before this record.

**The last agreed copy is not written short.** It always says the resting value. So it
tells "agreed at rest" (the value is there) from "never held" (the field is not).

### Why it is read this way: a field that joins later

The risk is a field that joins the vocabulary after a contract was written. If silence
simply meant "at rest", that contract would claim the resting value for a field nobody
has ever looked at, and a set in Figma that has something else there would differ from a
claim the contract never made.

Worked through, for a contract written before field F existed. Its last agreed copy does
not hold F, so F is not filled in, and the tool sees exactly what it saw before this
record:

| Code has | Figma has | Before this record | With this record |
|---|---|---|---|
| X | nothing it can say | the contract takes X from code; Figma is drawn | the same |
| at rest | at rest | the contract takes the resting value | the same; the file does not change, the last agreed copy now holds F |
| X | X | the contract takes X | the same |
| at rest | Y | both fill it with different values: a conflict | the same |
| X | Y | a conflict | the same |

Had silence simply meant "at rest", the fourth row would have read "changed in Figma":
the contract would have taken Y and told code to follow, with no word that the two sides
never agreed. The rule above takes no such shortcut. It gives the tool the same input as
before, so it cannot come out differently.

After the first sync the last agreed copy holds F, also where F is at rest, and from then
on a contract that leaves F out says "at rest".

What changes for a person: **taking a line out of `styles` now says "nothing there"**,
for a field the sides have agreed on. Before, the next sync put the line back from code.

The other cases:

- **A contract with no last agreed copy** (written by hand, or its copy was deleted):
  nothing is held, so every field that is left out has no value and the sides fill it, as
  before.
- **A part added by hand, or renamed:** the last agreed copy does not hold its fields,
  so they are filled by the sides, as before.
- **A contract that spells resting values out** stays valid and means the same. It gets
  shorter the next time the tool writes it.

### 2. A short object is written on one line

The file is JSON with two spaces of indentation. **An object or a list is written on one
line when all of these hold:**

1. Everything in it is written on one line.
2. The line is at most 100 characters long, counting its indentation and its key and not
   counting a comma after it.
3. Its key is not one of `anatomy`, `parts`, `styles`, `props`, `when`, `set`, and it is
   not the contract itself. These always have a line for each entry, so that a change to
   one field, one part, one prop or one rule is a change to one line.

On one line an object is written `{ "key": value, "key": value }` and a list
`[value, value]`, with one space after each comma and colon; an empty one is `{}` or
`[]`.

Both rules depend only on the contract's values, so the same contract always gives the
same bytes, and reading a file the tool wrote and writing it again changes nothing.

## Outside the decision

- **The last agreed copy** (`contracts/.base/`) keeps its form. It is not meant to be
  read by hand.
- **A file is not rewritten for its form alone.** The tool writes a contract when its
  values change, as before, so a contract in the long form stays long until then.
- **Saying "no value" in a part's `styles`** for a field the last agreed copy holds is
  not possible. A rule can say it, with `null`, as before.
- **A resting value a person writes for a field no side has ever agreed on** is left out
  the next time the tool writes the contract, and then reads as not said. Listed under
  "Known limits".

## Changing it

A new numbered record in this folder. If the owner says no, the pull request is dropped,
and this record with it.
