# 0052. A part that is there only where its text is given

Date: 2026-12-07. Built after the owner's word of that evening
([0051](0051-the-stage-is-ours-to-evaluate.md)), as a pull request on top of the
declared width, so that it can be dropped whole. The coordinator's terms are marked.
What is not marked is the agent's call, listed in `docs/design.md` under "Calls the
owner has not confirmed". The owner has not read this record.

## What was wrong

A toast given only a title is small in code: a title and a close button. Its description
and its action are there only where their texts are given (`{description ? <p>...</p> :
null}`). The reader gives every text prop words, so it never saw the toast without them,
and Figma's variants were drawn with "Description" and "Action label" in every one. The
same for the Alert's body. It was named as a limit since the look by eye of 2026-12-07.

## Decision

The tool already carries "a true/false prop shows this part". This is the same for a
text: **a part can be there only where a text prop is given.**

- **In the contract** a part's `visible` may name a text prop:
  `"visible": { "prop": "description" }`. The text prop then has a switch: `"shown"`,
  true or false, says where it rests, and `"shown"` under its `bindings.figma` is the
  switch's label in Figma (left out: "Show description", made from the prop's name the
  way every label is).
- **In code** nothing is declared. The reader mounts the component once more for each
  text prop that may be left out and has no default, with that text left out. An element
  that is gone there is a part the text shows.
- **In Figma** the text prop is two properties: its text property, as before, and a
  true/false property for the switch. The part's layer is linked to the switch for
  whether it shows; a text layer keeps its link to the text property for its words. One
  layer takes both links (tried on 2026-12-07).

The rules (the coordinator's terms, after the trials):

1. **Where the switch rests is a fact of the contract and of Figma.** Code is no side of
   it. A designer who changes the property's default in Figma changes the contract; a
   person who changes `shown` in the contract changes Figma.
2. **A contract that gets its parts from code starts where code rests**: off, where code
   gives the text no default. The set is then drawn at rest as code renders at rest.
3. **A part that exists is never given the link by the tool.** Where code shows that a
   part is gone when a text is left out, and the contract has no link for it, the report
   names the part and what to add: `where it is left out description is not there: to
   carry that, add "visible": { "prop": "description" } to description in the contract`.
   A person adds it.
4. **Where a person adds the link and a set is already drawn, the switch starts on**: as
   the set shows. Adding a switch that rests off to a set that is drawn hides the part
   in every instance of it that is placed, in files the tool cannot see (tried on
   2026-12-07; the words are kept and come back with the switch). So the tool never does
   that by itself. With no set yet, the switch starts where code rests.
5. **Where the contract's rest is not code's**, that waits on a person: a `By hand` line,
   and code 1. The line says both ways out: move the contract (`"shown"`), or give the
   text a default in code, or take it out.
6. **Turning the switch off for a set that is drawn is a person's edit** of the contract
   or of Figma. A run that writes nothing says, with the operation, that placed
   instances will hide what the switch shows and that the tool cannot see how many.
7. **A new contract from code, paired by hand with a set a designer made** that has the
   switch resting another way: a conflict, like any fact both sides have with nothing
   agreed. `--prefer` settles it.
8. **`shown` on a text prop that no part's `visible` names is refused**, by name. A
   `visible` that names a text prop with no `shown` yet is how a person asks for the
   switch (rule 4).

## What is not carried

- **A designer's own switch beside a text**, in a set the tool did not draw: it is read
  as two props, a text and a true/false one, as before. Nothing folds them into one.
- **Two texts left out together** are not mounted, as two true/false props switched
  together are not.
- **What leaving a text out changes besides** (a gap, a size on another part) gets a
  line under `not carried`, like what a true/false prop changes besides.
- **A text whose element stays when it is left out** (an empty paragraph) has no part to
  show, and gets no switch.
- **Instances.** The tool does not see them. Rules 4 and 6 are all it does for them.

## What was tried in Figma first

On 2026-12-07, through the plugin, on two trial sets that were removed again: one text
layer takes both links; with the switch resting off the variant hugs the smaller content
and an instance grows when the switch is turned on; adding the switch resting off to a
drawn set hides the part in every instance, with its words kept; a rename by the tool
keeps the property's id and what instances have set. A rename in Figma's own panel was
not tried.
