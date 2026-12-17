# 0074: A value the build puts in

Date: 2026-12-11. The agent's call, under the goal for a private beta ("Yes, code
first"), on the owner's word of the same day ("Please move forward with whatever
your recommendations are"). Not read by the owner yet.

## What was seen

The third rehearsal round read a system styled with styled-components (Zendesk
Garden's buttons, tags, loaders and notifications, their source in a new Vite
project). The first `generate` ended with
`Button could not be rendered: ReferenceError: PACKAGE_VERSION is not defined`.
The system's build puts the package's version in place of that name. Every
component of the system uses it, most of them while their file is loaded, so no
wrapper can set it first. Other projects have the same kind of name: `__DEV__`,
`process.env.SOMETHING`, `import.meta.env.DEV`.

## Decision

1. `code.define` in the setup file names such values: a table from the name, as
   the code writes it, to its value.

   ```json
   "define": { "PACKAGE_VERSION": "9.16.1", "__DEV__": false }
   ```

   The value is put in place of the name before the component is rendered, as
   the project's own build does. A name is a word or words joined by dots.
2. Where a component is not rendered because a name is not defined, the line
   says where to put it:
   `ReferenceError: PACKAGE_VERSION is not defined. If your build puts a value there, name it under code.define in dsc.config.json`.
3. `process.env.NODE_ENV` stays `"production"`, as before, unless the table says
   otherwise.

## Why not the others

- **Read the build's own setup (`vite.config.ts`, a rollup file).** That is a
  reader for each bundler, and running a project's setup file runs its code.
- **Guess a value.** A name that is not defined may be a mistake in the
  component. The tool does not make one up.

## What it does not do

It does not change how props are read: that goes through TypeScript, which never
needed the value.
