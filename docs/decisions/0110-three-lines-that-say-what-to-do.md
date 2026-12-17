# 0110: Three lines that say what to do, and no contract for a component that took too long

Date: 2026-12-12. The agent's call, under the goal set on 2026-12-12 ("both
directions, finished"), on the seventh real system walked from a clean folder
with the beta guide alone. Not read by the owner yet.

## What was seen

Walking the guide as a person new to the tool would, the first component took
four tries and about ten minutes before a contract with a look was written.
Three times the tool stopped with a line that was true and said nothing to do:

1. `props.__size and props.size have the same Figma label: "Size"`. The
   component declares an inner prop beside its own. Nothing said that a prop can
   be named under `code.attributes`.
2. `the browser ... did not answer within 152.3 seconds`. The component had
   2,446 mounts to read, because it has many props. Nothing said the number, or
   that cutting props is the way out. And the contract was written all the same,
   with no look, no state and no reach: a contract is never made again, so the
   person had to find and delete it and its copy in `contracts/.base/`.
3. Nothing at all about the stylesheets. The project runs them through PostCSS
   (a `rem()` function, mixins for hover). Read as written, the browser dropped
   those lines without a word: the look came back plausible, and the hover
   state was gone.

## The decision

1. Two props under one Figma label: the line ends with `Name one of the two
   under code.attributes in the setup file, or give it a label of its own in its
   contract`.
2. A component the browser did not finish in time, with more than a hundred
   mounts: the line gives the number and says `name the props Figma need not
   have under code.attributes in the setup file`. Such a component is its own
   fault, as one that does not render is (0075): `dsc generate` writes no
   contract for it, also where it is the second reading of a run that did not
   come back, and the line ends with the component's props that have options
   (with how many) and its true/false props, to pick from: with no contract
   written, nothing else lists them.
3. `dsc init` in a folder with a PostCSS setup file (`postcss.config.*`,
   `.postcssrc*`) says so under `code.plugins`: stylesheets are read as they are
   written until a built stylesheet is named under `code.styles` or a script
   under `code.plugins` runs PostCSS. The guide gives that script, twelve lines.

## What it does not do

The tool still does not run PostCSS itself, and a project that has no setup
file of that name (PostCSS set up inside another tool's file) gets no line. Two
slow components in a row are still taken for the browser's own trouble.
