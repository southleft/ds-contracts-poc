# 0159. The last item of a grid, at the start of the room that is left

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it.

## What was wrong

The sixteenth system's Alert is a grid of two columns, `auto minmax(auto, 1fr)`: its
mark, and its words in the room that is left. `justify-items: start` puts the words at
the start of that room, as wide as they are. The reader took a grid for a row only
where every item fills its track, so the Alert had no direction. Its set was drawn
with no auto layout, the mark over the first letters of the title, and 96 values
differed after every sync.

## Decision

**The last item of a grid's one row or one column that stands at the start of a track
taking the room that is left hugs what is in it, and the grid is a row or a column.**
The empty room comes after it and moves nothing, so a flex box, and a frame in Figma,
with that item hugging looks the same.

- Only the last item: the room after any other would move the next one.
- Only `start` and `flex-start`, stated on the box or on the item, with no size stated
  along the track. In the middle or at the end it is still named.
- Only a track of one share (`1fr`). A track in pixels is room a frame that hugs would
  lose.

## What it does not do

Words longer than the room break into lines in the browser. A layer that hugs has no
such limit, as for an item of a flex row that hugs today.

## What it does to a contract that exists

The direction and the item's size turn up as a change in code. A set drawn before has
no auto layout, and nothing gives it one (0081): remove the set and draw it again.
