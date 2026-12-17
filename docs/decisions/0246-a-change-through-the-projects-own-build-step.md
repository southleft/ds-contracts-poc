# 0246. A change is written through the project's own build step

- **Date:** 2026-12-14
- **Decided by:** the agent, on the owner's word of 2026-12-13 ("address the limitations that we
  know that users are going to expect")
- **Status:** decided
- **Widens:** [0093](0093-a-build-step-of-the-projects-own.md), [0088](0088-a-plain-value-changed-by-trying.md), [0241](0241-a-line-for-one-variant.md)

## What is wrong

`a-trial-no-one-sees`. A project that writes its styles in Sass or Less, or runs its stylesheets through PostCSS, gives the tool a script
(`code.plugins`) that does its build step. That script reads the file from the disk. A trial has its text in memory, so the script
never saw it: every trial changed nothing, and every change of a style came back as a `By hand` line. And a stylesheet was known
by the ending `.css` alone, so one in Sass was not even looked at. These are two of the most common ways a design system is styled.

## What was decided

1. **The project's step is given the trial.** For the length of one trial the changed text stands in a file beside the real one, under a
   name of its own (`.dsc-trial-1-Button.module.scss`), and the project's step is handed that file. Beside it, because a stylesheet
   names others by their way from it (`@use "../mixins"`). It is removed as soon as the step has read it.
2. **A stylesheet is one by any of its endings**: `.css`, `.scss`, `.less`, `.pcss`. The same rules say whether it is the component's alone;
   a path in `@use`, `@forward` and `@import` counts without its ending too.
3. **Nested rules are read as Sass means them**: `&--primary` in `.button` is `.button--primary`. A line comment is a comment. A
   new line goes after an `@include` of the rule, since what a mixin says there would speak over it.
4. The proof is the same. A value that is a Sass variable (`$brand`) becomes the value or the token that was asked for, in that one
   place. The variable itself is never changed: others use it.

## What it does not do

- The indented form of Sass (`.sass`) is left by hand.
- A plain stylesheet in Sass that makes class names of its own (`.m-#{$size}`) is taken for not the component's alone: who uses them cannot be told.
- A run that is stopped by force in the middle of a trial can leave one such file.
