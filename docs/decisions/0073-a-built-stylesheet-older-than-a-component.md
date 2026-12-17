# 0073: A built stylesheet that is older than a component

Date: 2026-12-11. The agent's call, under the goal for a private beta ("Yes, code
first"), on the owner's word of the same day ("Please move forward with whatever
your recommendations are"). Not read by the owner yet.

## What was seen

In the second rehearsal round (shadcn/ui on Vite and Tailwind) a class was changed
in a component, `px-2` to `px-5`, and no build was run. The built stylesheet had no
style for the new class, so the dry run said `code has "0px"`, and `sync --apply`
would have written that to the contract and to Figma. It was the first thing on
that round's list of what is broken, and the one that writes something wrong.
[0071](0071-a-stylesheet-named-by-a-pattern.md) left it to the guide: "build first".

## Decision

1. A stylesheet under `code.styles` that git passes over (it is named by a
   `.gitignore`), in a project whose folder git does not pass over, is one a build
   made. Nothing else is taken for built.
2. Where a file of a component's bundle (the component's own file and the scripts
   of the project it imports, not `node_modules`) was changed after such a
   stylesheet was made, the look of that component is not read. Its report says,
   under "Needs attention":
   `How it looks in code was not read: dist/assets/index-CzBF3V-4.css was made before src/components/ui/badge.tsx was last changed. Build the stylesheet again.`
   Nothing is written for the look, and the command ends with code 1, as for any
   look that was not read.
3. A file the run itself wrote (a prop the React writer changed) is not held
   against the stylesheet in that run. The next run says it.

## Why not the others

- **Take a stylesheet named by a pattern for built.** A pattern can name source
  stylesheets (`src/*/*.css`), and a component saved after its stylesheet would be
  held up for good: there is nothing to build.
- **A key in the setup file (`code.built`).** One more thing to know, for a fact
  the project's `.gitignore` states already.
- **Have the tool run the build.** As in 0071: it reads what is there.
- **Only a line, and read on.** The dry run would still show "0px", and `--apply`
  would still write it.

## What it does not do

- Without git, outside a repository, or with the built stylesheet committed,
  nothing is noticed, as before.
- A change that needs no build (a comment) is held up the same way: the tool does
  not know what a build would change. A build takes it away.
- It does not see a source the bundle does not hold: a stylesheet the build reads
  (`src/index.css`), or a setup file of the build.
