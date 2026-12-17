# 0283. A text or an element is content

Date: 2026-12-16. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-16 ("Keep this going throughout the night"). The owner has
not read it. This record was written before any code for it.

## What was wrong

Gestalt's BannerSlim takes its words as `message: string | ReactElement`. 0068 reads a prop
as content where it takes a text, a number and true/false alike (React's own node). This one
takes no number, so it was "content other than children", not carried and never given. The
component renders by cloning its message where it is not a text, so with none it stopped:
"The argument must be a React element, but you passed undefined", and no contract was
written. A label or a title that takes words or an element is common.

## Decision

**A prop that takes a text, and otherwise only React elements, is content**: a text prop,
shown with a sample text (`classify` in `read-props.ts`). An element is told by the
properties `type` and `props` on its type. Anything else that takes a text beside other
things stays "content other than children".

## What it costs

Two lines in `classify` and a row in a test.
