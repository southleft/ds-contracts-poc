# 0222. The browser's own focus ring

- **Date:** 2026-12-14
- **Decided by:** the agent, on the owner's word that coverage is to be total
- **Status:** decided

## What is wrong

`focus-ring-of-the-browser`. A component that says nothing about its outline in focus gets the
browser's own (`outline: auto`). Each browser draws another one, so the tool has never taken it
for the component's look. But no line said so, and the pictures held the set against it: sets
that were right looked different.

Two more faults of the pictures were found beside it. A component that stood at a part of a
pixel on the page, because the one before it had a height like 62.6px, was smeared over two
rows of pixels and its thin rings counted as missing (Mantine's check box, 76 of 360). And
`outline: auto` is drawn in two colors on a Mac.

## What was decided

1. Under "Not carried": `the browser draws its own focus ring around it (outline: auto), which
   is not the component's`. Once a part.
2. The pictures are taken without that ring.
3. Each component is photographed from a whole pixel.
