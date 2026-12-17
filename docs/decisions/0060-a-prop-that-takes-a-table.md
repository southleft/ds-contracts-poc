# 0060. A prop that takes one of its options, or a table of them

Date: 2026-12-09. The agent's call, under the owner's word of that evening ("Yes, go
on, carry on", to: "I start on `size` in the same turn"). The owner has not read it. It
is listed in `docs/design.md` under "Calls the owner has not confirmed". This record
was written before any code for it; what it cost and what was measured after were
added on 2026-12-10.

## What was wrong

A prop is read as a choice where its type is a list of words. A system with
breakpoints types such a prop wider: one of the words, or a table with one of them
for each screen width.

```ts
size?: "1" | "2" | "3" | { initial?: "1" | "2" | "3"; sm?: "1" | "2" | "3"; md?: ... }
```

The reader calls that `an object or mixed type` and does not carry the prop. Code is
then mounted with the prop left out, the contract has that one look, and a kit that
draws the sizes has every one of them held against it.

## What was measured first

By the combination each difference is in, not by a report's lines (`tally.ts` in the
measuring folder; one system, one kit, 2026-12-09, outside the repo, not proof). In 23
of the 24 components that have a set in the first real kit, `size` is such a prop. Of
77,922 values of the look that differ there:

| Where the difference stands | Values | Share |
|---|---|---|
| At another of the kit's sizes, and the resting size has the same difference | 36,885 | 47% |
| At the resting size | 14,080 | 18% |
| At other sizes alone (height, padding, width, gap) | 6,809 | 9% |
| Sync would settle it | 20,148 | 26% |

The agent had this gap late in its order all day, and found its size last.

## Decision

**A prop that takes one of a list of words, or a table whose every key takes one of
the same words, is a choice of those words.**

1. **What counts as such a table:** an object type with at least one key, where every
   key takes only words of the prop's own list (or nothing). Any other object beside
   the words leaves the prop as it is today: not carried, `an object or mixed type`.
2. **The table itself is not carried, and that is said** once a prop, under "Not
   carried", with the table's keys: `size: it also takes a table of its options
   (initial, xs, sm, md, lg, xl), and the table is not carried`. Code is mounted with
   one option at a time, as for any choice.
3. **Read from the type, not declared.** The type says which words the prop takes;
   nothing is guessed. The setup file gets no key for it.
4. **Nothing else is new.** Its default is found as any prop's is (in the parameters,
   or seen in the look, 0055). It multiplies the combinations as any prop does, and a
   contract that then has too many says how far it reaches (0056).

## Why this, and not the others

- **A key in the setup file that names the props to read this way.** It would have a
  person write down what the type already says.
- **Carry the table too** (a look for each screen width). That is a second axis for
  the whole look: every rule, every mount and every variant times the breakpoints.
  Figma has no word for a screen width on a component set. Not this stage.

## What it does not carry

- **The table.** A component used with `size={{ initial: "1", md: "3" }}` is read as
  if it took one option.
- **A prop that takes any text or a table** (a margin that takes one of its steps, any
  other text, or a table of either). It stays `not carried`, with the reason it has
  today, which the design names as wrong.
- **A true/false prop or a number that also takes a table.**
- **An option sync adds to such a prop in code:** it is written into the list of
  words where that list is spelled out in the component's file, and the table's own
  type is left as it was. Where the list is spelled elsewhere, it is a `By hand` line,
  as today.

## What it cost

5 lines of source (10,218 to 10,223), all in `packages/cli/src/react/read-props.ts`:
`classify` knows the table, and gives the prop a note that `readComponent` puts under
"Not carried". Two tests, written first and seen to fail: the reader's (a table by a
named type, a table written in place, and four props that are not such a table and
stay as they were), and one that renders a component of three sizes, finds each
size's own padding in the contract and reads it back with nothing differing.

## What was measured after

2026-12-10, the same system and kit, outside the repo, not proof. The 24 contracts
were made afresh from code alone, paired with the kit's sets by hand as before, and
read against the kit.

- 23 of the 24 carry `size` now (the Skeleton has none), and each says once that the
  table is not carried.
- One more prop multiplies the combinations: 17 of the 24 contracts were given a
  reach (2; the Heading's 1), where 8 had one. So this reading does not hold the same
  combinations as the one before, and the sums are not one count made twice.
- By the reports' "Facts": 41,113 differ, 2,170,424 match, 87,704 can't compare
  (before: 78,007, 2,524,978 and 142,915).
- By the combination each difference is in (`tally2.ts`, 43 minutes over the 24), of
  41,023 values of the look that differ:

| Where the difference stands | Values | Share | Before |
|---|---|---|---|
| At another size, and the resting size has the same difference | 24,765 | 60% | 47% |
| At the resting size | 14,047 | 34% | 18% |
| At another size alone | 777 | 2% | 9% |
| Sync would settle it | 1,434 | 3% | 26% |

  The first row no longer means what it did. Before, each of the kit's sizes was held
  against code's one look. Now code is rendered at each size, and the row says that
  kit and code differ the same way at more sizes than one.
- Making the 24 from code took 55 minutes (the Button 452 s, the IconButton 426 s,
  the TextField 410 s, the Link 401 s). The TextField's first run ended after 391 s
  with `the browser ... did not answer within 195.75 seconds` and a contract with no
  look; run again alone it was read. Why is not known.

## Not checked anywhere yet

- A table whose keys are typed some other way than as an object type's own keys (an
  index signature, a mapped type the compiler does not resolve to properties).
- An option sync adds to such a prop in code: no test writes one.
- A second system. The rule was read off one system's types.
