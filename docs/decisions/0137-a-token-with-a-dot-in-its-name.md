# 0137. A token with a dot in its name

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it. It is listed in `docs/design.md` under "Calls the owner has not confirmed". This
record was written before any code for it.

## What was wrong

A token code has and the Figma file does not is made as a variable of the token's
name, with the token as its code syntax. The eleventh system (2026-12-13) names
its half steps with a dot: `--chakra-spacing-0\.5`, `--chakra-sizes-4\.5`. Figma
takes no dot in a variable's name. The first `sync --apply` made five sets and
drew two; for the other three it said `Figma did not take the changes: in
createVariable: invalid variable name.`, and they stayed gray placeholders. No
later run could get past it.

## Decision

**The variable of a token with a dot in its name is named with `_` for each dot.
Its code syntax keeps the token as code has it.**

`chakra-spacing-0.5` is the variable `chakra-spacing-0_5` with the code syntax
`var(--chakra-spacing-0.5)`. A variable stands for the token in its code syntax
before its own name (0058, 0077), so every read finds it. A variable that is
there under the changed name is used as it is, as one under the token's name is.

## What it does not do

- The code syntax is not valid CSS for such a token: CSS writes the dot with a
  backslash before it. The tool reads the syntax and writes it the same way; a
  person who copies it from Figma into a stylesheet adds the backslash.
- Only the dot was seen to be refused. Another sign Figma does not take in a
  name still ends the write with Figma's own words.

## Tests

`packages/plugin/test/look.test.ts`: a write that names a token with a dot makes
the variable under the changed name, with the token in its code syntax, against a
stand-in that throws on a dot as Figma does; a second write finds that variable
and makes no other.
