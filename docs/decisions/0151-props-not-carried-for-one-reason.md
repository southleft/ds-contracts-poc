# 0151. Props that are not carried for one reason are one line

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it.

**Status: decided and built, and not in `main`.** The source is at its cap of
11,000 lines, and this is 3 lines. It is on the branch
`props-not-carried-for-one-reason`; taking it into `main` needs the owner's
word on the cap. This record was written before any code for it.

**In `main` since 2026-12-13.** The owner raised the line cap to 11,125 that day
("Yes, 11,125"), and this went in with the fourteen others that waited, on top of
`main`: `pnpm test` 768 of 768 with all of them.

## What was seen

The fifteenth system (2026-12-13) is a project on Panda CSS 1.12 with Park UI's
components. Panda gives every component it styles a prop for each CSS property
and each of its own shorthands (`alignItems`, `mt`, `htmlWidth`, about 850 of
them), and declares them in a folder of types it writes into the project. So
they are the project's own props, and not the "props declared outside the
project" that the report counts in one line.

None is carried: 708 read `content other than children` and 135 `an object or
mixed type`, on each of the five components. Each gets a line under "Not
carried". The report of `dsc status` for five components was 4,378 lines, and
what a person has to read in it (a part that is not carried, a prop that
changes more than a property can) stood among them: for the Button, twelve
lines in 880.

The first lines of a report say "865 things are not carried (both listed
below)". Nobody reads 865 lines to find the twelve.

## Decision

**Where more than ten props of a component are not carried for the same
reason, the report has one line for them:** how many, the reason, and the
first six of their names in the alphabet's order, as

    708 props: content other than children (WebkitAppearance,
    WebkitBorderBefore, WebkitBorderBeforeColor, WebkitBorderBeforeStyle,
    WebkitBorderBeforeWidth, WebkitBoxReflect and 702 more)

(the order a sort gives: capitals first)

It stands where the first of them stood. Ten or fewer for one reason stay a
line each, as now: a person can read ten, and a reason that few props share
is one to look at by name.

## What it does not do

- It does not say the props are the library's. The tool cannot know: they are
  declared in the project. A prop among them that the project means as
  content is found by its name in the setup file, as before (`code.props`,
  `code.attributes`).
- It folds nothing else under "Not carried": a line for a part, a state or a
  token stays.
- `code.samples` still finds a prop by its name among those not carried.

## What it does to a contract that exists

Nothing in a contract. A report of a component with more than ten such props
for one reason gets shorter, and its first lines count the lines there are.

## What was seen with it

- **3 lines,** in `readCode` in core's `code.ts`, where a component's props
  that are not carried become the report's lines. Source is 11,003 with it.
- **One test:** twelve props for one reason are one line where the first
  stood, with six names; ten for another reason stay ten lines; a line
  between them stays where it was.
- **On the fifteenth system's folder:** `dsc status` for the five components
  is 112 lines, from 4,378, with the same "Facts". The Button's "Not carried"
  is 23 lines: two folded ones (708 and 147 props), and then what a person
  reads: its attributes, the parts that are not carried, and what `loading`
  changes.
