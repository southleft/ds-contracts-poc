# Governance

This page says who decides what in DS Contracts, and how. It covers two things that live
in this repository:

- **The contract format**, [docs/spec.md](docs/spec.md): a draft candidate specification
  for the community. Any program may read and write contracts.
- **One implementation of it**: the `dsc` command line tool and the Figma plugin.

The format is meant to outlive this implementation. A change to the format is held to a
higher bar than a change to the tool.

## Who is who

- **Contributors** are anybody who opens an issue, a discussion or a pull request.
- **Maintainers** review and merge pull requests, triage issues, and sign decision
  records. They are listed below.
- **The project lead** has the last word where maintainers do not agree, and alone
  decides the things listed under "What only the lead decides".

### Maintainers

| Name | Role |
|---|---|
| TJ Pitre ([Southleft](https://southleft.com)) | Project lead |

A contributor whose pull requests and reviews have been good for some months can be
asked to become a maintainer. The lead asks, and the other maintainers agree. A
maintainer who steps back is listed under "Emeritus" here, with thanks.

## How decisions are made

Every decision that changes what a user sees, or what the format says, is a numbered
record in [docs/decisions](docs/decisions/). There are some four hundred of them. Each
says what was seen, what was decided, and what it does not do. Records are the memory of
the project: read the ones near your change before you propose it.

1. **Open an issue** that says what you saw: a set that does not look like its component,
   a value that is not carried, a gap in the format. A picture beside the browser helps.
2. **Talk it through** in the issue until it is clear what the change is.
3. **Write the record** in your pull request, before the code: the next free number, a
   title, `**Status:** proposed`, then what was wrong, the decision, and what it leaves out.
   Copy the form of a recent record.
4. **A maintainer reviews it.** Once it is accepted, the status line says who decided and
   on which day. Then the code is reviewed against the record.
5. **Records are not rewritten.** A later record that changes an earlier one says so, and
   the earlier one gets a line that points to it.

Many of the records so far were written by coding agents working for the lead, under his
standing word to make the calls. Each says who decided.

### How much agreement a change needs

| Change | Needs |
|---|---|
| A fix that keeps the rules in [CONTRIBUTING.md](CONTRIBUTING.md), a test, a document | One maintainer's review |
| A change to what a user sees: a new reading, a new line in a report, a new key in the setup file | A record, and one maintainer's review |
| A change to the format | A record, the change to `docs/spec.md` in the same pull request, at least 14 days open for comment, and the lead's yes |
| A change to the rules: the five commands, the three packages, the line cap, the side surfaces | An issue first, and the lead's yes |
| A change to this page or to the code of conduct | The lead's yes |

### The format and its versions

A contract states its format version in `"contract"`. Today that is `1`, and the format
is a draft.

- A change that makes a valid contract invalid, or that changes what a valid contract
  means, needs a new format version. A program that reads version 1 must then refuse
  version 2, not misread it.
- A field that is added, and that a reader of the version before may leave out without
  misreading the rest, does not.
- While the format is a draft, version 1 may still change in the second way. The points
  most likely to change are listed under "Open in this draft" in the spec.

How to propose a change to the format is in
[docs/proposing-changes.md](docs/proposing-changes.md).

### What only the lead decides

- Raising the line cap (`pnpm size`).
- A new command, a new package, or a new surface beside the docs site and the
  playground.
- Releases: when a version is published, on npm, as a Figma Community plugin, or on
  GitHub ([docs/releasing.md](docs/releasing.md)).
- Moving the format or the project to a foundation or a standards body.
- Who becomes a maintainer, and this page.

## Disagreement

Say so in the issue or the pull request, with reasons. Maintainers try to agree. Where
they cannot, the lead decides and writes down why in the record. Conduct is held to the
[code of conduct](CODE_OF_CONDUCT.md).
