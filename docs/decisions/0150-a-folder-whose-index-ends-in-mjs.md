# 0150. A folder whose index ends in `.mjs`

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it.

**Status: decided and built, and not in `main`.** The source is at its cap of
11,000 lines, and this is 1 line. It is on the branch
`a-folder-whose-index-ends-in-mjs`; taking it into `main` needs the owner's
word on the cap. This record was written before any code for it.

**In `main` since 2026-12-13.** The owner raised the line cap to 11,125 that day
("Yes, 11,125"), and this went in with the fourteen others that waited, on top of
`main`: `pnpm test` 768 of 768 with all of them.

## What was seen

The fifteenth system (2026-12-13) is a project on Panda CSS 1.12 with Park UI's
components. Panda writes a folder of generated scripts into the project,
`styled-system`, and a component imports from its folders: `styled-system/jsx`,
`styled-system/recipes`. By default those scripts end in `.mjs`, so the folder
`styled-system/jsx` holds `index.mjs` and nothing else to load.

The reader's bundle looks in a folder for an index that ends in `.tsx`, `.ts`,
`.jsx`, `.js`, `.css` or `.json`, which is its bundler's own list. Vite, which
such a project is built with, looks for `.mjs` first. So the project builds
and runs, and `dsc generate` writes no contract for any component:

    no contract is written for it: src/components/ui/button.tsx:
    src/components/ui/absolute-center.tsx:3: Could not resolve
    "styled-system/jsx". Put that right and run dsc generate again.

Nothing is wrong in the project, the line names a file that is there, and the
guide has no word for it. A person can get past it only by knowing that Panda
can be told to write `.js` (`outExtension: "js"` in its setup file) and
guessing that this is what the tool wants. The walk went on that way.

## Decision

**The reader's bundle looks for a folder's index, and for an import with no
ending, also as `.mjs` and `.mts`, after the endings it has now.** A file a
project's own build finds is found by the tool. The order keeps every import
that resolves today where it is.

## What it does not do

- `.cjs` and `.cts` are not looked for: no bundler for the browser looks for
  them in a folder.
- An import a project's build resolves by a setting of its own (an alias in a
  Vite setup file that the tsconfig does not have) is still not found. The
  line names it, and `code.plugins` is the place for it.

## What it does to a contract that exists

Nothing: a component that did not bundle had no contract.

## What was seen with it

- **1 line:** the endings the bundle looks for, in `bundle` in `render.ts`:
  the bundler's own list, then `.mjs` and `.mts`. Source is 11,001 with it.
- **One test,** which fails without the line with the same words the walk
  met (`Could not resolve "../made"`): a component that imports a folder
  whose index is `index.mjs`, with its types beside it.
- **On the fifteenth system's folder,** with Panda writing its own `.mjs`
  files again: the packed CLI (`main`'s code) stops at `Could not resolve
  "styled-system/jsx"` for all five components, and the build with the line
  reads all five. The folder was put back after.
- **Checks.** Typecheck clean. With the thirteen parked fixes before it
  (`fourteen-parked`, 11,118 lines): `pnpm test` 765 of 765. Status in the
  older folders was not run again for it: the order of the endings keeps
  every import that resolves today where it is, so only an import that failed
  can change.
