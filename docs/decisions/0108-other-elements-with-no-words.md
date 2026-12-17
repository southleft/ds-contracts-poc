# 0108: A component built of other elements with no words says so at the top of its report

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), on the second system's RadioButton. Not read by the owner yet.

## What was seen

The RadioButton's label is no words by default. With none, code renders no label
element and its circle stands in the middle; with words the circle stands at one
end, beside them. The tool reads every text prop with sample words (0106), so the
set is the look with words: at its default the set and the component do not look
alike, and the report said so only in its last section, under "Not carried", in
words that fit every such prop ("can look different").

## The decision

A component is mounted once more, at rest, for each text prop that is no words by
default in code, with that prop left out. Where the elements it then renders are
not the ones it renders with words (another tag, one more, one fewer, anywhere in
the tree, or nothing at all), the report says so in its first lines, before any
section, with the component and the prop:

`RadioButton: with no words for labelText, its default in code, it renders other
elements than with words. The set is its look with words.`

The line is not a difference: the count of "differ" and the code a command ends
with stay as they are. The line of 0106 under "Not carried" stays for every such
prop, also where the elements are the same.

## What it does not do

The look with no words is still not read, compared or drawn. Figma has no text
layer that is there with words and not there with none, short of a true/false
property the component does not have. A person who wants the set to say which
look it is writes words under the prop's `default` in the contract (0099).

Elements that are the same and stand elsewhere with no words (a class that
changes, a rule that counts on `:empty`) are not seen: only the tree is held.
