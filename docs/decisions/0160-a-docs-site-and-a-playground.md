# 0160. A docs site and a playground

Date: 2026-12-13. The owner's decision, in his words: "I think we need documentation.
We probably need a docs site to go along with this, as well as a component contract
playground, so that way people could see the three surfaces and how they all work with
each other. We did something similar for the DS contracts POC repo, if you wanted to
reference that, but we would need the playground to be built to mimic the way that
we're building it in this new repo." How it is done, below, is the agent's call.

## What changes

Rule 6 said no playground and no site. Those two are now in. The rest of the rule
stands: no dashboard, MCP server, hosted worker, second emitter, image check or
benchmark.

## Decision

- **`site/`** is the documentation, made from the pages in `docs/` and the README. A
  page is written once: the site renders the Markdown that is in the repository and
  holds no second copy of it.
- **`playground/`** shows the three surfaces side by side: the React component, the
  contract, and the Figma component set. A change on any one is carried to the other
  two by this repository's own engine, imported from `packages/core`. It has no
  reader, merge or comparison of its own, and copies no code from the earlier
  attempt.
- **The Figma side is a stand-in**, and the page says so where it is seen. A web page
  cannot hold a Figma file. What it shows is what the tool's operations leave on
  `packages/core/test/sim.ts`, which encodes what we believe Figma does. It is never
  called proof.
- **Both are static pages** that run in the browser. No server, no account, no model,
  nothing sent anywhere.
- **Neither is part of the tool.** The CLI, core and the plugin import nothing from
  them, and rule 2's three packages stay three.

## The line cap

The cap counts `packages/*/src`, `packages/cli/bin` and `scripts/`, by name, and
neither folder is in it. They are not a place to put engine code that does not fit:
what the engine needs goes in the engine, under the cap. Each folder says its own
number of lines when it is built, so the owner can see the growth.

## On the web

The owner the same day: "Both the component doc site and playground could be hosted
either through Vercel or Cloudflare, whichever one you think is best." Cloudflare
Pages, the agent's call: both are static files, and the trailer and the earlier
attempt's playground are there already. One project holds both, the playground at
`/playground/`.

**The decision records are left out of the public site.** All of them carry working
notes, 28 quote the owner by an audit's count, and that audit named it as the owner's
to decide before the repository is public. One switch in the site's build puts them in.

## What is the owner's

Whether the decision records go on the site, and an address of its own for it.
