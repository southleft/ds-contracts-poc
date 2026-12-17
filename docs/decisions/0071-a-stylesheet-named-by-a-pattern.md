# 0071: A stylesheet named by a pattern

Date: 2026-12-11. The agent's call, under the goal for a private beta ("Yes, code
first"), on the owner's word of the same day ("Please move forward with whatever
your recommendations are"). Not read by the owner yet.

## What was seen

A new project made with Vite, Tailwind and shadcn/ui, which the tool had never
read, was walked through the beta guide. Its components get their look from one
built stylesheet, and the build names it after its bytes:
`dist/assets/index-Cz34osGf.css`. After one change of a class and one build the
file was `index-Dz5PNMYk.css`, and every command ended with `Could not resolve
"./dist/assets/index-Cz34osGf.css"`. The setup file had to be changed by hand
after every build, which is once for each lap of the loop.

## Decision

1. A name under `code.styles` with a `*` in it is a pattern, read as the patterns
   under `code.components` are: `*` inside one folder, `**` at any depth. It stands
   for the files it finds, sorted by name.
2. A pattern that finds no file ends the command, with the pattern in the line.
3. A name without a `*` is a file, as before, also in a folder whose name starts
   with a dot. A pattern does not look into such folders or into `node_modules`,
   as `code.components` does not.

## Why not the others

- **Have the tool run the build.** The tool does not know a project's build and
  should not run one: it reads what is there.
- **Read the source stylesheet (`@import "tailwindcss"`).** That is a second way to
  read styles, and it puts a framework's name into the engine.

## What it does not do

It does not tell a stale stylesheet from a fresh one. A class changed in a
component and no build after it reads as the style being gone: the dry run says
"code has 0px". The guide says to build first.
