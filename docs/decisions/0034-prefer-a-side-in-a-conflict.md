# 0034. `--prefer`: one side settles a conflict

Date: 2026-12-06. A piece of Stage 3 as `docs/design.md` plans it ("Then: `--prefer` for
conflicts"). Built by the agent on the word of the owner's coordinator.

Where two sides change one fact in different ways since they last agreed, sync calls it a
conflict and writes nothing for it. Until now the only way on was to edit one side by
hand until two of them agreed.

## Decision

**`dsc sync --prefer contract`, `--prefer code` or `--prefer figma` settles every
conflict of the run for that side.**

- **Only conflicts.** A fact that one side alone changed goes the way it would without
  the flag, whichever side is named. `--prefer figma` does not make Figma win where only
  code changed.
- **The named side's value is taken as it is now**, also where that side is not one of
  the two that changed. `--prefer contract`, where code and Figma both moved away from
  the contract, puts both back.
- **Without `--apply` it only shows** what would be written, as sync always does.
- **The report says it was a conflict**, between which sides, and for which side it was
  settled, so a settled conflict never reads like a plain change. After the write, what
  is left of such a fact says what is true then: `Settled for Figma by --prefer; in code
  it is changed by hand.` No side is in conflict any more.
- **For the look, code's styles are still changed by a person.** `--prefer figma` writes
  Figma's value to the contract and gives code a `By hand` line. `--prefer code` writes
  code's value to the contract and to Figma.
- **A prop removed on one side and changed on another** goes the named side's way as a
  whole: removed everywhere, or kept with the change. A removal still waits for
  `--allow-delete`.
- **Where the named side cannot say the fact** (it was not read, or it reads `can't
  compare` there, or for the look the contract does not have the value), the conflict
  stays a conflict.

## Outside the decision

- **One side for the whole run.** There is no way to settle one conflict for code and
  the next for Figma in one go. Name the components, run twice, or edit a side.
- **`dsc status` and `dsc check` do not take it.** They write nothing, and a status that
  shows conflicts as settled would hide them.

## Changing it

A new numbered record in this folder.
