# 0066: a big write to Figma gets more time

Date: 2026-12-10. The agent's call, under the goal for a private beta. Not read by
the owner yet.

## What was seen

The CLI waits 120 seconds for any answer from the plugin. Figma makes and draws
about one variant a second with its window in view. So a first draw of a set with
more than about a hundred variants ends with `the plugin did not answer within 120
seconds`, while Figma goes on drawing: the set is there afterwards, half bound to
nothing, and the contract does not know it. Two of the first twenty real components
met this (a checkbox at 702 variants before its props were cut, a button at 480).
A button of a real system has hundreds of variants as a rule.

## Decision

1. The wait for a write grows with the write: 120 seconds, and 2 seconds more for
   each variant the write makes (a new set: every combination of its variant
   properties) or draws (a look: each variant it names).
2. A read still gets 120 seconds, and so does a write that makes and draws nothing.
3. The line that says the plugin did not answer names the seconds it waited.
4. Nothing else changes: one write is still one message, and a plugin that is gone
   is still said at once.

## Why not the others

- **The plugin says it is still at work, and the wait starts again.** It is the
  better answer, and a change to the plugin, its window and the protocol. Kept for
  when a wait by size turns out wrong.
- **Draw a set in pieces.** A set has to have every combination to be a set, so a
  piece is no valid state to stop in.
- **A key in the setup file.** Nobody should have to learn a number for this.

## What it costs

A plugin that hangs on a big write is waited for longer: 480 variants, 18 minutes.
Ctrl-C ends the command as before.
