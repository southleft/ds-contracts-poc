# 0313: The reader takes nothing from the web

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

Semantic UI's stylesheet begins with `@import url(https://fonts.googleapis.com/css?family=Lato…)`. The bundle leaves such an
address as it is, and the reader's page fetched it: Lato came in sometimes before the page was read and sometimes after, and
the report said at once that the machine lacks Lato. The same Button, with nothing changed, read 51 and then 54 of 120
variants as looking different. A run's answer depended on the network and its timing: no longer the same input, same bytes out.

## The decision

The reader's page is offline (`Network.emulateNetworkConditions` with `offline: true`, as the page is made): every request to
the network fails, and what is in the bundle (`data:` addresses) is read as before. A list of blocked addresses was tried
first and was wrong: Chrome matches it anywhere in an address, and an SVG picture's `data:` address has `http://www.w3.org` in it. What a stylesheet
takes from the web is not there in any run, and a font from the web is missing every time, which the first line of the report
says, as for any font the machine lacks: install it, or import it from a package the project has.

## Costs

Two calls in `renderJob` in `render.ts`, and a test.
