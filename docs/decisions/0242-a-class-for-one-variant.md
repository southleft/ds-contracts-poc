# 0242. A change of one variant gets a class of its own

- **Date:** 2026-12-14
- **Decided by:** the agent, on the owner's word of 2026-12-13 ("address the limitations that we
  know that users are going to expect")
- **Status:** decided
- **Widens:** [0241](0241-a-line-for-one-variant.md), which does it for stylesheets, and
  [0173](0173-a-designers-change-lands-however-code-is-styled.md)

## What is wrong

`no-class-to-change`. With utility classes a component has a text of classes for each option
(`destructive: "bg-destructive text-white"`). A designer gives the destructive form a 2px corner.
That text has no class for a corner, so there is nothing to change, and the line is left by hand.

And `a-class-no-build-makes`. Where a class is written for a value of one's own, its name was taken from the class in its place up to
the last dash. `text-primary-foreground` gave `text-primary-[#ff0000]`. The trial makes the rule itself, so it
passed; the project's build makes none, and the color would have been gone after it.

## What was decided

1. **Which text.** The reader knows each element's classes in each combination. A text in the component's own
   script counts where the classes that stand in it alone are on the element. One is taken
   where every combination it counts in is to have the value, as a rule is in 0241.
2. **Which class.** A class the page's stylesheet has whose only declaration is the one asked for. Else the form
   the setup declares (`code.classes`), with the name that the stylesheet's classes for that property share:
   `rounded-md` and `rounded-full` give `rounded-[2px]`. A name for two properties (`text-`) is not used
   with a token: what it would set cannot be told.
3. **A state** (`hover:`) takes the words that a class of the stylesheet with that state has before its colon.
4. A class of that text that sets the same property is replaced. Else the new one is put at the end.
5. **Where the new rule stands is the build's to say.** So the trial puts it before every class of that property: what
   passes there does not hang on the order.
6. The shared name is used by 0173 as well, in place of everything up to the last dash.
7. **What was taken back goes out again.** Where another class of the component's says the same property, the class
   is first tried without: `rounded-[2px]` goes, and the base's own corner shows. Each place is tried by itself,
   so with two such classes on top of each other (`rounded-[2px] hover:rounded-[6px]`) taken back in one go, the second
   can stay with the right value in it.
8. A color in a class (`bg-[#123456]`) is told apart from another color, so fewer places are tried.
9. Where a change stays by hand, the stylesheet has classes such as `p-[3px]` and the setup declares no form, the report names
   `code.classes`.

## What it does not do

- Styles in objects and templates in a script still get one value for another and no new one.
