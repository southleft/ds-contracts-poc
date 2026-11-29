import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";

// Exercise the actual handoff guard against built tarballs; never calls a publisher.
const source = path.resolve(process.argv[2] ?? "dist/release-candidate");
const work = mkdtempSync(path.join(path.dirname(source), "publication-control-"));
const digest = file => createHash("sha256").update(readFileSync(file)).digest("hex");
const snapshot = directory => readdirSync(directory).sort().map(file => [file, digest(path.join(directory, file))]);
const before = snapshot(source);
const read = file => JSON.parse(readFileSync(path.join(work, file), "utf8"));
const write = (file, value) => writeFileSync(path.join(work, file), JSON.stringify(value));
const provenance = JSON.parse(readFileSync(path.join(source, "provenance.json"), "utf8"));
const manifest = JSON.parse(readFileSync(path.join(source, "manifest.json"), "utf8"));
const core = manifest.artifacts.find(a => a.filename.startsWith("ds-contracts-core-"));
const reset = () => {
  rmSync(work, { recursive: true, force: true });
  cpSync(source, work, { recursive: true });
};
const pins = () => ({
  RC_COMMIT: provenance.commit,
  RC_MANIFEST_SHA256: digest(path.join(work, "manifest.json")),
  RC_PROVENANCE_SHA256: digest(path.join(work, "provenance.json")),
});
const run = env => spawnSync(process.execPath, ["scripts/build-release-candidate.mjs", "--verify-artifacts", "--output", work], {
  env: { ...process.env, ...env }, encoding: "utf8",
});
const edit = (file, mutate) => { const value = read(file); mutate(value); write(file, value); };
const flip = () => { const file = path.join(work, core.filename); const bytes = readFileSync(file); bytes[bytes.length - 20] ^= 1; writeFileSync(file, bytes); };
const rewriteHash = () => edit("manifest.json", value => { value.artifacts.find(a => a.filename === core.filename).sha256 = digest(path.join(work, core.filename)); });
const controls = [
  ["missing core", () => rmSync(path.join(work, core.filename))],
  ["missing core and manifest entry", () => { rmSync(path.join(work, core.filename)); edit("manifest.json", v => { v.artifacts = v.artifacts.filter(a => a.filename !== core.filename); }); }, true],
  ["duplicate archive", () => edit("manifest.json", v => { v.artifacts[0] = v.artifacts[1]; }), true],
  ["extra archive", () => writeFileSync(path.join(work, "extra.tgz"), "extra")],
  ["changed archive", flip],
  ["changed archive and rewritten manifest", () => { flip(); rewriteHash(); }],
  ["wrong commit", () => edit("provenance.json", v => { v.commit = "0".repeat(40); }), true],
  ["wrong toolchain", () => edit("provenance.json", v => { v.node = "v24.15.0"; }), true],
  ["wrong npm", () => edit("provenance.json", v => { v.npm = "12.0.2"; }), true],
  ["dirty build", () => edit("provenance.json", v => { v.dirty = " M package.json"; }), true],
  ["missing gate", () => edit("provenance.json", v => { v.gates.pop(); }), true],
  ["duplicate gate", () => edit("provenance.json", v => { v.gates[1] = v.gates[0]; }), true],
  ["failed gate", () => edit("provenance.json", v => { v.gates[0].status = "failed"; }), true],
  ["wrong package version", () => edit("provenance.json", v => { v.packages[0].version = "0.0.0-rc.0"; }), true],
  ["traversal filename", () => edit("manifest.json", v => { v.artifacts[0].filename = "../escape.tgz"; }), true],
  ["symlink archive", () => { rmSync(path.join(work, core.filename)); symlinkSync(path.join(source, core.filename), path.join(work, core.filename)); }],
  ["wrong checksum file", () => writeFileSync(path.join(work, "SHA256SUMS"), "wrong")],
  ["wrong packed identity", () => {
    cpSync(path.join(work, manifest.artifacts[0].filename), path.join(work, core.filename));
    edit("manifest.json", v => { const a = v.artifacts.find(a => a.filename === core.filename); a.sha256 = digest(path.join(work, core.filename)); a.size = readFileSync(path.join(work, core.filename)).length; });
  }, true],
];
try {
  reset();
  const expectedPins = pins();
  const workBefore = snapshot(work);
  const first = run(expectedPins);
  assert.equal(first.status, 0, first.stderr);
  assert.equal(first.stdout.trim().split("\n").length, 4);
  assert.deepEqual(first.stdout.trim().split("\n").map(row => row.split("\t")[0]), provenance.packages.map(pkg => pkg.name));
  const second = run(expectedPins);
  assert.equal(second.status, 0, second.stderr);
  assert.equal(second.stdout, first.stdout, "plan must be deterministic");
  assert.deepEqual(snapshot(work), workBefore, "verification changed its input artifacts");
  for (const [name, mutate, repin] of controls) {
    reset(); mutate();
    const result = run(repin ? pins() : expectedPins);
    assert.equal(result.status, 1, `${name} was accepted: ${result.stderr}`);
    assert.equal(result.stdout, "", `${name} emitted a partial publish plan`);
  }
  assert.deepEqual(snapshot(source), before, "verification changed source artifacts");
  console.log(JSON.stringify({ status: "pass", commit: provenance.commit, dirty: provenance.dirty, controls: controls.map(([name]) => name), plan: first.stdout.trim().split("\n"), artifactBytesUnchanged: true, publicationCalls: 0 }, null, 2));
} finally {
  rmSync(work, { recursive: true, force: true });
}
