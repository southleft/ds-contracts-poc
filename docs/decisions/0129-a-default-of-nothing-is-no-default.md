# 0129: A default of nothing is no default

Date: 2026-12-13. The agent's call, under the goal set on 2026-12-12 ("both
directions, finished"), on the ninth real system. Not read by the owner yet.

## What was seen

The ninth system's Checkbox writes `valid = null` among its parameters: left
out, the box is neither valid nor invalid, and `valid={false}` draws it red.
The reader took the written `null` for a default it could not read, mounted
the prop as `false` at rest, and the set's first variant, the one a designer
drags out, was the error look.

## Decision

**A true/false prop whose written default is `null` or `undefined` has no
default written.** It is read as 0121 reads one: left out of a mount where it
is at rest, and given as `true` where it is on.

## What it does not do

Such a prop has three looks where `false` is another look than left out. The
contract has two: the look with `false` given is not read, not drawn and not
said. It is in the list of known limits.

## How it is held

A reader test: `open = null` on a true/false prop reads as `false`, left out
at rest.
