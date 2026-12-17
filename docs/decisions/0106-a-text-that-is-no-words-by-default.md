# 0106: A text that is no words by default is named in the report

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), on the second system's RadioButton, found by `dsc status` in every
folder after 0105 and a look at the set beside a browser. Not read by the owner
yet.

## What was seen

The RadioButton's code says `labelText = ''`, and with no words it renders no
element for the label: the circle then stands in the middle of the component.
The tool mounts every text prop with sample words, so that it can find the
element that shows them. It read the look of a radio with a label (the circle
at one end, the label filling the rest), and drew that, with the contract's
default, no words, in the text layer: a circle at one end of an empty box,
where the browser has it in the middle. The report said "0 differ" and nothing
else.

## The decision

A text prop whose default in code is no words gets a line under "Not carried":
its look is read with sample words, and with no words the component can look
different. One line in the React reader (`readComponent`); nothing else changes.

## What it does not do

The look with no words is not read and not drawn. A person who wants the set to
show the component with a label writes the words under the prop's `default` in
the contract (0099), which sync then also writes to code. Reading the component
once more with the text left out, as is done for an option with no default
written (0055), is not built.
