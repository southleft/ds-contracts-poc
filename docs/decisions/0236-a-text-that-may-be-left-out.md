# 0236. A text that may be left out is a true/false property and a text property

- **Date:** 2026-12-14
- **Decided by:** the agent, on the owner's word that the limits a user will expect not to
  meet are closed first. It takes the place of the decision in
  [0108](0108-other-elements-with-no-words.md), for a new contract.
- **Status:** decided

## What is wrong

A field has a `hint`, a check box a `label`, a card a `description`. Not given, code renders
nothing for it: no element, no room. The set has a text layer there in every variant, and
nothing to turn it off with: a person who empties the text keeps the layer and the gap beside
it. The report said so in its first lines (0108), for 34 props of 23 of the 106 components
read so far, and for both fields of the guide's walk. One set (the second system's
RadioButton) looks wrong because of it: code's own default is no words, and the set was drawn
with an empty text.

0108 said why it stopped there: "Figma has no text layer that is there with words and not
there with none, short of a true/false property the component does not have." That property
is how designers do it by hand, in nearly every kit.

## What was decided

1. **A new contract gets a true/false prop beside the text**, where the component, mounted
   without the words, lacks an element it has with them and has none in its place:

   ```json
   { "name": "hint", "type": "text", "default": "Hint" },
   { "name": "showHint", "type": "boolean", "default": true, "bindings": { "code": { "prop": "hint?" } } }
   ```

   `"hint?"` is whether code is given `hint`. It is no prop of the component's: nothing writes
   one, and a component written from such a contract takes `hint` alone.
2. **All else is as for any true/false prop**: the parts that are gone without it have
   `"visible": { "prop": "showHint" }`, the component is mounted with it and without it, what
   else it changes is named, and a person can make it a variant (`"kind": "VARIANT"`).
3. **It starts on.** Code shows what it is given, so what the set shows first is Figma's to
   say (as for a slot, 0171). On, the set shows all the component can show, and is the set that
   was drawn before. So are the words: no default of code's is held against them.
4. **An instance in another component is told it** (0167): on where code gives the words.
   A true/false prop of the outer component that gives an inner one its words, or any other
   option that brings an element in it, is drawn as a variant: what is in an instance is its
   own contract's, so nothing of the outer one came or went.
5. **It does not make a contract reach less far.** Each such prop is one more mount of every
   combination. Where that would pass the limit and cut the reach (0056), the prop is left
   out and the line of 0108 stays.
6. **A field's placeholder is not one.** It stands where the value stands and takes no room:
   an empty text is the same picture. 0108 called it another element; it no longer does.

7. **The room beside a text goes with it.** A label with a margin under it stands in a box that
   holds that margin (0164 gave it to the box of what comes next). Hidden, it leaves no room
   behind.
8. **A layer a variant hides has no property there.** Where an option hides the text as well
   (a `hideLabel` drawn as a variant), the layer is hidden in those variants whatever the
   property says.

A contract that exists keeps what it has, with the line of 0108. A person adds the prop and
the `visible`, or makes the contract again.

## What it does not do

Where code shows something else in the place of the words that are not given (a component that
renders its `children` and nothing else, or its own parts), no property can say both, and the
line stays.

9. **Not where other words move.** An alert with a description stands its title and the description
   in a box; with none, the title alone and no box. A property that hid the box would take the
   title along. Such a text keeps the line of 0108.

## What it needed

The reader knew an element by its place. With the first of two texts gone, the second was taken
for it. An element of a mount with no text is now matched to its own in the same mount with the
text, and the box a margin makes is told from the boxes beside it by what is in it, not by its
place. A mount with no text decides no part: what it leaves behind makes no box of its own.

## How it is held

Tests of the mounts, the parts and the facts; a new component written from such a contract;
an instance of one in another; the real components of the count above, made again, drawn, and
looked at beside the browser with the property on and off.

## Seen on 2026-12-14, with the text off

Every set that has such a property was also held against its component with the text off: the
contract's default turned to `false`, synced, the pictures read, and turned back. With the text on
all 22 look the same. With every such text off 16 do. Of the 6 others, five change something more
than the part (a field's room above it, a button's width, where a switch stands, the side a card's
extra stands on), and their reports name it under "Not carried" and say to make the property a variant.
With two texts off at once there is more that no line says: the card, with neither title nor extra, has no
head in code and an empty one in the set, and a check box with its label on the left keeps the room of an
empty box. A property
shows one part for one text. Hiding the head by hand is what a designer does today. Point 9 came out of those pictures: the
facts agreed, and no line said it.
