# 0087: The run that draws a new set says to look at it

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), part A: a set that does not look like the component says so in the
first lines of its report. Not read by the owner yet.

## What was seen

A set drawn from code ends its run with "0 differ". Of 31 sets drawn from four
real systems, eight did not look like the component at "0 differ", and three
still do not. What was wrong stood in the report each time, far down, under
"Can't compare" and "Not carried": a mark made by turning a box
(`transform is not carried`), an icon placed against a box further up, a corner
that is half of a box that is not square. "0 differ" counts what both sides can
say. A person who reads the first lines and the count takes the set for right.

The tool cannot tell which of those lines change the picture: a kerning setting
that is not carried changes nothing a person sees, and a turn does.

## Decision

**Where a run makes a new component set, the report says so under "Written",
right after the line for the set**, with the two counts it has:

    Look at it beside the component: 170 values could not be compared and 12 things are not carried (both listed below). "0 differ" does not count them.

It is one line, for the run that draws the set and no later one, and it is left
out where both counts are nothing. It changes no count and no exit code.

## What it does not do

- It does not say which lines change the picture, or that any does.
- A later run that draws more variants of a set that exists does not say it again.
