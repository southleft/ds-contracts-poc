# 0253. True, false or a word

- **Date:** 2026-12-15
- **Decided by:** the agent, under the goal of 2026-12-12, during the evaluation of starting from both
- **Status:** decided

## What is wrong

`true-false-or-a-word`. Radix's Checkbox takes `checked?: boolean | "indeterminate"`, and the kit's Checkbox set has
a property `status` with the options unchecked, checked and indeterminate. The reader called the prop "an object or
mixed type" and left it out, so the contract had no prop to pair with `status`, and the look of a checked box was
never read. The type is common: a check box of three states, `aria-pressed` with "mixed", a panel that is open,
closed or "auto".

## What was decided

1. **A prop typed as true, false and one or more words is a choice of `false`, `true` and the words**, in that
   order (`classify` in `read-props.ts`). The code prop says `switched`.
2. A mount gives such a prop's `true` and `false` as true and false, and its words as words (`mount` in
   `code-look.ts`). A default written as `true` or `false` is the option of that name.
3. A person pairs the options with Figma's own names in `bindings.figma.values`, as for any choice.

## What it does not do

A type with true, false and text of any kind (`boolean | string`) stays content (0068), or not carried.
