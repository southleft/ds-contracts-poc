# 0062. `dsc init` writes a first setup file

Date: 2026-12-10. The agent's call, under the owner's word of 2026-12-09 ("Yes, go
on, carry on"). The owner has not read it. It is listed in `docs/design.md` under
"Calls the owner has not confirmed". This record was written before any code for it;
what it cost and what was tried by hand were added the same day.

## What was wrong

`init` is one of the five commands (rule 2), and the only one not built. It was
planned for Stage 4, which ended without it. Until now a person starts by copying
`fixtures/ui/dsc.config.json` and changing it. For the first real system the agent
did that too, and found two of its keys only by reading the tool's code.

## Decision

**`dsc init <where the components are>` writes `dsc.config.json` in the folder it is
run in, and says what the file leaves to a person.**

1. **One thing is declared: where the components are,** as the patterns the setup
   file has under `code.components` (`dsc init "src/*/*.tsx"`). With none given,
   nothing is written, and the command says what it needs.
2. **Nothing is guessed from the project.** The tool does not look for components,
   stylesheets or a Figma file. The rest of the file is the same first values for
   every system, the ones the fixtures use: contracts in `contracts`, the project's
   `tsconfig.json`, `disabled` as the disabled prop, no stylesheet, no Figma file,
   the page "DS Contracts", sentence case, the state property "State" with "Default".
3. **`idPrefix` is the folder's name,** in lower case with `-` for anything that is
   no letter or digit. It is a first value the command prints; a person changes it
   before the first contract is written.
4. **It writes over nothing.** Where a `dsc.config.json` is there, the command ends
   and says so.
5. **What it wrote is read back by the reader every command uses,** so `init` never
   leaves a file the tool refuses.
6. **It says what the file does not say yet,** one line each: how many files the
   patterns find now; that no stylesheet is named; that no wrapper is named (a system
   that sets its tokens on a theme reads wrong without one, and nothing else says
   so); that no Figma file is named; and that there is no `tsconfig.json`, where
   there is none. Then the next command.

It ends with code 0 when the file is written, and 2 when it is not.

## Why this, and not the others

- **Find the components and the stylesheets by looking.** That is a guess about a
  project the tool has not been told about. The first real system keeps props files
  and an index beside its components; a guess would have taken them for components.
- **Ask questions in the terminal.** A second way in, which a script or a test cannot
  use, and more code than the budget has left.
- **A flag for every key.** The file is plain JSON and a person can read it. One
  thing has no first value that could be right, and that one is asked for.

## What it does not do

- It names no stylesheet, wrapper, width or Figma file, and does not check that the
  patterns find components rather than other files.
- It makes no `contracts` folder: `dsc generate` does when it writes the first one.
- It does not import or run this project's plugin in Figma. That stays by hand.

## What it cost

22 lines of source (10,230 to 10,252), in `packages/cli/src/cli.ts`: one function and
two lines of the usage text. Two tests, written first and seen to fail: one writes
the file in a folder of its own, pins every line the command prints and the file it
wrote, and has `dsc generate` write a contract on it; the other holds that it writes
over nothing, writes nothing without a pattern, says where there is no
`tsconfig.json`, and counts no file where the patterns find none.

## Tried by hand

2026-12-10, on a copy of the first real system's source with a `tsconfig.json` and
nothing else. `dsc init "src/components/*.tsx"` wrote the file and found 110 files
(the system's props files and its index among them: `init` counts files, not
components). `dsc generate src/components/kbd.tsx` then wrote a contract in 6
seconds. With no stylesheet and no wrapper named, its report says the Kbd's nine
sizes look the same: what the two lines `init` prints about them are there for.

Found on the way: where `src` is a link to a folder, the patterns find no file. The
search for components does not follow a link. Named in the design under the limits
the tool does not report.

## Not checked anywhere yet

- A person who has not used the tool starting from `init`. The agent knew every key.
- A folder whose name gives no letter or digit (the prefix is then `ds`): no test.
- Windows paths.
