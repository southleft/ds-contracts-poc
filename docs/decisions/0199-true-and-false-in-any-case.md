# 0199. True and false in any case

- **Date:** 2026-12-13
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`"false" | "true"`. A variant property with the options True and False is a true/false prop. A kit that
writes them `true` and `false`, as most do, got an option prop of two words instead, and the component
written from it had `loading?: "false" | "true"`, which no person would write. Seen on ten sets of the
kit on 2026-12-13.

## What was decided

- The two options of such a property are known in any case: `True`, `true`, `TRUE`.
- They keep the case the set has. Nothing renames them, and an instance of the set is told the option
  as its set writes it.
- A contract that has such a prop as an option prop keeps it so: the tool does not change a prop's type
  by itself. Made again, it is true/false.
