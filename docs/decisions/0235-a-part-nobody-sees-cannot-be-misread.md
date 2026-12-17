# 0235. What cannot be read of a part that is not displayed is not reported

- **Date:** 2026-12-14
- **Decided by:** the agent
- **Status:** decided

## What is wrong

A check box, a radio button and a switch mostly hide the browser's own field and draw one of their own. The
hidden field reads `display: none`, and the report then still said of it `24 values of the look (code: it is
placed against an element further up, not the one it is in)`. In seven of the eighteen beta folders a
report had lines about a part that is not displayed. They ask a person to look into what nobody sees.

## What was decided

Where every side that was read does not display a part in a combination, a value of that part that can't be
compared there is not counted and not listed. Values that can be compared are counted as before, a
difference in them is still a difference, and where one side shows the part nothing changes.

## What it does not do

It writes nothing else into a contract or into Figma, and it hides no part that one option shows: there the
part is displayed, and what can't be read of it is said.
