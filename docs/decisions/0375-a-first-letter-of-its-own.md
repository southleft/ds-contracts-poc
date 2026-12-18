# 0375: A first letter of its own

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`a first letter in styles of its own, unseen`. Contentful's Forma 36 badge sets its words in lowercase and its first letter in capitals
(`::first-letter`). The reader never looked at `::first-letter`: the contract took `text-transform: lowercase`, the set read "children"
where the browser shows "Children", every picture passed (words in another font are held loosely), and no line said anything. A wrong
set that looked right.

## The decision

An element whose own words are laid out in a block box, whose first letter the browser gives another case, color, size, weight, style or
family than the rest, says so: the page tells it, core names it under "Not carried" (`its first letter has styles of its own`), and the
report says it in its first lines with the other things a set cannot show as code does. Figma has no word for a first letter apart, so
nothing is carried. Said in `read` in `render.ts`, beside the parts' other lines in `code-look.ts`, and in the lifted lines of `report.ts`.
