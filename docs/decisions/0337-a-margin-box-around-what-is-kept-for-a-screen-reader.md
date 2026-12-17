# 0337: A margin box around what is kept for a screen reader

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`kept for a reader, boxed`. 0272 gives an item a margin box in every mount that shows it, also where its room cannot be
measured; one its styles do not display gets a box that is not displayed (0236). 0086 says an element kept for a screen
reader (out of the layout, a pixel at most, clipped) is not displayed, but the page says it only as it reads the element,
after its computed style, which `inBox` asks. So Carbon's text input, text area and number input with `hideLabel` had a
margin box shown, a pixel high, in the column of the field, with the label in it not displayed: a box that takes room in
Figma, where the browser has nothing. The sweep of 2026-12-17 found it (Carbon's folder had been passed over since 0271).

## What was decided

Where an item has a box in another mount and no room of its own is measured here, and the page reads it as not displayed,
its box is not displayed either, as for one its styles hide. That is what the contracts had before 0272.
