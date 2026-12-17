# 0173. A designer's change lands in code however code is styled

- **Date:** 2026-12-13
- **Decided by:** the agent, on the owner's word of that day ("address the limitations that we
  know that users are going to expect")
- **Status:** decided
- **Widens:** [0037](0037-a-token-swapped-by-trying.md) and
  [0088](0088-a-plain-value-changed-by-trying.md), whose trial it keeps

## What is wrong

`by-hand-outside-css-modules`. A designer changes a padding or a color in Figma. Sync puts it
into the contract, and into code only where the value stands in a CSS Module of the
component's own. Of eighteen real systems two are styled that way. With a plain stylesheet,
with utility classes (Tailwind and the like) and with styles in scripts (styled-components,
vanilla-extract, style objects) each change was a `By hand` line. That is the half of "both
directions" a user asks for first.

## What was decided

The way of deciding stays the one of 0037: change one place in memory, render the whole
component, and write only where the look is then exactly what was asked and nothing else
moved. What is new is where a place can be.

1. **A plain stylesheet** that the component's file imports, under the same test of whose it
   is: no other file of the project names its path. Its class names are the page's, so it is
   the component's own only where no other component's file has one of its classes as a word
   in a string.
2. **The component's own scripts**: its file, and a file that it alone imports
   (`Button.css.ts`, `button.styles.ts`). A place there is a value in a string, a template or
   a number, as a declaration (`padding: 12px` in a template) or as a property of an object
   (`paddingInline: "12px"`, `gap: 12`). A number stays a number.
3. **A class for a class**: a word in a string of those scripts that is a class of the page's
   stylesheets, whose rule sets the field. In its place comes, in this order: the same class
   with the value changed where it stands in its name (`p-[16px]`, `rounded-(--radius-md)`);
   a class that is there already with the same declarations and the wanted value; the same class with its
   number changed, where the rule has that number (`px-4`, `calc(var(--spacing) * 4)`); the
   form the setup file declares for a value of one's own (`code.classes`:
   `"{name}-[{value}]"`). All but the second can be classes the project's build has yet to make, so
   the trial is given the rule the build is expected to make.
4. **What the report says.** The line names the file, the line and both words:
   `src/button.tsx: now uses px-5 in place of px-4 (line 14)`. Where the class is one the
   build has to make, it adds: build the styles before the next run.
5. What passes no trial stays a `By hand` line, with the reason where there is one.

## What it does not do

- A value that comes from the project's own names in a script (`theme.space[3]`,
  `vars.color.brand`) is no place, and stays by hand. So does one that a library gives: a
  component that wraps another system's has nothing of its own to change.
- A file that a script under `code.plugins` builds itself is tried against the file on disk,
  so no trial there moves anything (0116).
- The engine knows no library by name. The form of a class for a value of one's own is
  declared, never guessed.
