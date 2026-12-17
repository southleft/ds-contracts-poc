# 0261. A value that many stylesheets not the component's own use is said in one line

Date: 2026-12-15. The agent's call, under the owner's word of 2026-12-11 ("you have full access here")
and of 2026-12-15 ("I trust you to keep going until we meet those goals"). The owner has not read it.

## What was wrong

When sync looks for the place in code where a value stands, a stylesheet that is not the component's
alone is not tried. The report names each such file, with the lines where the value stands and why
the file is not the component's.

On a library, the value is often a resting one: `0px`, `transparent`, `flex-start`, `visible`. Most of
the library's stylesheets use it. Radix Themes' Badge settled with the kit as the truth (2026-12-15)
had 76 such lines in "Needs attention", one for each file and value (`inset.css`, `margin.css`,
`data-list.css` …). The four lines a person had to act on stood among them.

## Decision

**Where more than three stylesheets that are not the component's alone use one value, the report
says it in one line: the value, how many files, and the first three. Where one such file uses more
than three of the other values asked for, that is one line too: the file, how many values, the first
three, and why it is not the component's.**

- The second is a library's token file: Radix's `color.css` has every color's `-contrast` and `-surface`,
  50 lines in the Badge's report.
- What is left keeps a line each, with the lines in the file and the reason, as before.
- This is the same fold 0151 makes for props not carried.

## What it does not do

- It does not decide that any of those files is the place to change. As before, nothing is tried there.
