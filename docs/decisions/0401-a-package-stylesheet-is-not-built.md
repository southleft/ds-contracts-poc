# 0401: A package's stylesheet is not built

**Status:** decided by the agent on 2026-12-18, under the owner's standing word to make the calls.

## What was wrong

`a package's stylesheet read as a stale build`. Equinor's EDS asks every app to load its tokens stylesheet from `@equinor/eds-tokens`.
A beta user named it by its path in `node_modules`, in a project kept in git. Git passes over `node_modules`, so 0073 took the file for
one the project's build makes, and every component read "was made before … Build the stylesheet again": no look, and five contracts
written with nothing in them.

## The decision

A stylesheet with `node_modules` among the folders of its path is a package's, and never one this project builds (`built` in
`loadConfig`). Everything else 0073 says stays.
