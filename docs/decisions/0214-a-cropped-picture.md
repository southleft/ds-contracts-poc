# 0214. A cropped picture

- **Date:** 2026-12-14
- **Decided by:** the agent
- **Status:** decided

## What is wrong

A kit's avatar shows a photo that the designer moved in its frame with Figma's crop. The look had three
words for a picture: it covers its box from the middle, fits in it, or is repeated. A crop was none of them,
so the fill read can't compare and the written avatar was empty in 216 of 648 variants. In code the same is
`background-size: cover` with `background-position: top`, or an `img` with `object-position`: both read
can't compare as well.

## What was decided

- A picture larger than its box, or as large, that leaves none of the box free, is said with the size it is
  drawn at and the place it stands at, in percents of the box, as CSS has them:
  `url(src/Avatar/photo.png#<hash>) 100% 147.49% at 50% 0%`. Along a side where the picture is as long as the box, the
  place is `50%`: it moves nothing there.
- "Covers" stays the word for one that covers from the middle in its own shape, where a side says so.
- Figma has it as a crop. A crop that is turned, or shows room beside the picture, stays can't compare.
- A crop's numbers are of the box's shape. A component whose box changes its shape has one value for each
  shape, as it has for anything else that changes with an option.
