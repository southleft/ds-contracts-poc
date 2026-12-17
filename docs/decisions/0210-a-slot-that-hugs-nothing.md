# 0210. A slot that hugs nothing

- **Date:** 2026-12-14
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`change height of slot from own to hug`. A kit's hover card shows a stand-in in its slot: a component
of 250 by 250 with nothing in its layout. In the card the designer set the stand-in to hug, so that what
is put there later decides the height. A frame in Figma that hugs nothing keeps whatever height it had:
300 in one variant, 750 in another set.

## What was decided

- Where an instance hugs and has nothing in its layout to hug, it is as large as it stands, as a frame
  is (0080). It read "hug" before, which no component of one size in code can be.
- In a slot it reads "own": as large as what is given there makes itself. The height the stand-in was
  left at is no height for what comes in its place, and a component written with it would hold every
  content to 300 pixels. The report says so under "Not carried", with the size Figma has, since the two
  pictures then differ in that.
