# 0126: What the bundle could not build names the file it stopped at, and the key that puts it right

Date: 2026-12-13. The agent's call, under the goal set on 2026-12-12 ("both
directions, finished"), on the ninth real system, the first on Sass Modules.
Not read by the owner yet.

## What was seen

The ninth system's stylesheets are `.module.scss`, and seven of its older
files are JavaScript with Flow's types in them. Walked from the guide and
nothing else, the first `dsc generate` said, for the Badge:

    no contract is written for it: src/…/BpkBadge.tsx: No loader is configured
    for ".scss" files: src/…/BpkBadge.module.scss. Put that right and run dsc
    generate again.

Those are the bundler's words. Nothing in them says what puts it right, and
the guide had no word on Sass: `code.plugins` (0093) is the key, and it was
described for vanilla-extract and PostCSS only. With a script for Sass in
place the next run said:

    src/…/BpkBadge.tsx: Expected "}" but found "PropType"

The fault is at line 22 of another file, one the Badge imports two steps
away. The line named the component's file and no other.

## Decision

1. **A file the bundle cannot build is named, with its line**, where it is
   another file than the component's: `src/…/BpkBadge.tsx:
   src/bpk-react-utils/src/deprecated.js:22: Expected "}" but found
   "PropType"`.
2. **A file the bundle has no way to load says the key**: after the bundler's
   words, `If your build changes such files before a browser sees them (Sass,
   Less), name a script with its steps under code.plugins in dsc.config.json`.
3. **The guide gets a script for Sass**, beside the one for PostCSS, and a
   line on types written in `.js` files.

## What it does not do

The tool does not run Sass itself and gets no dependency: a project's own
compiler, at the project's own version, is the one that says what its
stylesheets mean. A change of a style is then a `By hand` line (0116), as for
PostCSS.

## How it is held

The CLI test that has a file with no loader holds the new words. A second
case there has a script that imports a file with a syntax error and holds the
file and the line.
