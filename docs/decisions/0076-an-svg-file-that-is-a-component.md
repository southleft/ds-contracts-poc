# 0076: An .svg file that is a component

Date: 2026-12-11. The agent's call, under the goal for a private beta ("Yes, code
first"), on the owner's word of the same day ("Please move forward with whatever
your recommendations are"). Not read by the owner yet.

## What was seen

In the third rehearsal round the Anchor of a system styled with styled-components
shows an icon where it leads out of the site:
`import NewWindowIcon from '@zendeskgarden/svg-icons/src/12/new-window-stroke.svg'`,
used as `<NewWindowIcon />`. The system's build makes a component of every `.svg`
file a script imports (svgr). The reader takes such a file for a picture's
address, as a bundler without that step does, and 16 of the Anchor's 32 mounts
ended with `Failed to execute 'createElement' on 'Document': The tag name provided
('data:image/svg+xml,<svg ...') is not a valid name`. Four of the first eight
components looked at in that system have such an import.

## Decision

1. `"svg": "component"` under `code` in the setup file says that an `.svg` file
   a script imports is a component: the file's `<svg>` element, taking the props
   it is given. It is the default export and the export `ReactComponent`. Left
   out, such a file is its address, as before.
2. An import that ends in `?react` (`./x.svg?react`) is a component with or
   without the key: the code says so itself.
3. An `.svg` a stylesheet names stays a picture either way.
4. Where a mount fails because an address was used as an element, the line says
   so in place of the browser's words:
   `an .svg file is used as a component. If your build makes components of them, say "svg": "component" under code in dsc.config.json`.

## Why not the others

- **Tell from the importing file whether the name is used as an element.** It is
  not always used there: an icon is handed on as a prop and drawn in another
  file.
- **Run the project's own bundler.** As in 0071 and 0074.

## What it does not do

It does not run svgr or its plugins: no title is added, no id is made unique, no
color is replaced. The element is the file's own.
