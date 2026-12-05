#!/usr/bin/env node

import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_OUTPUT = path.join(ROOT, "dist", "release-candidate");
const PACKAGES = [
  {
    directory: "packages/schema",
    // Reviewed 2026-10-06: rigid-instance allocation, state presence and solid
    // fill schemas are imported/re-exported by contract-schema and index.
    // Their pure runtime modules and declarations are required by consumers.
    // Reviewed 2026-10-01: schema validation and both emitters import the pure
    // absolute-geometry domain. Its runtime and declaration are public dependencies.
    // Reviewed 2026-10-01: contract-schema imports the pure native LINE domain;
    // its runtime and declaration must accompany installed schema validation.
    // Reviewed 2026-08-23 for schema 17: dist/migrate.* (the v16 → v17 codemod) ships.
    // Reviewed 2026-08-25 for schema 19 (REQUIRED FACTS): dist/archetype.* ships.
    // It is the archetype vocabulary itself — the 20 classes plus `none`, the
    // name-map `ds-contracts migrate` seeds from, and `resolveArchetype`, which
    // is the declared/name-mapped/unmapped rule. contract-schema.ts re-exports
    // it so `archetype` can be spelled by every existing import path, and the
    // required-facts referee in @ds-contracts/core reads it. A consumer that
    // validates a v19 contract needs the enum, so this is public surface by
    // intent, not a build artifact that leaked.
    // Reviewed 2026-09-20: contract-schema imports/re-exports the pure filled
    // and stroked path validators. Their runtime modules and declarations
    // must ship so installed consumers can load and validate path contracts.
    // Reviewed 2026-10-08: contract-schema imports/re-exports the pure
    // witnessed vector-stroke domain. Installed validation and surface guards
    // require its runtime module and declaration alongside contract-schema.
    // Reviewed 2026-10-15: contract-schema imports the complete text-tuple
    // validator; installed consumers need its runtime and declaration.
    // Reviewed 2026-10-26: contract-schema imports/re-exports the ordered
    // fill-stack schema and helpers; installed validation requires both files.
    // Reviewed 2026-10-29: the schema package also builds the pure rigid and
    // axis-reflected path predicates shared by REST import and source-plane
    // lowering. Include their runtime modules and matching declarations.
    expected: [
      "README.md",
      "contract.schema.json",
      "dist/absolute-geometry.d.ts",
      "dist/absolute-geometry.js",
      "dist/archetype.d.ts",
      "dist/archetype.js",
      "dist/axis-reflected-filled-path.d.ts",
      "dist/axis-reflected-filled-path.js",
      "dist/contract-schema.d.ts",
      "dist/contract-schema.js",
      "dist/filled-path.d.ts",
      "dist/filled-path.js",
      "dist/fill-stack.d.ts",
      "dist/fill-stack.js",
      "dist/index.d.ts",
      "dist/index.js",
      "dist/instance-affine.d.ts",
      "dist/instance-affine.js",
      "dist/rigid-filled-path.d.ts",
      "dist/rigid-filled-path.js",
      "dist/solid-fill-binding.d.ts",
      "dist/solid-fill-binding.js",
      "dist/solid-fill-composition.d.ts",
      "dist/solid-fill-composition.js",
      "dist/solid-fill-paint.d.ts",
      "dist/solid-fill-paint.js",
      "dist/state-presence.d.ts",
      "dist/state-presence.js",
      "dist/migrate.d.ts",
      "dist/migrate.js",
      "dist/native-line.d.ts",
      "dist/native-line.js",
      "dist/stroked-path.d.ts",
      "dist/stroked-path.js",
      "dist/scalar-text-size-input.d.ts",
      "dist/scalar-text-size-input.js",
      "dist/text-appearance.d.ts",
      "dist/text-appearance.js",
      "dist/text-by-combination.d.ts",
      "dist/text-by-combination.js",
      "dist/validate.d.ts",
      "dist/validate.js",
      "dist/vector-stroke.d.ts",
      "dist/vector-stroke.js",
      "package.json",
    ],
  },
  {
    directory: "packages/core",
    // Reviewed 2026-10-06: validation/CSS depend on child paint order, text
    // state targeting, instance sizing/strokes, composed shadows and fill bindings. The
    // affine token referee is shared with both emitters; its effective-size
    // composition helper is also required by installed validation. These pure helpers
    // ship with matching declarations; the exact file-set guard stays intact.
    // Reviewed 2026-09-26: validation and CSS emission import the pure
    // component-placement domain/referee (no I/O); both files must ship.
    // Reviewed 2026-09-22: shared contract validation imports selection.js;
    // its runtime and declarations keep installed validation equivalent.
    // Reviewed 2026-09-21: validation and CSS emission import the shared
    // joint-token referee/serializer; its runtime and declarations must ship.
    // Reviewed 2026-09-17: css.js imports this pure CSS identifier serializer;
    // both its runtime module and declaration belong in the installed package.
    // Reviewed 2026-09-15: the public emitter context imports the pure runtime
    // binding types and unsupported-target guard. No source artifact is packed.
    // Reviewed 2026-08-23 for slice 3 (the cheap pure siblings: figma-names,
    // canvas-code-plan, emit-tokens-css, grid-css joined the package).
    // Reviewed 2026-08-25 for schema 19 (REQUIRED FACTS): dist/required-facts.*
    // ships — it IS the referee (`checkRequiredFacts`), and the plugin engine
    // and `figma bundle` both refuse through it, so a consumer minting outside
    // this repo needs it to get the same refusals rather than a silent mint.
    // Reviewed 2026-08-23 for fix round 1: prop-collision + its @types/react table ship.
    // Reviewed 2026-08-22 for slice 2 (anatomy / elements / grid / validate / css
    // joined the package — the analysis half of emit-react).
    expected: [
      "README.md",
      "dist/composed-fill-shadow.d.ts",
      "dist/composed-fill-shadow.js",
      "dist/child-paint-order.d.ts",
      "dist/child-paint-order.js",
      "dist/instance-affine-composition.d.ts",
      "dist/instance-affine-composition.js",
      "dist/instance-affine-tokens.d.ts",
      "dist/instance-affine-tokens.js",
      "dist/instance-fill-composition.d.ts",
      "dist/instance-fill-composition.js",
      "dist/instance-inside-stroke.d.ts",
      "dist/instance-inside-stroke.js",
      "dist/instance-intrinsic-size.d.ts",
      "dist/instance-intrinsic-size.js",
      "dist/solid-fill-binding-tokens.d.ts",
      "dist/solid-fill-binding-tokens.js",
      "dist/text-state-target.d.ts",
      "dist/text-state-target.js",
      "dist/anatomy.d.ts",
      "dist/anatomy.js",
      "dist/canvas-code-plan.d.ts",
      "dist/canvas-code-plan.js",
      "dist/contract-provenance.d.ts",
      "dist/contract-provenance.js",
      "dist/css-identifier.d.ts",
      "dist/css-identifier.js",
      "dist/css.d.ts",
      "dist/css.js",
      "dist/elements.d.ts",
      "dist/elements.js",
      "dist/emit-tokens-css.d.ts",
      "dist/emit-tokens-css.js",
      "dist/emitter.d.ts",
      "dist/emitter.js",
      "dist/figma-names.d.ts",
      "dist/figma-names.js",
      "dist/grid-css.d.ts",
      "dist/grid-css.js",
      "dist/grid.d.ts",
      "dist/grid.js",
      "dist/index.d.ts",
      "dist/index.js",
      "dist/component-placement.d.ts",
      "dist/component-placement.js",
      "dist/joint-tokens.d.ts",
      "dist/joint-tokens.js",
      "dist/naming.d.ts",
      "dist/naming.js",
      "dist/prop-collision.d.ts",
      "dist/prop-collision.js",
      "dist/prop-collision.table.d.ts",
      "dist/prop-collision.table.js",
      "dist/required-facts.d.ts",
      "dist/required-facts.js",
      "dist/runtime-emission.d.ts",
      "dist/runtime-emission.js",
      "dist/selection.d.ts",
      "dist/selection.js",
      "dist/tokens.d.ts",
      "dist/tokens.js",
      "dist/validate.d.ts",
      "dist/validate.js",
      "package.json",
    ],
  },
  {
    directory: "packages/cli",
    // react-to-figma's three step bundles, the reader's pinned image folder and the plugin's pinned driver (--write) ship
    // beside cli.js (packages/cli/build.mjs).
    expected: [
      "README.md",
      "dist/cli.js",
      "dist/mcp.js",
      "dist/caller-tree.mjs",
      "dist/figma-dump.plugin.js",
      "dist/figma-capture.plugin.js",
      "dist/generation-resources.mjs",
      "dist/computed.js",
      "dist/react-to-figma-driver.js",
      "dist/react-to-figma.js",
      "dist/roundtrip.js",
      "dist/review.js",
      "dist/review.css",
      "dist/source-preview-runtime.js",
      "dist/source-preview-service.js",
      "dist/source-preview-frame.js",
      "dist/source-preview-purify.js",
      "dist/source-preview-renderer.js",
      "dist/storybook-contracts.js",
      "dist/storybook-local.js",
      "dist/storybook-reader-image/Dockerfile",
      "dist/storybook-reader-image/fonts.conf",
      "dist/storybook-reader.js",
      "examples/roundtrip-checkbox.json",
      "package.json",
    ],
  },
  {
    directory: "packages/emitter-web-components",
    expected: ["README.md", "dist/index.d.ts", "dist/index.js", "package.json"],
  },
];

const GATES = [
  {
    name: "build-schema",
    command: ["npm", "--prefix", "packages/schema", "run", "build"],
  },
  {
    name: "build-core",
    command: ["npm", "--prefix", "packages/core", "run", "build"],
  },
  // build-cli and build-emitter run BEFORE typecheck-root: the root tsc
  // resolves @ds-contracts/emitter-web-components (and the cli lib) by their
  // built dist/*.d.ts — typechecking first on a fresh checkout is TS2307.
  {
    name: "build-cli",
    command: ["npm", "--prefix", "packages/cli", "run", "build"],
  },
  {
    name: "build-emitter",
    command: [
      "npm",
      "--prefix",
      "packages/emitter-web-components",
      "run",
      "build",
    ],
  },
  {
    name: "test-v1-definition",
    command: ["npm", "run", "test:v1-definition"],
  },
  {
    name: "v1-definition",
    command: ["npm", "run", "v1:definition:check"],
  },
  { name: "typecheck-root", command: ["npm", "run", "typecheck"] },
  {
    name: "typecheck-github-scripts",
    command: ["npx", "tsc", "--noEmit", "-p", ".github/scripts/tsconfig.json"],
  },
  {
    name: "typecheck-cli",
    command: ["node", "node_modules/typescript/bin/tsc", "-p", "packages/cli/tsconfig.json", "--noEmit"],
  },
  {
    name: "typecheck-schema",
    command: ["node", "node_modules/typescript/bin/tsc", "-p", "packages/schema/tsconfig.json", "--noEmit"],
  },
  {
    name: "typecheck-core",
    command: ["node", "node_modules/typescript/bin/tsc", "-p", "packages/core/tsconfig.json", "--noEmit"],
  },
  {
    name: "typecheck-emitter",
    command: ["node", "node_modules/typescript/bin/tsc", "-p", "packages/emitter-web-components/tsconfig.json", "--noEmit"],
  },
  {
    name: "typecheck-worker",
    command: ["npm", "--prefix", "workers/assist", "run", "typecheck"],
  },
  {
    name: "typecheck-playground",
    command: ["node", "node_modules/typescript/bin/tsc", "--noEmit", "-p", "playground/tsconfig.json"],
  },
  {
    name: "typecheck-dashboard",
    command: ["node", "node_modules/typescript/bin/tsc", "--noEmit", "-p", "dashboard/tsconfig.json"],
  },
  { name: "typecheck-site", command: ["node", "node_modules/typescript/bin/tsc", "--noEmit", "-p", "site/tsconfig.json"] },
  {
    name: "test-cli",
    command: ["npm", "--prefix", "packages/cli", "run", "test"],
  },
  {
    name: "test-worker",
    command: ["npm", "--prefix", "workers/assist", "run", "test"],
  },
  { name: "test-playground", command: ["npm", "run", "test:playground"] },
  {
    name: "generation-atomic",
    command: ["npm", "run", "generation:atomic:check"],
  },
  {
    name: "contract-provenance",
    command: ["npm", "run", "provenance:check"],
  },
  {
    name: "static-empty-content",
    command: ["npm", "run", "static:empty-content:check"],
  },
  {
    name: "parity-variant-drift",
    command: ["npm", "run", "variant-drift:check"],
  },
  {
    name: "parity-snapshot-schema",
    command: ["npm", "run", "snapshot:schema:check"],
  },
  {
    name: "parity-token-snapshot",
    command: ["npm", "run", "tokens:snapshot:check"],
  },
  {
    name: "audit-production",
    command: ["node", "scripts/audit-dependencies.mjs", "--production"],
  },
  {
    name: "audit-all-dependencies",
    command: ["node", "scripts/audit-dependencies.mjs"],
  },
];

function refuse(message) {
  throw new Error(`REFUSED: ${message}`);
}

function runGit(args, options = {}) {
  return execFileSync("git", args, {
    cwd: ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    ...options,
  }).trim();
}

function parseArguments() {
  const args = process.argv.slice(2);
  let output = DEFAULT_OUTPUT;
  let check = false;
  let selfTest = false;
  let verifyArtifacts = false;
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === "--check") {
      check = true;
    } else if (argument === "--self-test") {
      selfTest = true;
    } else if (argument === "--verify-artifacts") {
      verifyArtifacts = true;
    } else if (argument === "--output") {
      const value = args[index + 1];
      if (!value) refuse("--output requires a directory.");
      output = path.resolve(ROOT, value);
      index += 1;
    } else {
      refuse(`unknown argument ${JSON.stringify(argument)}.`);
    }
  }
  return { check, output, selfTest, verifyArtifacts };
}

function assertCleanCheckout() {
  const dirty = runGit(["status", "--porcelain=v1", "--untracked-files=all"]);
  if (dirty) {
    refuse(
      `release candidates require a clean checkout; found:\n${dirty
        .split("\n")
        .slice(0, 20)
        .map((line) => `  ${line}`)
        .join("\n")}`,
    );
  }
}

function assertIgnoredOutput(output) {
  const relative = path.relative(ROOT, output);
  if (
    !relative ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative)
  ) {
    refuse("output must be a directory inside the repository.");
  }
  const probe = path
    .join(relative, ".release-candidate-output")
    .split(path.sep)
    .join("/");
  const result = spawnSync(
    "git",
    ["check-ignore", "--quiet", "--no-index", probe],
    {
      cwd: ROOT,
      stdio: "ignore",
    },
  );
  if (result.status !== 0) {
    refuse(`output directory ${relative} is not ignored by git.`);
  }
}

function readJson(file) {
  return JSON.parse(readFileSync(file, "utf8"));
}

function packageMetadata() {
  return PACKAGES.map(({ directory }) => {
    const manifest = readJson(path.join(ROOT, directory, "package.json"));
    if (
      typeof manifest.name !== "string" ||
      typeof manifest.version !== "string"
    ) {
      refuse(`${directory}/package.json has no string name/version.`);
    }
    return { directory, name: manifest.name, version: manifest.version };
  });
}

function validateSourcePackageFiles() {
  for (const pkg of PACKAGES) {
    for (const expected of pkg.expected.filter(
      (file) => !file.startsWith("dist/"),
    )) {
      const absolute = path.join(ROOT, pkg.directory, expected);
      if (!existsSync(absolute) || !lstatSync(absolute).isFile()) {
        refuse(
          `${pkg.directory} is missing expected package source ${expected}.`,
        );
      }
    }
  }
}

function validateGateConfiguration() {
  const names = new Set();
  for (const gate of GATES) {
    if (names.has(gate.name)) refuse(`duplicate gate name ${gate.name}.`);
    names.add(gate.name);
    if (gate.command[0] !== "npm") continue;

    const prefixIndex = gate.command.indexOf("--prefix");
    const directory =
      prefixIndex === -1
        ? ROOT
        : path.join(ROOT, gate.command[prefixIndex + 1]);
    const runIndex = gate.command.indexOf("run");
    const script = gate.command[runIndex + 1];
    const manifestPath = path.join(directory, "package.json");
    if (
      runIndex === -1 ||
      !script ||
      !existsSync(manifestPath) ||
      !readJson(manifestPath).scripts?.[script]
    ) {
      refuse(`${gate.name} does not resolve to an existing npm script.`);
    }
  }
}

function runGate(gate) {
  const [file, ...args] = gate.command;
  console.log(`\n━━ ${gate.name}: ${gate.command.join(" ")}`);
  const result = spawnSync(file, args, {
    cwd: ROOT,
    env: { ...process.env, CI: "true" },
    stdio: "inherit",
  });
  const status =
    result.error || result.status !== 0 || result.signal ? "failed" : "passed";
  return {
    name: gate.name,
    command: gate.command,
    status,
    exitCode: result.status,
    signal: result.signal,
    error: result.error?.message,
  };
}

function listFiles(root, relative = "") {
  const files = [];
  for (const entry of readdirSync(path.join(root, relative), {
    withFileTypes: true,
  }).sort((a, b) => a.name.localeCompare(b.name))) {
    const nested = path.join(relative, entry.name);
    if (entry.isDirectory()) {
      files.push(...listFiles(root, nested));
    } else if (entry.isFile() && lstatSync(path.join(root, nested)).isFile()) {
      files.push(nested.split(path.sep).join("/"));
    } else {
      refuse(`packed entry ${nested} is not a regular file.`);
    }
  }
  return files;
}

function sha256(file) {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

function safePackFilename(output) {
  let result;
  try {
    result = JSON.parse(output);
  } catch {
    refuse("npm pack did not return JSON.");
  }
  const record = result?.[0];
  const filename = record?.filename;
  if (
    typeof filename !== "string" ||
    filename !== path.basename(filename) ||
    !filename.endsWith(".tgz")
  ) {
    refuse("npm pack did not return a safe tarball filename.");
  }
  if (
    !Array.isArray(record.files) ||
    record.files.some(
      (file) =>
        !file || typeof file !== "object" || typeof file.path !== "string",
    )
  ) {
    refuse("npm pack JSON did not contain a complete file list.");
  }
  return {
    filename,
    files: record.files.map(({ path: file }) => file).sort(),
  };
}

function assertExactFileSet(label, actualFiles, expectedFiles) {
  const actual = [...new Set(actualFiles)].sort();
  const expected = [...new Set(expectedFiles)].sort();
  const missing = expected.filter((file) => !actual.includes(file));
  const extra = actual.filter((file) => !expected.includes(file));
  if (missing.length || extra.length) {
    refuse(
      `${label} file set differs from the reviewed allowlist` +
        `${missing.length ? `; missing: ${missing.join(", ")}` : ""}` +
        `${extra.length ? `; extra: ${extra.join(", ")}` : ""}.`,
    );
  }
}

function runFileSetSelfTest() {
  const expected = ["README.md", "dist/index.js", "package.json"];
  assertExactFileSet("baseline fixture", [...expected], expected);
  for (const extra of [
    ".env.production",
    "coverage/coverage-final.json",
    "dist/index.js.map",
  ]) {
    let refused = false;
    try {
      assertExactFileSet("extra-file fixture", [...expected, extra], expected);
    } catch (error) {
      refused =
        error instanceof Error &&
        error.message.includes("extra:") &&
        error.message.includes(extra);
    }
    if (!refused) throw new Error(`extra-file fixture was accepted: ${extra}`);
  }
  console.log(
    "✔ RC allowlist self-test: credential, coverage, and source-map extras all refused",
  );
}

function packPackage(pkg, destination) {
  const first = path.join(destination, "first");
  const second = path.join(destination, "second");
  mkdirSync(first, { recursive: true });
  mkdirSync(second, { recursive: true });

  const pack = (target) =>
    safePackFilename(
      execFileSync(
        "npm",
        ["pack", "--json", "--pack-destination", target, `./${pkg.directory}`],
        {
          cwd: ROOT,
          encoding: "utf8",
          stdio: ["ignore", "pipe", "pipe"],
        },
      ),
    );
  const packedFirst = pack(first);
  const packedSecond = pack(second);
  if (packedFirst.filename !== packedSecond.filename) {
    refuse(`${pkg.name} produced different filenames across two npm packs.`);
  }
  const expected = PACKAGES.find(
    ({ directory }) => directory === pkg.directory,
  ).expected;
  assertExactFileSet(
    `${pkg.name} first npm pack manifest`,
    packedFirst.files,
    expected,
  );
  assertExactFileSet(
    `${pkg.name} second npm pack manifest`,
    packedSecond.files,
    expected,
  );

  const archive = path.join(first, packedFirst.filename);
  const repeatedArchive = path.join(second, packedSecond.filename);
  const digest = sha256(archive);
  if (digest !== sha256(repeatedArchive)) {
    refuse(`${pkg.name}@${pkg.version} npm pack output is not deterministic.`);
  }

  const extract = path.join(destination, "extract");
  mkdirSync(extract);
  execFileSync("tar", ["xzf", archive, "-C", extract], { stdio: "ignore" });
  const packageRoot = path.join(extract, "package");
  if (!existsSync(packageRoot))
    refuse(`${pkg.name} tarball has no package root.`);
  const actual = listFiles(packageRoot);
  assertExactFileSet(`${pkg.name} extracted tarball`, actual, expected);

  const finalArchive = path.join(
    path.dirname(path.dirname(destination)),
    packedFirst.filename,
  );
  writeFileSync(finalArchive, readFileSync(archive), { flag: "wx" });
  return {
    package: pkg.name,
    version: pkg.version,
    filename: path.basename(finalArchive),
    sha256: digest,
    size: lstatSync(finalArchive).size,
    files: actual,
  };
}

function npmVersion() {
  return execFileSync("npm", ["--version"], {
    cwd: ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

function writeJson(file, value) {
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, {
    encoding: "utf8",
    flag: "wx",
  });
}

// Read-only handoff guard: expected digests travel as job outputs, not in the download.
function verifyReleaseArtifacts(output) {
  const { RC_COMMIT, RC_MANIFEST_SHA256, RC_PROVENANCE_SHA256 } = process.env;
  if (!/^[a-f0-9]{40}$/.test(RC_COMMIT ?? "") || RC_COMMIT !== runGit(["rev-parse", "HEAD"]))
    refuse("artifact commit must match the checked-out commit.");
  for (const [file, digest] of [["manifest.json", RC_MANIFEST_SHA256], ["provenance.json", RC_PROVENANCE_SHA256]]) {
    const absolute = path.join(output, file);
    if (!/^[a-f0-9]{64}$/.test(digest ?? "") || !lstatSync(absolute).isFile() || sha256(absolute) !== digest)
      refuse(`${file} differs from the build job's digest.`);
  }
  const packages = packageMetadata();
  for (const pkg of [readJson(path.join(ROOT, "package.json")), ...packages])
    if (!/-rc\.\d+$/.test(pkg.version)) refuse(`${pkg.name} is not an RC version.`);
  const provenance = readJson(path.join(output, "provenance.json"));
  const gates = [...GATES,
    { name: "clean-after-build", command: ["git", "status", "--porcelain=v1", "--untracked-files=no"] },
    { name: "package-release-artifacts", command: ["npm", "pack", "<four publishable workspaces>"] },
  ];
  if (provenance.schemaVersion !== 1 || provenance.commit !== RC_COMMIT || provenance.dirty !== "" ||
      provenance.node !== `v${readFileSync(path.join(ROOT, ".nvmrc"), "utf8").trim()}` || provenance.npm !== "10.8.2" ||
      provenance.result !== "passed" || JSON.stringify(provenance.packages) !== JSON.stringify(packages) ||
      !Array.isArray(provenance.gates) || provenance.gates.length !== gates.length ||
      gates.some((gate, index) => {
        const actual = provenance.gates[index];
        return !actual || actual.name !== gate.name || actual.status !== "passed" || actual.exitCode !== 0 ||
          actual.signal !== null || actual.error || JSON.stringify(actual.command) !== JSON.stringify(gate.command);
      })) refuse("release provenance is incomplete or does not match this build.");
  const filenames = packages.map(({ name, version }) => `${name.replace(/^@/, "").replaceAll("/", "-")}-${version}.tgz`);
  const manifest = readJson(path.join(output, "manifest.json"));
  if (manifest.algorithm !== "sha256" || !Array.isArray(manifest.artifacts) ||
      manifest.artifacts.length !== filenames.length || new Set(manifest.artifacts.map(a => a.filename)).size !== filenames.length)
    refuse("artifact manifest must contain exactly four unique packages.");
  assertExactFileSet("artifact manifest", manifest.artifacts.map(a => a.filename), filenames);
  assertExactFileSet("release directory", readdirSync(output), [...filenames, "manifest.json", "provenance.json", "SHA256SUMS"]);
  for (const artifact of manifest.artifacts) {
    const absolute = path.join(output, artifact.filename);
    if (!lstatSync(absolute).isFile() || lstatSync(absolute).size !== artifact.size || sha256(absolute) !== artifact.sha256)
      refuse(`${artifact.filename} size or hash differs from the build.`);
    const packed = JSON.parse(execFileSync("tar", ["-xOf", absolute, "package/package.json"], { encoding: "utf8" }));
    const expected = packages[filenames.indexOf(artifact.filename)];
    if (packed.name !== expected.name || packed.version !== expected.version)
      refuse(`${artifact.filename} package identity differs from its manifest.`);
  }
  const sums = path.join(output, "SHA256SUMS");
  if (!lstatSync(sums).isFile() || readFileSync(sums, "utf8") !== manifest.artifacts.map(a => `${a.sha256}  ${a.filename}\n`).join(""))
    refuse("SHA256SUMS differs from the manifest.");
  // No partial plan escapes if the last package fails. Preserve dependency order.
  return packages.map((pkg, index) => `${pkg.name}\t${pkg.version}\t${filenames[index]}\n`).join("");
}

function main() {
  const { check, output, selfTest, verifyArtifacts } = parseArguments();
  if (verifyArtifacts) {
    process.stdout.write(verifyReleaseArtifacts(output));
    return;
  }
  if (selfTest) {
    runFileSetSelfTest();
    return;
  }
  assertIgnoredOutput(output);
  assertCleanCheckout();
  validateSourcePackageFiles();
  validateGateConfiguration();
  const packages = packageMetadata();

  if (check) {
    console.log(
      `✔ RC configuration valid: ${GATES.length} ordered gates, ${packages.length} packages, ignored output ${path.relative(ROOT, output)}.`,
    );
    return;
  }

  rmSync(output, { recursive: true, force: true });
  mkdirSync(output, { recursive: true });
  const gateResults = GATES.map(runGate);
  const failedGates = gateResults.filter(({ status }) => status !== "passed");

  const trackedChanges = runGit([
    "status",
    "--porcelain=v1",
    "--untracked-files=no",
  ]);
  if (trackedChanges) {
    failedGates.push({
      name: "clean-after-build",
      command: ["git", "status", "--porcelain=v1", "--untracked-files=no"],
      status: "failed",
      exitCode: 1,
      signal: null,
      error: `tracked files changed:\n${trackedChanges}`,
    });
    gateResults.push(failedGates.at(-1));
  } else {
    gateResults.push({
      name: "clean-after-build",
      command: ["git", "status", "--porcelain=v1", "--untracked-files=no"],
      status: "passed",
      exitCode: 0,
      signal: null,
    });
  }

  if (failedGates.length) {
    writeJson(path.join(output, "provenance.json"), {
      schemaVersion: 1,
      commit: runGit(["rev-parse", "HEAD"]),
      node: process.version,
      npm: npmVersion(),
      os: {
        platform: os.platform(),
        release: os.release(),
        arch: os.arch(),
        runner: process.env.RUNNER_OS ?? null,
      },
      packages,
      gates: gateResults,
      result: "failed",
    });
    refuse(
      `${failedGates.length} release-candidate gate(s) failed: ${failedGates
        .map(({ name }) => name)
        .join(", ")}. See provenance.json.`,
    );
  }

  const scratch = path.join(output, ".pack");
  mkdirSync(scratch);
  let artifacts;
  try {
    artifacts = packages
      .map((pkg) =>
        packPackage(pkg, path.join(scratch, pkg.name.replaceAll("/", "-"))),
      )
      .sort((a, b) => a.filename.localeCompare(b.filename));
    gateResults.push({
      name: "package-release-artifacts",
      command: ["npm", "pack", "<four publishable workspaces>"],
      status: "passed",
      exitCode: 0,
      signal: null,
    });
  } catch (error) {
    gateResults.push({
      name: "package-release-artifacts",
      command: ["npm", "pack", "<four publishable workspaces>"],
      status: "failed",
      exitCode: 1,
      signal: null,
      error: error instanceof Error ? error.message : String(error),
    });
    writeJson(path.join(output, "provenance.json"), {
      schemaVersion: 1,
      commit: runGit(["rev-parse", "HEAD"]),
      node: process.version,
      npm: npmVersion(),
      os: {
        platform: os.platform(),
        release: os.release(),
        arch: os.arch(),
        runner: process.env.RUNNER_OS ?? null,
      },
      packages,
      gates: gateResults,
      result: "failed",
    });
    throw error;
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }

  const manifest = {
    algorithm: "sha256",
    artifacts: artifacts.map(({ filename, sha256, size }) => ({
      filename,
      sha256,
      size,
    })),
  };
  writeJson(path.join(output, "manifest.json"), manifest);
  writeFileSync(
    path.join(output, "SHA256SUMS"),
    `${artifacts.map(({ sha256, filename }) => `${sha256}  ${filename}`).join("\n")}\n`,
    { encoding: "utf8", flag: "wx" },
  );
  writeJson(path.join(output, "provenance.json"), {
    schemaVersion: 1,
    commit: runGit(["rev-parse", "HEAD"]),
    dirty: trackedChanges,
    node: process.version,
    npm: npmVersion(),
    os: {
      platform: os.platform(),
      release: os.release(),
      arch: os.arch(),
      runner: process.env.RUNNER_OS ?? null,
    },
    packages,
    gates: gateResults,
    result: "passed",
  });

  console.log(
    `\n✔ release candidate built in ${path.relative(ROOT, output)} (${artifacts.length} deterministic tarballs).`,
  );
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
