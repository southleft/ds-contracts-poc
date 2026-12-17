# 0053. The setup file names what every component is mounted inside

Date: 2026-12-08. The agent's call, under the owner's word of that evening ("set a goal,
and then I give you permission to make the recommendations that you see fit"). The owner
has not read this record. It is listed in `docs/design.md` under "Calls the owner has
not confirmed".

## What was wrong

The first reading of a real system (Stage 4) mounted each component bare, as the reader
always has. That system sets its spacing, corner and type tokens on the class of a
component that goes around the page. Bare, nothing had them: a card read with no
padding, no corners, no fill and no outline, the contract was written from that, and the
report counted it as match. The tool had no place to say what goes around a component,
and it did not say that anything was missing.

## Decision

**`code.wrapper` in the setup file names one component of the project: a file and the
name it is exported under, `src/Theme.tsx#Theme`.** Every component is mounted inside
it, each mount inside a wrapper of its own. Left out, a component is mounted bare, as
before.

- **Declared, never guessed.** The tool does not look for a theme or a provider. A
  system that needs one says so in its setup file.
- **What is read is the component.** The box the reader finds a mount by is drawn inside
  the wrapper, so the root is the component's own element, and a declared width (0050)
  is given to that box, inside the wrapper.
- **The wrapper takes its children and nothing else.** A wrapper that needs props is
  wrapped in a file of the project that gives them.
- **A wrapper that shows nothing, or throws, is the mount's trouble**: the report says
  the component rendered nothing, or gives the error, as for a component that does that
  itself.
- **A mistake in the key stops the command with code 2**, like every mistake in the
  setup file: not `file#Name`, or a file that is not in the setup file's folder.
- **Figma has no part in this.** A wrapper changes what code shows, and nothing else.

## What it does not do

- It is one wrapper for every component. A component that only works inside its own
  parent (a menu's item inside its menu) is still not read: the report names it.
- The writer of a new component (0039) does not know the wrapper. The render that
  proves a new stylesheet (0040) is inside it, like every render.
