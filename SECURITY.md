# Security

## Report a problem privately

Do not open a public issue for a security problem. Report it on GitHub instead: on the
repository's **Security** tab, choose **Report a vulnerability**. Only the maintainers
see it.

Say what the problem is, how to make it happen, and what someone could do with it. You
will get an answer within a week. Once it is fixed, the release notes say so, and name
you if you want.

## Which versions

The project is in public beta. Only the newest release gets fixes. Build from `main` or
take the newest release on GitHub.

## What the tool does on your machine

These are the places where it can matter. A report about any of them is welcome.

- **The CLI runs your components.** To read a component's look, `dsc` bundles the
  component with esbuild and renders it in a headless Chrome, Chromium or Edge, on a
  profile of its own that it removes again. Your component's code runs there, as it
  would in your own app or tests. So do scripts named in `code.plugins` in your
  `dsc.config.json`. Run the tool only on code you trust, as you would a build.
- **The page it renders in is kept offline.** Requests from the page to the web are
  blocked. Files the setup names under `code.serve` are given to it from your folder.
- **The CLI and the plugin talk on your own machine.** While a command runs, the CLI
  listens on port 9410 of `127.0.0.1` only, and turns away a connection from a web page:
  only the plugin's window may connect. The plugin's manifest allows that address and no
  other. Nothing is sent to any other machine.
- **The plugin writes to one Figma file.** It answers only for the file it was started
  in, and the CLI refuses to work with a file other than the one the setup file names.
- **It writes to your source files** where `dsc sync --apply` carries a change from
  Figma to code, and only after a render shows the change does what was asked and
  nothing else. `dsc sync` without `--apply` writes nothing.

No model, no telemetry and no account are part of the tool.
