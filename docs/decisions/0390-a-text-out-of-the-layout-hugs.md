# 0390: A text out of the layout hugs

**Status:** decided by the agent on 2026-12-18, under the owner's standing word to make the calls.

## What was wrong

`a text read as fixed`. Kaizen's check box stands its icon out of the layout in a box of 24 pixels. The plugin wrote the text to take its
own size, and Figma then answers "fixed" for its width and height: Figma gives a layer out of an auto layout no hug in `layoutSizing`, while
the text's `textAutoResize` says it hugs. Every sync read 20px against code's "hug", wrote "hug" again, and differed again.

## The decision

A text out of the layout is read by how it takes its own size (`sizedAs` in the plugin's `look.ts`), as a hidden layer already was. Frames
out of the layout are not changed: nothing was seen of them.
