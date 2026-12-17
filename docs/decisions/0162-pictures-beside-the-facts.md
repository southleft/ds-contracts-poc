# 0162: pictures beside the facts

2026-12-13. The owner asked for it, on the slide of the trailer that said "It compares facts, not
pictures": "Should it be comparing pictures? Is this the expectation? Is there a way that we can
leverage screenshots to be able to confirm that visually they're in line? If we can achieve this,
then let's do it." That lifts "no image check" from rule 6 for this one check.

## Why

"0 differ" says the sides agree on what is read. What is not read, or not carried, is in lines
further down, and a person has to look at the set beside the component. The agent did that by eye
for 91 sets, and passed sets that are wrong.

## What was tried first

Thirteen real sets from nine systems, a browser's picture of each variant beside Figma's. Both
blurred by a pixel, with a shift of one pixel allowed, counting the pixels that are still far
apart. Letters are drawn differently by the two, and that stays under the line: sets that are
right had 0 to 13 such pixels in a variant, with words in them. Every set known to be wrong was
found. So were two the agent had passed by eye, each with "0 differ":

- an alert whose icon and words stand 16 pixels too far right (a margin under zero, "not carried"),
- a disabled button whose words are black in Figma and gray in the browser.

## What is decided

1. Where the facts of a component agree, `status` and `sync` also hold its variants beside it as
   pictures. Where they differ, the pictures do too, and nothing more is said.
2. The plugin gives a picture of each variant by itself, on nothing. The browser mounts the same
   combination, in the same state and width, with the words the contract has, and takes its own.
   The comparing is done in that browser's page. No file is written, and nothing is sent anywhere.
3. Two pixels are far apart where nothing within a pixel of either in the other picture is near
   its color. It is asked twice, and the larger count stands: blurred by a pixel, which sees a line
   or an edge, and blurred by three with a lower limit, which sees faint words that are missing
   (the first way alone passed a field whose placeholder was not drawn, in 96 of 96 variants). The
   second way counts only what is more than a third of all the difference there is around it: light
   letters on dark are thinner in Figma, by less than that, and four sets that are right were named
   for it. Up to 20 such pixels in a variant pass.
   The measure is fixed and says the same for the same two pictures. No AI model looks at them.
4. A variant that looks different is named at the top of the report. It is no fact: it changes no
   count, nothing is written because of it, and it does not change the exit code. The last line
   says how many components look different, so "all in agreement" does not stand alone.
5. `check` reads no Figma and compares no pictures.

## What it does not see

A faint difference (a border a shade lighter), or one smaller than a few pixels: those are what the
facts are for. A part that a true/false property shows is hidden in a set's picture, and is not held.
Where one side lacks a font, the words themselves are left out, and a fault in them is missed.
Moving things are held still, as the reader holds them.
