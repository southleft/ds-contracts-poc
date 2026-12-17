# 0058. The setup file says which variable stands for which token

Date: 2026-12-09. The agent's call, under the owner's word of 2026-12-08 ("set a goal,
and then I give you permission to make the recommendations that you see fit"). The owner
said "Yes, go on" to "Should I go on to tokens and variables that are the same thing
under two names?"; they have not read what this decides. It is listed in
`docs/design.md` under "Calls the owner has not confirmed". This record was written
before any code for it (commit `e4a069d`) and built the same day. Its first count was
by values and was wrong: a line of a report can stand for many combinations. It is
corrected below to lines.

## What was wrong

A variable stands for the token in its code syntax for the web (`var(--space-2)`), or
else for its own name with `-` for `/`. The first real kit gives its variables no code
syntax, so `Spacing/2` reads as `{Spacing-2}` and never agrees with code's `{space-2}`.
`docs/design.md` names this already ("A kit whose variables name no token in their code
syntax").

And a write would be worse than a reading: sync, finding no variable for `space-2`,
would make one, beside the kit's own `Spacing/2`.

## What was measured first

The agent had told the owner that what differs against the kit "is mostly tokens and
variables under different names". Measured, that was wrong. The 24 components paired so
far (one system, one kit, 2026-12-09, outside the repo, not proof) have 1,334 lines
under "Needs attention" that set a value against a value. A line can stand for one
combination or for thousands, so these are lines, not values:

| What the line sets against what | Lines | Share |
|---|---|---|
| A plain value on both sides (a direction, an alignment, a border where code has a shadow, a padding) | 587 | 44% |
| A token in code, a plain value in Figma (the kit binds its translucent colors to no variable) | 245 | 18% |
| A token in code, a variable in Figma | 206 | 15% |
| A plain value in code, a variable in Figma (a corner code computes with `max()`, which the kit has a variable for) | 100 | 7% |
| One side has no value | 196 | 15% |

Of the 206, **92 are the same thing under two names** (`space-3` and `Spacing/3`,
`radius-4` and `Radius/4`, `ruby-9` and `Colors/Ruby/9`): 7% of the lines. The other
114 are two different tokens (`space-2` in code, `Spacing/3` in the kit).

So this is a small part of what differs. It is built all the same, for the write: a
tool that makes a second set of variables in a designer's file is not one they can run.

## Decision

**The setup file can say which variable stands for which token: `figma.variables`.**

```json
"figma": { "variables": { "Spacing/*": "space-*", "Colors/Accent/Accent/9": "indigo-9" } }
```

- The name on the left is a variable's name in Figma, the one on the right the token.
  One `*` on the left stands for any text without a `/`, and is put where the `*` on
  the right is.
- The first line that fits a variable, in the order written, is the one that counts.
- **A variable's own code syntax in Figma comes first.** The table is for a variable
  that has none. A variable neither names stands for its own name, as before.
- **It holds for reading and for writing.** A token is bound to the variable that
  stands for it, and no variable is made for a token that has one.
- **A person writes it.** The tool does not propose lines from values that are equal:
  two tokens can be worth the same and not be the same thing.

## Why this, and not the others

- **Pair by value.** Guessed. In the first real system `space-3` and a `12px` corner
  are worth the same.
- **Write the code syntax into the kit.** That is where Figma itself keeps this, and
  the tool honors it. But it is a write to a file that may not be the team's to change
  (the first real kit is read only), and a line per variable by hand.
- **A table in each contract.** It is knowledge of the system, not of a component.

## What it does not carry

- **Paste in the plugin's window** has no setup file. There a variable stands for its
  code syntax or its own name, as before.
- **A variable that changes with a mode** (the kit's accent, which is another color in
  another mode) against a token that does not. The line `"Colors/Accent/Accent/9":
  "indigo-9"` is true in one mode. Nothing says so.
- **A value one side has plain and the other as a token or a variable**, where the two
  are worth the same. A quarter of the lines in the first reading are of that shape;
  how many of them are the same worth is not measured. It reads as a conflict. Named in
  `docs/design.md`; no code.

## What it cost, and what it showed

19 lines of source (10,188 to 10,207 of 10,300): `withTokens` in core, which gives a
variable the code syntax its line names; the key and its check in the setup file; and
the two places the CLI takes a file's variables from the plugin. Tests, written first:
the lines themselves, a set drawn with a token bound to the kit's own variable and
none made beside it (against the stand-in), the same through the CLI with the next
run reading it back, and a setup file with lines that are no lines. 680 tests pass,
and the live loop passes 17 of 17 with this build; no step of it has a table.

The kit has 1,129 variables, and none has a code syntax. A table of 72 lines names
them (`table.mjs` outside the repo plays the person; the kit's accent and neutral are
written as code's `indigo` and `gray`). All 24 paired components read again with it,
nothing written to the kit:

| | Differ | Match | Can't compare |
|---|---|---|---|
| Before | 63,080 | 2,414,794 | 346,980 |
| With the table | 61,817 | 2,416,049 | 346,988 |

1,263 values fewer differ: **2% of what differs.** The Button's fall from 9,545 to
8,985, the Callout's from 1,585 to 1,297, the Card's from 834 to 714. Fifteen of the
24 do not move at all.

What is left under "Needs attention" is what the table above says: mostly plain
values that are not the same, and values one side has as a token and the other plain.

## Not checked anywhere yet

- **A write to a real file with a table.** The first real kit is read only. Two tests
  hold it against the stand-in. The live loop has no step for it.
- **Two variables that one token's line fits** (the kit's `Colors/Indigo/9` and its
  accent, both written as `indigo-9`): both read as the token; a write binds to the
  first in the file's list. No test.
