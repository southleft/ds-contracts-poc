# 0299. What two options bring together

Date: 2026-12-16. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-16 ("Keep this going throughout the night"). The owner has
not read it. This record was written before any code for it.

## What was wrong

Elastic's EUI Callout shows an icon for its color, and its small size another one, each with a class its
style compiler made for that color and size. A new contract got a part for what one other option brings
(0084): the icon of each color at the resting size and the icon of the resting color at the small size.
The small icon of the other three colors had a class no part has, so no part found it: the set drew no
icon there, and the facts said nothing of it. Only the picture check said 12 of 32 differ.

## Decision

**What a combination at rest brings that no part has is a part too, also where the combination is more
than one option away from rest** (the loop for 0084 in `proposeAnatomy` in `code-look.ts`): the
combinations one option away come first, then two, and so on, so an element that is already a part stays
that part. Only for a new contract, as before, and only combinations the contract has (its reach).

## What it costs

One loop changed.
