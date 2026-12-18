# 0367: What a script asks for

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`a file a script fetches as it runs`. Grafana's `Icon` asks for its SVG from the app's server (`public/build/img/icons/…`) as the
component mounts. The reader's page is no server and takes nothing from the web (0313): the request fails, the switch reads with no
knob and the alert with no icon, and the contracts say "all in agreement". No line said anything was missing.

## The decision

A gap gets a name first (rule 5). The reader's page notes every address a script asks for with `fetch` or `XMLHttpRequest` (not a
`data:` or `blob:` one), and the report says so in its first lines: the component, how many files, the first of them, and that what
they bring is in neither its look nor its set. Serving such files from the project is not done here.
