# 0335: A faint mark on a flat box

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`faint`. The picture check (0162) holds two pictures three ways: blurred a little, blurred more, and with no blur for
what is thin (0179). The third counts a pixel beside which something stands out by more than 24 of 255, where the other
picture has nothing that stands out within 8 pixels. A mark lighter than that is under every way. Base Web's disabled
check box has a light gray tick on a light gray box: with the tick missing from Figma's picture the check counted 0
pixels, where the limit is 20. With the dark tick of the enabled box missing it counted 384.

## What was decided

A fourth test in the third way: a pixel counts also where beside it something stands out by more than 8 and at most 24,
the pixel itself is more than 8 from the other picture's pixel at the same place, and the other picture is flat (less
than 2 of 255) within 2 pixels. Asked both ways, as the others.

Each of the three conditions was found by holding it against saved pictures. Every picture the check compared in 44 beta
folders was saved (10,300 that pass, 175 that do not) and held again:

- Within 8 pixels, as the third way asks, the tick was not found: the box's own border is that near.
- Without the pixel itself differing, one of my own sets (an enlarged picture that the browser smooths and Figma does not)
  counted 400 beside the edges of what it shows.
- With the color of the mark looked for nearby in place of the flat test, the tick counted 10.

As decided, the missing tick counts 29, the missing dash 27, a tick that is there in Figma and not in the browser 35. Of
the 10,300 pictures that passed, 42 do not any more, and each is wrong to look at: 32 of Ant Design's loading card (its
layout is not read, and the light bars of its skeleton stand elsewhere), Radix's disabled radio and its switch (drawn in
frames 4 high, with the circle hanging out below), and Radix's upright separator (the browser lays it out 0 high and shows
nothing; the set has a light line 48 high). None that failed passes now.

Counts made before this are too high by the sets it finds.
