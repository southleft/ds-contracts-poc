# 0241. A change of one variant gets a line of its own in the stylesheet

- **Date:** 2026-12-14
- **Decided by:** the agent, on the owner's word of 2026-12-13 ("address the limitations that we
  know that users are going to expect")
- **Status:** decided
- **Widens:** [0088](0088-a-plain-value-changed-by-trying.md) and
  [0173](0173-a-designers-change-lands-however-code-is-styled.md), whose trial it keeps

## What is wrong

`no-declaration-to-change`. Seen on a third walk from an empty project. A designer gives the danger
form of an alert a 2px corner. The stylesheet has one corner, on `.alert`, and none on
`.alert--danger`. Sync changes one value for another, and there is no value to change: the line is
left by hand. The same happens to one side of `padding: 8px 12px`, to a value the stylesheet writes another
way (`0.75rem`, `bold`), to a shadow, and to a height in pixels.

## What was decided

Where no change of a value gives what was asked, sync tries a declaration, in the component's own
stylesheets and proved by the same render: every value asked for has to move, to exactly what was
asked, and nothing else.

1. **Which rule.** The reader knows the classes each part's element has in each combination. So it can tell where a
   rule of the stylesheet counts: by its classes, its states, and an attribute that says an option. A rule is
   taken where every combination it counts in is to have the value. Where one rule does not cover what was asked, a
   second one is taken beside it.
2. **In that rule** the declaration of that property gets the new value, where the rule has one. Else the
   declaration is added after the last one. Four equal corners, sides or widths are one line.
3. **Where no rule fits**, a new one is written after the last rule that names one of its classes: the fewest classes
   and states that tell these combinations from the others (`.alert--danger:hover`), three at most. One of its classes has to
   have a rule in that stylesheet already, so that it is known to be the component's.
4. **The report** says the line and the rule: `src/Alert.css: now has border-radius: 2px in .alert--danger (line 3)`.
5. A plain width, height or side in pixels is now changed in place as any other value (0088 left them out).
6. **Marks.** A state the setup says a component marks itself with (`code.states`, 0144) counts as that state, and an
   option may be told by an attribute the stylesheet has (`[data-variant="primary"]`) as by a class.

## What it does not do

- Styles in utility classes: [0242](0242-a-class-for-one-variant.md). Styles in scripts still get one value for another and no new one.
- Hug and fill, the display a hidden part had, and a background picture stay by hand.
- A rule under a media or a container query is never taken: the reader sees one width.
