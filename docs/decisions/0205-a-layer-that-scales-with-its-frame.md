# 0205. A layer that scales with its frame

- **Date:** 2026-12-14
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`it is held to the middle of its frame and does not stand there, or it scales with its frame`. A kit's
scroll bar has a thumb that stands at the start, in the middle or at the end of its track, and the
written component had it at the start in all of them, with "0 differ". A designer's shapes mostly say
"Scale": Figma gives it to what was drawn or pasted as a vector. So most shapes in a frame with no
auto layout had no place.

## What was decided

- Such a layer has the place it stands at: its distance from the top and the left of its frame.
- One that covers its frame from side to side is held to both sides, as "Left and right" would be.
- That it would grow with its frame is not carried. A variant is one size, so nothing shows it.
- The same for a layer held to the middle that does not stand there. Half a pixel off is still the middle:
  Figma rounds a text that hugs to a whole pixel, and what is held to the middle of one stands that far off.
- A component placed in another and held to both sides fills there, also where it is as large as its own
  component: its sides say how large it is.
