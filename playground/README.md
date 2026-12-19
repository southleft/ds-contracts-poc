# The playground

One page that shows a React component, its contract and its Figma set side by side. Change any
of the three, see how they stand, press Sync, and watch the other two follow. It is the
second of the two side surfaces in [0160](../docs/decisions/0160-a-docs-site-and-a-playground.md).

```bash
pnpm install
pnpm --filter @dsc/playground dev     # http://localhost:4173/playground/, built again on a change
pnpm --filter @dsc/playground build   # playground/dist, and the count of lines
pnpm --filter @dsc/playground test    # builds, then holds the page against the tool in Node (15 minutes)
pnpm --filter @dsc/playground board   # http://localhost:4173/board/, every state of the page as live frames
```

The build and the tests need Chrome on the machine (the build also takes Chromium or Edge;
for the tests `CHANNEL=msedge` names another one). The build runs the tool to make the state
the page starts from, so nothing measured is committed.

`dist/` is files only. It has to be served under a path that ends in a slash, such as
`/playground/`, and it asks for nothing outside that path, but for the header's links and the
search index of the docs site beside it (`../assets/search-index.js`). `esbuild.wasm` has to
be served as `application/wasm`. A first change loads about 6 MB (compressed); the page itself
is far less. The build fails where a file is over 25 MiB, or where one has a path of a home
folder, a source map, or the key of the Figma file in `fixtures/ui/dsc.config.json` in it.

## The page

On the left is the library: twenty components in four levels, atoms to patterns. The rest is
the one that is chosen, from the top: what it is and what it is made of, its props, two
stages, the three texts, and one bar.

- The React stage has the component itself, mounted with React. It can be pressed and typed
  in, and a press that changes a prop changes it on the page. "Every variant" shows all the
  set has, in the set's order.
- The Figma stage has the component set as a canvas shows one: the dashed frame, the name, a
  column or a row for each property, and the selected variant with its size. It can be dragged
  and zoomed, and a variant that is picked there is the one React shows.
- Under them, the code, the contract and the set as text, each with a few changes to try.
- The bar says how the three stand and the one thing to do next (`src/page/standing.ts`).
  Under it is the tool's own report, whole.

A component made of others holds each of them as an instance of its set (0167). A change to
the stylesheet of the one it holds is that one's own: the one made of it still agrees, and its
bar offers to open the other, where it is synced. The instance in its set follows from then on.
The library marks all that is made of a changed component, and each is read again when a
person comes to it.

A color has one job. Blue can be pressed, amber was changed or differs, green agrees or was
written by sync, violet is the set's. A word always goes with it. The colors, the type, the
fonts and the header are the docs site's: `src/shared` holds its files, byte for byte
(`site/assets/tokens.css`, `header.css`, `header.js` and `site/header.mjs`). Change them
there, and copy them here.

The controls are the browser's own, styled here (`src/page/Controls.tsx`, `styles.css`); there
is no component library. Chrome and Edge let a page style the open list of a `<select>` too;
elsewhere the list is the system's. The icons are Phosphor's, one import for each.

Each situation has an address: `#badge/padding` is a change, `#badge/padding/synced` the sync
after it, and `#badge/conflict/figma` a conflict settled for Figma (`/code` and `/contract`
too). `#button` is a component. Some are reached by their address alone: `#badge/mistake`,
`#badge/comma` and `#badge/shadow`.

## What runs

There is no engine here. The page runs `run`, `report` and `loadConfig` from `packages/cli/src`,
and what they call, as they are. The files in `src/node` stand in for what those take from Node:

- `fs.ts`, `path.ts`, `rest.ts`, `process.ts`: a disk in memory.
- `esbuild.ts`: esbuild's own build for browsers, with the disk for its files.
- `typescript.ts`: the TypeScript compiler, with the disk for its files.
- `child_process.ts`: the tool starts a browser and talks to it. Here the browser is this page:
  `src/frame/browser.ts` answers the few messages the reader sends, with a frame for each page.

The tool runs in a worker (`worker.ts`). Each request carries the files and the set, and the
answer brings them back changed. `standin.ts` is Figma: the simulator from
`packages/core/test/sim.ts`, which holds what we believe Figma does.

`src/page` is the page. It decides nothing about what differs: the bar's words come from the
engine's decisions and its report. What it works out for itself is which lines and variants are
new, for the colors (`marks.ts`), and which rows of the contract to show (`facts.ts`).

## The gallery

The build also makes the docs site's Components page (0400): `galleryState` in `build.mjs` copies
`starter/`, syncs each contract with the stand-in and keeps the sets it drew, and `src/gallery`
shows each component live beside its set. A component that does not agree ends the build.

## What is not the same as the tool

- Figma is a stand-in. `src/page/Layer.tsx` draws its layers with the browser's boxes.
- The component is rendered in the visitor's browser, at its zoom and pixel ratio. The tests
  hold that Chrome gives the same reports as the tool. Safari and Firefox are not tested.
- A page cannot force a state on an element. `src/frame/force.ts` rewrites the rules that name
  one to take an attribute too.
- There is no git, so the check for a stylesheet that is older than its scripts (0073) says
  nothing, and no bridge: the plugin is never reached. The stand-in link in `src/standin.ts`
  answers what the plugin would: a read, a write to a set, and a variable's new value (0161).
  Every layer bound to that variable then shows the new value, as in Figma.
- `src/tokens.css` can be changed: a token's value goes to Figma's variable on sync. A
  variable's value cannot be changed in the set.
- A text prop that only an inner component shows is kept in code (0167), so Figma has no
  property for it: a Person inside Comment shows its Avatar's own placeholder, "Initials", in
  the set. That is the tool's, and not the page's.

## The library

Button, Badge, Alert and Toast are `fixtures/ui`'s. The other sixteen are the starter's, in `starter/src` (0400), in
CSS Modules, on the fixture's tokens. The build puts both in one folder, as a person would
have them, and runs `generate`, `sync --apply` and `status` for each. To add one:

1. Write `starter/src/Name/Name.tsx` and `Name.module.css`, and its contract (`dsc generate` in `starter/`). It can import others
   (`../Button/Button`), and the page reads from those lines what it is made of.
2. Give it a line in `src/page/library.ts`: its level, what it is, the words it starts with.
3. Give it changes to try, as below.

The tool does not remove an option that another component still uses. So nothing in the library
uses Badge's `warning` or Button's `ghost`, which two of the changes to try delete.

## A new change to try

Add it to `src/page/tries.ts`, with a slug for its address. `to` is the short word on the
right of its button. Keep three buttons to a pane at most, so the rows still line up. A slug
that is in use is linked to from the docs, so it stays. Sync swaps a token for another only in
the component's own stylesheet, and not where a part's stylesheet has the old token too. The tests press every button in that list and hold the report,
the files and the set against the tool's, so a new one needs no test of its own.
