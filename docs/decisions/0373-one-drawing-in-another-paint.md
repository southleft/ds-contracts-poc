# 0373: One drawing in another paint

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`a drawing whose paint an option changes, read as two`. The Salesforce system's scoped note shows one icon, from a sprite, whose `fill`
its classes give: gray, and white on the dark theme, where one class is taken off. A drawing's markup holds the paint its styles give
(0291), so the two options' markups differ, and 0084 took another markup for another element: the new contract had two parts, each with a
selector the light theme's icon matched, and the set showed two icons side by side in two of its three variants.

## The decision

An element of another option, at the place of a drawing of the rest and sharing a class with it, whose shapes are that drawing's with
another paint (`fill`, `stroke`, a stop's color and their opacities), is that drawing: one part, which shows the other markup in that
combination (0139). Another shape stays another element, as before. Said in `alike` in `mergeFlip` in `code-look.ts`.
