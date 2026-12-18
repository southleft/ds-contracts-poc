# 0368: Files the project serves

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

0367 names a file a script asks for as it runs and the reader's page cannot give. A team that uses such a component serves those files
from its app: Grafana's icons are in the package (`@grafana/ui/dist/public/img/icons`) and its app serves them under
`public/build/img/icons/`. Named and not carried, the switch had no knob and the alert no icon in the look, and so in the set.

## The decision

`code.serve` in the setup file is a table from the start of an address to a folder of the project. Where a component's scripts asked for
an address with such a start and the file is there, the component is read once more, and this time the page gives its scripts that
file (`fetch` and `XMLHttpRequest` get its bytes). Only what is still not given is said by 0367's line. Nothing is taken from the web:
the files are the project's own. Declared, never guessed: the tool names no address itself.
