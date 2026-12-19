# Proposing a change to the format

The contract format in [spec.md](spec.md) is a draft candidate specification. It is open
to anybody who builds design systems, design tools or the tools between them. This page
says how to propose a change to it, and where the format is going.

A change to the tool alone (how a stylesheet is read, how a set is drawn) is not a change
to the format. For those, see [CONTRIBUTING.md](../CONTRIBUTING.md).

## Before you write

- **Read the spec's last section, "Open in this draft".** It lists what is known to be
  missing or unsettled. A proposal that closes one of those is the most welcome kind.
- **Look for a record.** The [decisions](decisions/) hold why the format is the way it
  is. Search them for the field or the word you want to change.
- **Bring a real component.** A proposal starts from a component of a real system that
  the format cannot describe, or describes wrongly. Name the system, show the component,
  and say what a contract for it would hold.

## How

1. **Open an issue** with the form "A change to the format". Say what is missing, the
   component that shows it, and what you propose a contract would say. Write a contract,
   or the part of one, as it would be.
2. **Talk it through.** Maintainers and others ask questions there. The questions that
   come up every time: What does a reader that does not know the new field do? Can both
   sides, code and Figma, express it? What does the tool report where one side cannot?
3. **Open a pull request** with three things in it: a decision record (see
   [GOVERNANCE.md](../GOVERNANCE.md)), the change to `docs/spec.md`, and the change to
   the tool. The spec counts any difference between itself and the code as a fault in
   the spec, so the two change together.
4. **It stays open for comment for at least 14 days.** Then the project lead decides,
   and the record says why.

## What makes a good change

- **Both sides can say it.** The format holds only what code and a design tool can both
  express. What one side alone has stays out, or is kept to that side with `only`.
- **Nothing is guessed.** A value is read or it is declared. A field that needs a program
  to guess what a person meant does not belong in the format.
- **One way to write each thing.** Two spellings of one value make two programs disagree.
- **A reader of the version before is not misled.** Either the change can be left out
  without misreading the rest, or it needs a new format version
  ([GOVERNANCE.md](../GOVERNANCE.md)).
- **Plain words.** The spec is written for a person who builds a design system, not only
  for a programmer.

## Where it is going

No dates. In rough order:

1. **Settle the draft.** Close or decide each point under "Open in this draft", most of
   all how a resting value is left unsaid and the form of the last agreed copy, which
   section 12 depends on. Then the format can stop being a draft.
2. **More systems, read from nothing.** Each design system the tool has not met turns up
   faults. Outside systems find them faster than we can.
   A report of a set that does not look like its component is the most useful thing you
   can send ([CONTRIBUTING.md](../CONTRIBUTING.md)).
3. **Easier to install.** Today the CLI and the plugin are built from this repository. A
   package on npm and a plugin in the Figma Community come next.
4. **Room for other sides.** The binding keys are `code` and `figma`, and the format has
   words from one design tool. A second design tool, or another framework than React,
   would need a place in the format. Proposals are welcome; none is planned yet.

What is not planned: a dashboard, a hosted service, or a second emitter. The project
keeps one tool for each job ([CONTRIBUTING.md](../CONTRIBUTING.md), the rules).
