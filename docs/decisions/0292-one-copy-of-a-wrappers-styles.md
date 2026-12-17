# 0292. One copy of the styles a wrapper adds for every mount

Date: 2026-12-16. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-16 ("Keep this going throughout the night"). The owner has
not read it. This record was written before any code for it.

## What was wrong

Every mount is put into the page with the setup file's wrapper around it (0053), one React root a
mount. Elastic's EUI names its provider there, and the provider adds the system's global styles as
style elements each time it is mounted: about a hundred. The Button's 339 mounts made a page of some
34,000 style elements, which took 27 seconds to put up, and every style the reader then asked of it
cost the browser that many more. The Button was blocked ("did not answer within 46.95 seconds")
though it renders 144 combinations in half a second; given ten minutes, the reading took 689 seconds.

## Decision

**A style element whose text is the same as one already in the page takes the place of that one: the
earlier copy is removed as each mount is put up** (`window.mount` in `render.ts`). Only the last copy
stays, so the page holds what one mount brings, and the cascade is what it was: a rule between two
copies was already overridden by the later one. A style element with no text of its own (one filled
by `insertRule`) and one that orders layers (`@layer`) or imports are left as they are.

## What it costs

A few lines in the page and a test of a wrapper that adds the same styles for every mount.
