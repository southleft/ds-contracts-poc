# 0190. In the pictures, letters are as thick as Figma draws them

- **Date:** 2026-12-13
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`thick letters`. On a Mac a browser thickens letters as it paints them, light ones on dark most of
all. Figma does not. The kit's Code set and the component written from it are the same in shape, color
and words, and 4 of 144 variants were said to look different for that alone (seen on 2026-12-13).

## What was decided

While the pictures are taken, the page is told not to thicken letters
(`-webkit-font-smoothing: antialiased`), whatever the component's styles say. That is how Figma paints
them. It changes no size and no place, and it is for the pictures only: the look is read before.
Nothing is lost by it: the tool does not carry how letters are smoothed, and Figma has no word for it.
