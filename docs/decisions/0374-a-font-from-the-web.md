# 0374: A font from the web

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`a font a stylesheet takes from the web, named as one the machine lacks`. Contentful's Forma 36 and NAV's Aksel both declare their font
with `@font-face` from their own servers. The reader's page takes nothing from the web (0313), so the font never came, and every report
began `This machine does not have the font "Geist Sans"`: true of the page, and wrong about what to do. Installing the font on the machine
changes nothing; a stylesheet that declares the same family from the project's own files does. Two of three new users found that only by
trying.

## The decision

Where every `@font-face` the page has for a lacking family takes it from a web address, the line says so and what to do: name in
`code.styles` a stylesheet that declares the family, its weights and styles, from files in the project. The page tells it (`fetched`, beside
`missing` in `render.ts`), and the report says it (`said` in `report.ts`). The guide has the step.
