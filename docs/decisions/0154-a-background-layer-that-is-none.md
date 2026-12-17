# 0154. A background layer that is `none`

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it.

**Status: decided. It adds no line of source, so it is built in `main`.** This
record was written before any code for it.

## What was seen

The sixteenth system (2026-12-13), daisyUI 5.8 on Tailwind 4, gives its
buttons, alerts, check boxes and toggles two background layers, the second a
grain a theme can switch on:

    background-image: none, var(--fx-noise);

In its default theme both are `none`, and a browser gives back `none, none`.
The tool read a background of one `none` as no background, and of two as a
background it has no word for:

    background-image of root (60 of 300 combinations) (code: its background is
    not a picture of the bundle or a gradient along a line or around the
    middle (none))

Four of its five components had the line, in every combination with a fill.

## Decision

**A layer of a background that is `none` draws nothing and is left out.** The
other layers keep their own size, repeat and place, which a stylesheet gives
in the order of all the layers, the `none` ones counted.

## One more, seen with the first

With the `none` layers left out, the same four components read can't compare
one line further on. The grain is a picture (`--fx-noise` is an SVG in a data
URL), and a theme switches it on by its size:

    background-size: auto, calc(var(--noise) * 100%);

With `--noise: 0`, the default, the picture is `0%` wide and draws nothing.

**A layer of a background whose size is nothing (`0px` or `0%` wide) draws
nothing and is left out too.**

## What it does to a contract that exists

A component with such a background read can't compare there, and now reads no
picture, or the pictures its other layers are. Status is run in every beta
folder to see which have one.
