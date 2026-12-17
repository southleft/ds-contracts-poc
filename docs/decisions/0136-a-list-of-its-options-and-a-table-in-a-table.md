# 0136. A prop that also takes a list of its options, or a table in a table

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it. It is listed in `docs/design.md` under "Calls the owner has not confirmed". This
record was written before any code for it.

## What was wrong

A prop that takes one of its words, or a table whose every key takes one of the
same words, is a choice of the words (0060). The eleventh system (2026-12-13, a
project's own components over a library that styles in scripts) types every
variant prop a third way:

```ts
type ConditionalValue<V> = V | Array<V | null> | { [K in keyof Conditions]?: ConditionalValue<V> };
size?: ConditionalValue<"sm" | "md" | "lg">;
```

One of the words, a list of them (one for each screen width in turn, with gaps),
or a table by screen width and state whose keys take all three again. The list
has the members of every list (`length`, `push`), and a key of the table takes
more than a word, so 0060 said no: `size`, `variant` and `status` of all five
components read `an object or mixed type`. Each contract had a text and a
true/false prop and nothing else, and each set would have been one look.

## Decision

**Beside its words, a prop may take a list of those words and a table whose keys
take the words, such a list, or such a table again. It is a choice of the words.**

- A list counts where everything it holds is a word of the prop's own, or nothing.
- A table counts as before (it has a key, and every key takes what the prop
  takes), and now a key may take a list or a table of the same kind, to any depth.
  A type that holds itself is followed once.
- The prop still has to take a bare word: a list alone (`("a" | "b")[]`, several
  at once) is no choice of one.
- The list and the table are not carried, and "Not carried" says so, as 0060 does
  for the table. Where the table has more than six keys the line names six and
  the count of the rest: the eleventh system's has some hundred.
- The line names a table's keys in the alphabet's order, also for a table of
  0060. Before, they came as TypeScript gave them, and for a table made from a
  list of words (a mapped type) that order changes with what else the run read
  (0123): the same component could get another line in another run.

## What it does to a contract that exists

A prop that read `an object or mixed type` and is now a choice comes as a prop
only code has, as any new prop does.

## What it does not do

- A table that takes a word the prop does not, any text, a number or true/false
  stays `an object or mixed type` (or content), as before.
- A list of words beside words of another kind (`"x" | ("a" | "b")[]`) stays
  `an object or mixed type`.
- Nothing is mounted with a list or a table: the look by screen width is not read.

## Tests

`packages/cli/test/read-props.test.ts`, the test of 0060: `list` (its words or a
list of them) is now a choice with a line; a new prop `deep` typed as the eleventh
system types one (a word, a list with gaps, a table that holds itself) is a choice
with a line that names six keys and counts the rest; `gap`, `pad` and `flag` read
as before.
