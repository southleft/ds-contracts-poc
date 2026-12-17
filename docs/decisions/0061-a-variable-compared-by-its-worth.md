# 0061. A variable code has no token for is compared by what it is worth

Date: 2026-12-10. The agent's call, under the owner's word of 2026-12-09 ("Yes, go
on, carry on"). The owner has not read it. It is listed in `docs/design.md` under
"Calls the owner has not confirmed". This record was written before any code for it;
what it cost and what was measured after were added the same day.

## What was wrong

A value in Figma that a variable gives is read as the variable's name
(`{radius-2-max}`). Where code has the same value plain (`4px`), the two are held as
different, and it is a conflict: nothing is written, and nothing says they are worth
the same.

That is right where code has a token of that name: code wrote `4px` where it could
have written the token, and a person can change it. It is wrong where code has no
such token. Then there is nothing in code the variable could be carried to, and the
conflict can only be ended by taking the variable off the layer.

The first real system does this for every corner. Code computes
`max(var(--radius-2), var(--radius-full))`, which is one length and no one token. The
kit has a variable made for the result.

## What was measured first

2026-12-10, one system, one kit, outside the repo, not proof. The 24 paired
components were read twice in one run (`tally2.ts` in the measuring folder): once as
they are, and once with every variable taken off its layer, so the layer says what it
is worth there. What differs the first time and matches the second is of the same
worth.

| Of 41,023 values of the look that differ | Values | Share |
|---|---|---|
| Plain in code, a variable in the kit, the same worth | 6,705 | 16% |
| Plain in code, a variable in the kit, another worth | 5,664 | 14% |
| A token in code, plain in the kit (worth not counted) | 3,649 | 9% |

Of the 6,705, all but 9 are corners (the Button 2,520, the Avatar 2,016, the Badge
1,824, the Progress 336). Whether code has a token of the variable's name was not
counted before the build; the corners' variables are named for nothing code has.

## Decision

**A value Figma holds as a variable is compared by what the variable is worth on its
layer, where all three hold:**

1. **Code was read, and has no token of the variable's name.** A variable the setup
   file names for a token ([0058](0058-a-variable-named-for-its-token.md)) has that
   token's name, so it is not such a variable.
2. **The worth is what the contract says there** (or, where the contract leaves the
   field unsaid, what code shows).
3. **The layer says what it is worth:** the plugin already sends the value beside the
   variable.

Such a value is a match. It is said once a component, under "Not carried", with the
count and the variables' names: the binding is not carried, and nobody is left to
find that out.

Everything else stays as it is: a variable code has a token for, a variable of
another worth, and any reading with no code read (a contract made from Figma alone,
Paste).

## Why this, and not the others

- **Compare every variable by its worth.** A designer who puts a token where a plain
  value stood, with code having that token, would then be told nothing. Today the
  contract takes the token and code gets a line to do by hand. That is kept.
- **A word in the conflict, and still a conflict.** The count would go on saying that
  kit and code differ where they do not, and the conflict could still not be ended
  without unbinding the variable.
- **A fourth count beside match, differs and can't compare.** Rule 8 names three.

## What it does not do

- **The other way round:** a token in code and a plain value in Figma of the same
  worth is a conflict as before.
- **When the variable's worth moves,** the value differs again, and the line names
  the variable, not its new worth.
- **A designer who puts such a variable on a layer** without changing the worth gets
  the note under "Not carried", and no line in the contract. Once code has a token of
  that name, it differs, and is carried as any token is.
- **A variable in a part of a value** (a color inside a shadow): only a field one
  variable gives whole is compared this way.

## What it cost

7 lines of source (10,223 to 10,230): Figma's look keeps what a value is worth beside
the variable that gives it (`worth` in `figma-look.ts`), and `evaluate.ts` takes the
worth for the value where the three points hold, and writes the line. The plugin did
not change. Two tests, written first; the first failed before the code, the second
holds what stays as it was (another worth, a token code has, no code read).

## What was measured after

2026-12-10, the same kit. Seven of the 24 were read again: the six the count named
and one that it did not.

| | Differ before | After |
|---|---|---|
| Button | 6,648 | 4,128 |
| Avatar | 4,538 | 2,522 |
| Badge | 4,107 | 2,283 |
| Progress | 1,070 | 1,070 |
| Kbd | 85 | 85 |
| Blockquote | 83 | 83 |
| Checkbox (none counted) | 3,137 | 3,137 |

6,360 values became a match, each added to the component's "match", and each of the
three reports says it once (`2520 values that Figma holds as a variable code has no
token for (radius-1-max, radius-2-max, radius-3-max, radius-4-max) are compared by
what the variable is worth there`). The count had said 6,705. The other 345 are of
the same worth and stay a conflict by point 1: the Progress's corners are `9999px` in
code and `radius-full` in the kit, and the Kbd's and the Blockquote's paddings are a
`space` token's worth. Code has those tokens.

Over the 24, by the reports' "Facts": 34,753 differ, 2,176,784 match, 87,704 can't
compare. The seventeen not read again are taken as they were; by the count none of
them has such a value.

## Not checked anywhere yet

- A write to a layer that has such a variable on another field: no test, and nothing
  was written to the kit.
- A variable whose worth the plugin cannot give as one plain value (a mixed corner):
  the layer then says why it cannot be read, as before; no test holds the two
  together.
- A second system.
