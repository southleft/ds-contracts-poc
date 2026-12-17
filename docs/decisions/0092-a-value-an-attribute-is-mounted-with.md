# 0092: A value an attribute is mounted with

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), on the fifth real system read from a clean start. Not read by the
owner yet.

## What was seen

A prop that is an attribute is named in the setup file and mounted with nothing
([0063](0063-a-prop-that-is-an-attribute.md)). For most that is right: a link
without an address still looks like the link. For some the component shows
nothing without it. That system's Avatar is an `<img>`, and its picture is its
`src`: the set drawn from it was an empty frame, "0 differ", and the report's
only word was `its picture is no file of the bundle, and is not carried`.

The tool cannot know what a picture component should show. The system does.

## Decision

**The setup file can say what an attribute is mounted with**, under
`code.samples`:

```json
"samples": { "src": "src/samples/face.png", "href": "#" }
```

- A prop named there is an attribute: not carried, as one named under
  `code.attributes`. Every component that declares it is mounted with the value,
  in every combination. A component that does not declare it is not given it.
- A value that is the path of a picture file in the setup file's folder is given
  as the picture itself. The reader then has its bytes, as it has those of a
  picture a component imports: an `<img>` that shows it is read with its picture,
  the contract names the file, and Figma is sent the bytes.
- Any other value is given as the text it is.

The tool names no sample itself.

## What it does not do

- One value for a prop, for every component that has it. A component that needs
  another picture than the rest is not served.
- A prop that is carried (a text that is shown, an option) takes no sample: its
  values are the contract's.
- A picture over the size limit is named and not sent, as any other.
