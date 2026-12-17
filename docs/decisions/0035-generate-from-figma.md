# 0035. `generate --from figma`

Date: 2026-12-06. A piece of Stage 3 as `docs/design.md` plans it ("`generate --from
figma` arrives"), and the Figma-first half of scenario 5: a component exists on one side
only, so its contract is generated from that side. Built by the agent on the word of the
owner's coordinator, who confirmed the reading below and added three conditions.

## Decision

**`dsc generate --from figma [names]` writes a contract for a component set in the
configured Figma file that has no contract yet, from Figma alone.**

- **Which sets.** With names: the sets with those names on the configured page. With no
  names: every set on that page that has no contract yet. That is what `generate` does
  from code with no files named: every component the setup file finds that has no
  contract yet. A set that has a contract is left alone, and that is not a failure. Two
  sets with one name: it says so and writes nothing for either.
- **Wherever a set lies on the page** (after the fourth review round). Real files keep
  their sets in sections and frames. The plugin has one way to list a page's sets, and
  it finds a set wherever it lies under the page and says where. `generate --from figma`,
  Paste, the readers and the loop's checks all use it, so none sees a set another
  misses. Two sets with one name are always said, both, each with where it lies and the
  contract that is bound to it; what is counted is sets. A name with no ASCII letter or
  digit gives no file name, and is refused by name on every path that makes a contract
  from a name: from code, from Figma, and in the plugin's window.
- **What the contract gets.** The set's properties, options, defaults and states, as
  the Figma reader has read them since Stage 1. Its parts, proposed from its layers. Its
  look as Figma has it, with a token wherever a variable is bound. It is bound to the
  set, and names no component in code.
- **Parts from layers.** The layers of the set's default variant, in their order. A
  frame is a box. A text is a text: one linked to a text property shows that prop, any
  other has its words. A layer a true/false property shows gets `visible`. A part is
  named after its layer, in lower case with dashes, and keeps the layer's own name
  beside it where the two differ.
- **A layer gets a part only where the tool can keep it in step.** A layer that is not a
  frame or a text (a vector, an instance) gets none. Neither does a layer that is not in
  every variant, or is a frame in one and a text in another: the contract would say the
  part is there in every combination, and the next sync would draw it where it is
  missing. Each such layer is named, and **the report gives their count for the set**,
  out of all the layers of its default variant, so it is plain how much of a set did not
  come across.
- **It never changes the set.** It asks the plugin to read, and for the list of sets on
  the page. It writes nothing to Figma, and makes no variable.
- **The last agreed copy is written with the contract.** So the first sync after it has
  nothing to write and names no change.
- **It writes no code.** A component from a template is another piece, and waits on the
  owner. Until then a person adds `bindings.code` once the component exists.

The function that proposes parts from layers is in core, so that Copy in the plugin can
use the same one.

**The protocol** does not get a third request. A read may name a page, and the answer
then lists the sets on it.

## Outside the decision

- **A contract with no parts and no component in code, synced with Figma**, also gets
  its parts proposed from the set from now on. It is the same situation reached by hand.
- **A drawing the tool made** (from an SVG in code) gets no part when its set is read
  back this way: the plugin does not hand back a drawing's markup.
- **Sets on other pages.** Only the configured page is listed.

## Changing it

A new numbered record in this folder.
