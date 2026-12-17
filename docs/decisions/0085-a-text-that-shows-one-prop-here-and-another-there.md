# 0085: A text that shows one prop here and another there is a part for each

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), part A: sets drawn from code that look like the component. Not read by
the owner yet.

## What was seen

The second system's toggle has one element beside its switch. It shows the words
of one prop while the toggle is off ("Off"), the words of another while it is on
("On"), and the label where the label above the switch is hidden. Its set was drawn
with "Off" in every variant, at "0 differ", and its report said, under "Can't
compare":

    342 values of the look (code: the element found in code does not show the labelA prop)

A part shows one prop. The element was found, showed another prop's words, and had
no reading there, so Figma's layer stood as drawn. 0084 left this out by name. A
show and hide button, a play and pause button and a "more" and "less" link are
written the same way.

Both sides can say it. In Figma a variant has the text layers it has, each with the
property it shows. 0084 and 0078 already read a part that is not there in a
combination as not displayed.

## Decision

1. **A text part whose element shows another text prop's words in a combination is
   not displayed in that combination** (`display: none`), where the contract has a
   part for that other prop on the same element. It is read as a part whose
   element is not there (0084): its other values are read where it shows its own
   prop. Where the contract has no such part, or the words are no prop's, the
   reason stays as it was (`the element found in code does not show the … prop`):
   another element may have taken the place, and "not displayed" would be a guess.
2. **A new contract gets a part for each prop the element shows**: the one it shows
   at rest, and one for each other text prop it shows with a true/false prop
   switched or with one other option of a choice. The parts name the same element.
   None of them is tied to a true/false property: a layer in Figma that a property
   shows cannot be hidden where the property is on, so the prop that changes the
   words is drawn as variants, as any prop whose look a property cannot carry.

## What it does not do

- A contract that exists gets no new part, and reads as before: can't compare
  where the element shows another prop, until a person adds a part for that prop
  with the same selector or makes the contract again.
- A text that is one prop's words with other words around it ("Step 2 of 5") is
  still not a prop's text.
- A text whose prop changes only two steps from rest gets no part for it.
