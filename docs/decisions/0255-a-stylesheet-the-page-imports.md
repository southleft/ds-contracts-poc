# 0255. A stylesheet the page imports

- **Date:** 2026-12-15
- **Decided by:** the agent, under the goal of 2026-12-12, during the evaluation of starting from both
- **Status:** decided

## What is wrong

`a-stylesheet-the-page-imports`. In Radix Themes, no component file imports a stylesheet. `badge.css` sits beside
`badge.tsx`, and the page's one stylesheet brings it in through `components/index.css`. A designer set the Badge's
side padding to `space-3`. The tool took `badge.css` as no component's own ("no file of the project imports it")
and wrote a `By hand` line. Above that line it listed every stylesheet of the system that uses `--space-2`: 21
files.

## What was decided

1. **`code.sheet` in the setup file says where a component's own stylesheet is, where its file imports none**:
   a path with `{file}` for the component's file without its extension, like `"{file}.css"`. It counts as
   imported by the component's file, and every other test of 0037 still holds for it (another file imports it,
   the file exports other things it may style, another file uses its classes).
2. Nothing is guessed: without the key, a stylesheet only the page imports stays no component's own, as before.

## What it does not do

It does not shorten the list of the other stylesheets that use a value. Each still gets a line where nothing
could be written in the component's own.
