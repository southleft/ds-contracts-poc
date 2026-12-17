# 0093: A build step of the project's own

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), before a sixth way of styling is read from a clean start. Not read by
the owner yet.

## What was seen

The reader bundles a component with what it imports: scripts, CSS, CSS Modules,
pictures, fonts. A system whose styles are made by a compiler of its own is not
read at all. A probe outside the repo, one component styled in a `.css.ts` file
that its compiler turns into a stylesheet, gave:

    Pill: no contract is written for it: Pill could not be rendered: Error: Styles
    were unable to be assigned to a file.

A stylesheet in Sass gives `No loader is configured for ".scss" files`. A
stylesheet a build made can be named under `code.styles` (0073), but that does
not help where the script imports the source: the class names come from the
compiler.

The tool cannot know a project's compilers, and the engine names none.

## Decision

**The setup file names the project's own build steps**, under `code.plugins`:

```json
"plugins": "dsc.plugins.mjs"
```

- It is a script in the setup file's folder. What it exports as its default is a
  list of plugins for the reader's bundler (esbuild), the ones the project's
  build uses for its styles.
- They run before the tool's own steps, so a file they take is theirs.
- What they make is read as any other style is: on the page, in a browser.
- The script is the project's and runs as the person who runs `dsc`, as a build's
  own configuration does. The tool already runs the project's components.
- A script that is not there stops the run as any fault in the setup file does. One
  that cannot be loaded, or exports no list, is said by name and no look is read.

The tool names no plugin itself and brings none.

## What it does not do

- Sync writes a style into code only in a CSS Module (0037, 0088). A style made by
  such a step is a `By hand` line.
- A new component (0039) still gets a CSS Module.
- What a plugin gives is taken as it is. One that gives other bytes on the next
  run makes the next run read another look.
