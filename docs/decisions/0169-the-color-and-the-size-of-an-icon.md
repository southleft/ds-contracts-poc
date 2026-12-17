# 0169. The color and the size an icon takes where it is used

- **Date:** 2026-12-13
- **Decided by:** the agent, on the owner's word that coverage is to be total. It finishes
  [0168](0168-a-prop-that-takes-another-component.md) for what its slots hold most often.
- **Status:** decided

## What is wrong

A real system's Button was read with its icon as a slot (`renderIcon`), and every value
agreed. The set would still be drawn wrong in two ways, which no line of the report says:

1. **The color.** An icon takes the text color around it (`currentColor`): white in the
   primary button, blue in the ghost one. An instance in Figma has its own component's
   color, so the plus sign would be nearly black on blue.
2. **The size.** In the large button the icon is 20 pixels, and 16 everywhere else. The
   instance is made 20 pixels and the drawing in it stays 16, in the top left corner: the
   icon's contract says the drawing is 16 pixels, as if it were a layer of its own size in
   the icon. In code the drawing and the icon are one element.

## What was decided

1. **A component part has a `color`** where the component it names holds a drawing that
   takes the text color. It is the color that drawing has here, or `own` where it is the one
   the component's own contract gives it. As with the options of the component, the part has
   the field from the day it is made, and a contract that exists reads as it did.
2. **In Figma it is an override** of the fill or the line of the shapes that take the text
   color in the instance, with the variable where the value is a token. `own` gives them
   back what the component has.
3. **Read in Figma by holding the instance against its component**, shape by shape: where
   every one has the component's paint it is `own`, where they all have one other color it is
   that one, and else it can't be compared. What is in a component inside the component is
   that one's.
4. **A drawing that is its box's own element fills it.** Its width and its height read
   `fill`, so that an instance of another size has a drawing of that size. Its lines are
   scaled with it, as in [0156](0156-a-drawing-given-another-size.md).

## What it does not do

Carry the color of a text in the component that takes the color around it: such a text has
no color of its own in code, and the pictures (0162) show it.

## How it is held

The stand-in for Figma, a test of the plugin over an instance with a drawing in it, a slot
with an icon in the tests of the CLI, and the real Button, drawn and looked at.
