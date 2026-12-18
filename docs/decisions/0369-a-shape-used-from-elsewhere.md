# 0369: A shape used from elsewhere

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`a use whose shape is outside the drawing`. Salesforce's SLDS draws each icon as `<svg><use href="/assets/icons/utility-sprite/svg/symbols.svg#info"/></svg>`:
the shape is a symbol in a sprite file the app serves. The reader copied the `use` as it was. Figma's import cannot follow an address,
the reader's page could not either (0313), and nothing said so: the contract's drawing held an address to nowhere.

## The decision

Before anything is read or pictured, each `use` in a mount whose shape stands outside its own drawing is replaced in the page by that
shape: a nested `svg` with the symbol's view and its children, at the `use`'s place and size (in user units, as 0365 says them). The shape
is found in the page, or in a sprite file the project serves (`code.serve`, 0368). A sprite file that is not served is named by 0367's
line, and its `use` is left. The browser draws the replaced shape as it drew the `use`, so the look and the pictures are the drawing.
