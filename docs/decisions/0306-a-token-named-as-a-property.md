# 0306: A token named as a property

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

`figma.fonts` (0065) is applied to what goes to the plugin by `swap` in `sync.ts`, which changes the value of every
key named `fontFamily` or `font-family`. PrimeReact's themes name their family token `--font-family`. In a write, the
tokens a look binds are a table by the token's name, so the entry for that token had the key `font-family`, and
`swap` took the whole entry, the variable to make, for a family's name: it changed nothing, and did not look inside.
The variable was made with code's family, "Inter var", which Figma does not have. Binding the texts to it failed half
way, and the texts were left at a font Figma could not load: every later write to them failed. The end of the run
then gave the variable the stand-in (0268), Figma set the texts it reached to Regular, and the next run took the
Tag's weight of 400 for a designer's change and wrote it into the contract.

## The decision

Under a key named `fontFamily` or `font-family`, a value that is not words is walked as any other: only a family's
name is changed. The variable is then made with the stand-in from the start, and nothing changes it afterward.

## Costs

One line in `swap`, and a case in `packages/cli/test/look.test.ts`.
