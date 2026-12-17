// The size check, run as a person runs it, on throwaway trees. One test for each fault that was found in it: a last line with no line
// break and files git passes over; a tree git cannot list; a deleted file and a merge; a folder that gives nothing; a name git would quote.
import { execFileSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const SCRIPT = fileURLToPath(new URL("../../../scripts/size.mjs", import.meta.url));
const FOLDERS = ["packages/core/src", "packages/cli/src", "packages/cli/bin", "packages/plugin/src", "scripts", "packages/core/test", "packages/cli/test", "packages/plugin/test"];
/** A tree with every folder the budget names, one file of one line in each, and git started in it. `files` are added or written over. */
function tree(files: Record<string, string> = {}, start = true) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "dsc-size-"));
  const put = (file: string, text: string) => (mkdirSync(path.dirname(path.join(dir, file)), { recursive: true }), writeFileSync(path.join(dir, file), text));
  for (const folder of FOLDERS) put(`${folder}/one.ts`, "one\n");
  for (const [file, text] of Object.entries(files)) put(file, text);
  const git = (...args: string[]) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd: dir, stdio: "pipe" });
  if (start) git("init", "-q", "-b", "main");
  return { dir, put, git };
}
/** Runs the check on a tree, and removes the tree. The exit code, what it printed, and its two totals. */
function size(dir: string, env: Record<string, string> = {}, before: () => void = () => {}) {
  let [code, said] = [0, ""];
  try {
    said = execFileSync(process.execPath, [SCRIPT], { env: { ...process.env, DSC_SIZE_ROOT: dir, ...env }, encoding: "utf8", stdio: "pipe" });
  } catch (error) {
    [code, said] = [(error as { status: number }).status, `${(error as { stdout: string }).stdout}${(error as { stderr: string }).stderr}`];
  }
  before();
  rmSync(dir, { recursive: true, force: true });
  return { code, said, totals: said.split("\n").filter((line) => /^(source|tests)/.test(line)) };
}

it("counts the same lines on any machine for one commit: a last line with no line break, and no file git passes over", () => {
  const { dir } = tree({ ".gitignore": ".DS_Store\n", "packages/core/src/a.ts": "one\ntwo", "packages/core/src/.DS_Store": "x\ny\nz\n", "packages/core/src/empty.ts": "" });
  expect(size(dir)).toMatchObject({ code: 0, totals: ["source       7 lines", "tests        3 lines"] });
});

it("fails when git cannot list the files, and never says a count it did not make is within the budget", () => {
  // A tree git does not know: no file can be listed.
  const { dir } = tree({}, false);
  const { code, said } = size(dir, { GIT_CEILING_DIRECTORIES: path.dirname(dir) });
  expect([code, said.includes("within the Stage"), said.includes("the lines could not be counted: git could not list the files of packages/core/src")]).toEqual([1, false, true]);
});

it("counts the files that are on disk, each once: not one that was deleted, and not one three times while a merge stands", () => {
  const { dir, put, git } = tree({ "packages/core/src/a.ts": "one\n", "packages/core/src/gone.ts": "one\ntwo\nthree\n" });
  git("add", ".");
  git("commit", "-q", "-m", "first");
  git("checkout", "-q", "-b", "other");
  put("packages/core/src/a.ts", "theirs\n");
  git("commit", "-q", "-am", "theirs");
  git("checkout", "-q", "main");
  put("packages/core/src/a.ts", "ours\n");
  git("commit", "-q", "-am", "ours");
  // The merge stops at a.ts, which the index then lists three times. gone.ts is deleted on disk and still in the index.
  expect(() => git("merge", "-q", "other")).toThrow();
  put("packages/core/src/a.ts", "one\ntwo\n");
  rmSync(path.join(dir, "packages/core/src/gone.ts"));
  expect(size(dir)).toMatchObject({ code: 0, totals: ["source       7 lines", "tests        3 lines"] });
});

it("fails with the file's name where a file cannot be read", () => {
  const { dir } = tree({ "packages/core/src/a.ts": "one\n" });
  chmodSync(path.join(dir, "packages/core/src/a.ts"), 0o000);
  const { code, said } = size(dir);
  expect([code, said.includes("within the Stage")]).toEqual([1, false]);
  expect(said).toMatch(/^the lines could not be counted: packages\/core\/src\/a\.ts could not be read \(EACCES/);
  // A folder that is there and cannot be opened. Git passes over it with a warning and code 0, and a file in it it tracks reads as
  // deleted to git. Neither drops out of the count without a word: what git says ends the check, or the file's own name does.
  for (const tracked of [false, true]) {
    const shut = tree({ "packages/core/src/shut/b.ts": "one\ntwo\n" });
    if (tracked) shut.git("add", ".");
    chmodSync(path.join(shut.dir, "packages/core/src/shut"), 0o000);
    const got = size(shut.dir, {}, () => chmodSync(path.join(shut.dir, "packages/core/src/shut"), 0o755));
    expect([tracked, got.code, got.said.includes("within the Stage"), /^the lines could not be counted: (git could not list the files of packages\/core\/src|packages\/core\/src\/shut\/b\.ts could not be read) \(.*[Pp]ermission denied|EACCES/.test(got.said)]).toEqual([tracked, 1, false, true]);
  }
});

it("fails where a folder the budget names gives no file: it cannot pass without counting", () => {
  // A folder that is not there. git lists nothing for it and says nothing is wrong.
  const lacking = tree();
  rmSync(path.join(lacking.dir, "packages/plugin/src"), { recursive: true });
  const none = size(lacking.dir);
  expect([none.code, none.said.includes("within the Stage"), none.said.includes("the lines could not be counted: packages/plugin/src has no file to count")]).toEqual([1, false, true]);
  // A root git knows that has none of the folders: a tree with no .git of its own, inside a repository that passes it over.
  const outer = tree({ ".gitignore": "inner/\n" });
  mkdirSync(path.join(outer.dir, "inner"));
  const wrong = size(path.join(outer.dir, "inner"));
  rmSync(outer.dir, { recursive: true, force: true });
  expect([wrong.code, wrong.said.includes("within the Stage"), wrong.said.includes("has no file to count")]).toEqual([1, false, true]);
});

it("counts a file whatever its name: a letter that is not ASCII, a quote, a space", () => {
  // Without -z git writes such a name in quotes with escapes, which is no file, and it went uncounted without a word.
  const { dir } = tree({ 'packages/core/src/caf\u00e9 "one".ts': "one\ntwo\nthree\n" });
  expect(size(dir)).toMatchObject({ code: 0, totals: ["source       8 lines", "tests        3 lines"] });
});
