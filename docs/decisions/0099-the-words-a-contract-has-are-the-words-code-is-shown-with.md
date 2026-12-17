# 0099: The words a contract has are the words code is shown with

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), on the one set of the 41 whose report says nothing about why it does
not look like its component. Not read by the owner yet.

## What was seen

The first system's Avatar sets two initials larger than a longer text: its
component gives the text's element one class where the words are one letter
long, another where they are two, and neither for more. The tool mounts every
text prop with a sample text made from the prop's name (`dsc:fallback`), so that
it finds the element that shows it. That text is long, so every size of the
Avatar was read, and drawn, with the small letters. A person wrote `AB` under
the prop's `default` in the contract: the set then showed "AB", in the small
letters, with "all in agreement". Nothing in the report said so.

A round tag of the fourth system is the same kind: a circle around one letter
in use, and with the sample text a wide box whose corners are not round.

## The decision

A text prop is mounted with the words the contract has under its `default`,
where those are words of someone's own:

- they are not the words the tool makes from the prop's name (`Children`,
  `Label text`), which stand for no real text;
- they are words as a page gives them back: no space before or after, and one
  space between two words;
- no other text prop of the component has the same words.

Else the prop is mounted with the sample text, as before.

Words of someone's own are a person's, written into the contract, or code's:
a default code states for the prop is in the contract from the start, and the
component is then shown as it is in use with no prop given.

Everything that finds a prop's text in a mount looks for the same words: the
part for it in a new contract, the check that the element found still shows
the prop, and the line that says no combination shows its text.

## What it does to a contract that exists

A contract whose text props all have the tool's own words reads as before. One
with other words is read with them from the next run on. Where code picks a look
by the words, that run reports the look as changed in code, and `dsc sync
--apply` takes it to the contract and to Figma.

## What was seen once it was built

The Avatar's letters grow with its size, 12px to 60px, as its stylesheet has
them for two letters: 36 values, reported as changed in code and drawn by one
sync. With `1` written for the round tag's words its round variants are circles
of 16, 20 and 32, where they were boxes with square corners.

A component whose code states a default is read with it, which changed one
thing in seven folders: the second system's Toggle states "Off", and beside
that short word its label is the widest thing in its box and reads "hug", not
"fill". The set's picture is the same before and after.

## What it does not do

- The words have to be all of an element's text. Where a component puts them in
  a sentence with other words in the same element, the element found does not
  show the prop alone, and the report says so (`the element found in code does
  not show the … prop`). With the sample text the tool kept such an element
  apart; with a person's words it cannot tell them from the words around them.
- One set of words for every variant. A component that shows a circle around one
  letter in one variant and a name in another has one `default`.
- A new contract's first look is read before a person has written any words.
