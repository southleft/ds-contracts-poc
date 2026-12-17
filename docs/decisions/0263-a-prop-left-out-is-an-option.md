# 0263. A prop that, left out, looks like none of its words is the option `none`

Date: 2026-12-15. The agent's call, under the owner's word of 2026-12-11 ("you have full access here")
and of 2026-12-15 ("I trust you to keep going until we meet those goals"). The owner has not read it.

## What was wrong

A component often rests at a look no word of a prop gives: Polaris's Badge with no `tone` is the plain
gray badge, and `tone` is a choice of fourteen colors. 0120 said so in a report's first lines and left
the contract with no word for it: the set rested at the first color, and the plain badge was in no
variant. The way out it gave, `code.attributes`, drew no color at all. Read from an empty folder on
2026-12-15, four of Polaris's five components had such a prop.

Two faults stood behind it once the contract had the plain look at rest:

- What one option brings is a part of a new contract (0084), matched to the parts already found by
  place where two mounts have as many elements of a tag. A label for a screen reader that another
  option brings took the place of the icon the first option brought: the icon had no part.
- A part found by its classes was the first element that had them. Where a hidden label with the
  same classes came first, the part was the hidden label, and its words were not the prop's.

## Decision

1. **Where a prop that may be left out has no default and, left out, looks like none of its words, the
   contract has one more word for it, `none`, first and at rest.** It is mounted by leaving the prop out
   (`lacks` on code's prop). A contract that has `none` gives it back to code's prop each run, before
   the mounts are planned (`withNone` in core). Where an option of code's also looks like the prop left
   out (code wrote a default since), the option is the default and `none` stays a word. Where `none` is a word of the prop already, the report
   says it as 0120 did.
2. **What an earlier option brought is the same element in another option's mount only where they share
   a class**, or it has none.
3. **A part that is there in some mount and shows in none is not displayed where it is not there either**
   (0084 asked for a mount that shows it).
4. **Of several elements a selector's classes find with no place given, the part is the first displayed.**

## What it does not do

- Code is not written to: a default of `none` asks code to leave the prop out, which it already does.
- Its Figma label is `None`. A kit that calls the plain look `Default` maps it in `bindings.figma.values`.
