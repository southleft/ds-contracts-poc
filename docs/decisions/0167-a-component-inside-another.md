# 0167. A component inside another is drawn as its instance

- **Date:** 2026-12-13
- **Decided by:** the agent, on the owner's word that coverage is to be total and that the
  limits a user will expect not to meet are closed first. This is the third of the six.
- **Status:** decided

## What is wrong

A notification holds a button. The button has a contract and a set of its own. Today the
notification's set is drawn with the button as plain layers: a frame, a text, its padding
and its color once more. A designer who changes the button's set changes nothing in the
notification, and no line says so. It is also not how anybody builds a set by hand.

The other way round it is the same. An instance inside a designer's set is read as a
drawing where it shows one color, and as nothing at all elsewhere.

## What was decided

1. **A part can be a component.** In the contract it names the other contract by its id:

   ```json
   "action": { "component": "ui.button", "styles": { "prop:variant": "ghost", "prop:size": "sm" } }
   ```

   It has no parts of its own. What is inside it is the other contract's business.
2. **What it carries.** One field for each option and true/false prop of the other contract
   (`prop:<name>`), its state where the other contract has states, its size, whether it is
   displayed and its place out of the layout. They are fields as any other: a rule changes
   them by option and state, both sides are compared on them, and a change on one side goes
   to the other. A size has one more word here, `own`: as large as the other contract has it.
3. **How code's side is told.** By the component that made the element, which React keeps
   with it, and never by how it looks: only a component of the project that has a contract
   in the folder counts. Its props are the ones it was given.
4. **How Figma's side is told.** By the set the instance comes from, which is the one the
   other contract is bound to. An instance of anything else stays what it was (0082).
5. **Words.** A text prop of the other contract that shows one of this component's text
   props is named in the part (`"texts": { "children": { "prop": "actionLabel" } }`, or the
   words themselves where they are always the same). Figma has no way
   to tie a property of a set to a text inside a nested instance. It has another: the
   instance is exposed, so its own properties stand in the panel beside the set's. That is
   what is written, and the words stay editable there. A text prop that only a nested
   component shows is kept in code (`"only": "code"`) in a new contract for that reason.
6. **What is drawn first.** A component that others hold is drawn before them. One whose
   set is not there yet, or is blocked, leaves the part undrawn, by name.
7. **A contract that exists keeps its parts.** Only a new contract gets a component part by
   itself. A person can write one into an older contract in place of the plain part.
8. **Code gets a change of an option by hand.** Which option a nested component is given is
   written in the component's own code, as a value, a table or a condition. The line says
   which option, where, and what to write. A change of the other contract itself needs no
   line at all: both sides have it already.

9. **Design first is the same.** A new contract made from a set gives each instance of a set
   that has a contract here a component part. A new component (0039) uses it: `<Button
   variant={tone === "urgent" ? "primary" : "ghost"} size="sm">`, with its import. What is
   the other component's own default is left unsaid.

## What it does not do

Say that this component's own styles reach into the other one (a card that makes its
button's corners round). The picture check (0162) shows such a set as different. Draw an
instance of a component of another file or of a published library.

## How it is held

Rows of the case table; the stand-in for Figma with a set that holds an instance; the
fixtures, where a component gets one that is in them already; a step of the live loop; and
a component of a real system that holds another one, looked at beside the browser.
