# 0044. Harder edges: the bridge, names and paths

Date: 2026-12-06. A security review of the stack, read-only, reported these. None was a
high finding. The owner's coordinator set what is built and what is not; those terms are
marked. What is not marked is the agent's call, listed in `docs/design.md` under "Calls
the owner has not confirmed". The owner has not read this record.

Two findings of that review, where a name from a contract became code or rules in a file
the tool writes, are fixed in the pieces they live in
([0039](0039-a-component-from-a-template.md),
[0040](0040-the-look-of-a-new-component.md)). This record is for what lives in older
code.

## Decision (the coordinator's terms)

- **A `hello` that is wrong does not end the command.** A client from another build, or
  one that gives no file key, has its socket closed, and the CLI keeps waiting, as it
  does for a plugin on another file. Any local program could end a command that way,
  and needed no key for it. If nobody right comes in time, the reason names what came.
- **The window forwards only what the CLI may send:** `read`, `apply` and `press`.
  `copy`, `paste` and `ready` are the window's own messages to the plugin's main thread
  and were handled before the file is checked. They cannot come over the socket any
  more.
- **A token's name is checked as a name before it is written as `var(--...)`:** letters,
  digits, `_` and `-`. Any other is not written, in a new stylesheet or by a token
  swap, and the value stays `By hand`.
- **A picture's path and `bindings.code.file` are held to the setup file's folder after
  they are resolved**, not by how they start: `a/../../x.png` is outside.
- **Names from Figma and from contracts are printed without control characters.** One
  place prints every line; there each control character but the line break becomes
  `?`.

## Not built (the coordinator's terms)

- **A secret shared by the CLI and the plugin.** The design accepts in writing that
  another program on the machine can pose as the plugin. Changing that is the owner's.
  The design's words are brought up to date: with `code.create`, what a poser says can
  become a new component and its stylesheet.

## Asked for, and not possible as asked

- **The plugin dialing `127.0.0.1` in place of `localhost`.** The CLI listens on
  `127.0.0.1` alone; under the name, another program on `[::1]` might get the plugin.
  The coordinator's term was to change the address in the window's code and in the
  manifest together, and to see the loop still connect. Seen in Figma on 2026-12-06:
  with `ws://127.0.0.1:9410` added to the manifest's `devAllowedDomains`, the plugin
  stopped, and it did not come back when the line was taken out again; a person has to
  run it again. Figma's documentation gives `localhost` patterns for a development
  server and none with an address. So the manifest and the window's code are as they
  were. What would close the same gap from the other end, and is not built: the CLI
  listening on `[::1]` as well, so that no other program can.

## Listed, not fixed (the coordinator's terms)

- **A symlinked folder on the way to a new file is followed**, so a new component can
  land outside the setup file's folder. It never replaces a file.
- **`code.browser` is run as given.** A setup file names a program, so a setup file
  from someone else is to be treated like code.

## Changing it

A new numbered record in this folder.
