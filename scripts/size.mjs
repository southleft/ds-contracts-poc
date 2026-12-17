#!/usr/bin/env node
// Prints the line budget. Exits 1 when source is over budget or when anything could not be counted: it cannot say "within the budget" for
// a count it did not make. Stage 3's tests may be larger than its source (record 0051); before it they could not.
import { spawnSync } from "node:child_process";
import { lstatSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = process.env.DSC_SIZE_ROOT ?? fileURLToPath(new URL("..", import.meta.url)); // a test counts a folder of its own
const BUDGET = { stage: 5, lines: 16500 }; // 4,000 after Stage 1; 7,000 after Stage 2; 10,000 for Stage 3, then 10,300 (0051); 11,000 by the owner's word of 2026-12-10; 11,125 by his word of 2026-12-13; 15,000 by his word of 2026-12-13, for total coverage; 16,500 by his word of 2026-12-15, for the cold reads
const SOURCE = ["packages/core/src", "packages/cli/src", "packages/cli/bin", "packages/plugin/src", "scripts"];
const TESTS = ["packages/core/test", "packages/cli/test", "packages/plugin/test"];

/** No count is better than a wrong one: the check ends here, with what could not be counted. */
function fail(what, error) {
  console.log(`the lines could not be counted: ${what}${error ? ` (${String(error.stderr || error.message).trim().split("\n")[0]})` : ""}`);
  process.exit(1);
}
/**
 * The names git gives for a folder: the files it tracks and the new ones it would take. With -z each comes as it is, whatever characters it
 * has; without it git quotes some, and that is no file. Git ends with code 0 also where it could not open a folder or look at a file, and
 * only says so. So anything it says ends the check, with those words.
 */
function listed(dir) {
  const got = spawnSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", dir], { cwd: root, encoding: "utf8" });
  if (got.error || got.status !== 0 || got.stderr.trim()) fail(`git could not list the files of ${dir}`, got.error ?? { message: got.stderr.trim() || `git ended with code ${got.status}` });
  return got.stdout.split("\0").filter(Boolean);
}
/** Whether a listed file is on disk. That is asked of the file system, not of git. One that is there and cannot be looked at ends the check. */
function there(name) {
  try {
    return lstatSync(join(root, name), { throwIfNoEntry: false }) !== undefined;
  } catch (error) {
    return fail(`${name} could not be read`, error);
  }
}
/** Every line of a file, also a last one with no line break after it. A file that cannot be read ends the check. */
function lines(name) {
  try {
    const text = readFileSync(join(root, name), "utf8");
    return text === "" ? 0 : text.split("\n").length - (text.endsWith("\n") ? 1 : 0);
  } catch (error) {
    return fail(`${name} could not be read`, error);
  }
}
/**
 * The lines of a folder's files: the ones git tracks and the new ones it would take, so one commit counts the same on any machine. Each
 * once (the index lists a file in a merge three times), and not one that is gone from disk. A folder the budget names that gives
 * no file ends the check: git lists nothing for a folder that is not there, and says nothing is wrong.
 */
function count(dir) {
  const names = [...new Set(listed(dir))].filter(there).sort();
  if (!names.length) fail(`${dir} has no file to count. Every folder the budget names has to be there`);
  return names.reduce((sum, name) => sum + lines(name), 0);
}
const fmt = (n) => n.toLocaleString("en-US").padStart(6);

// Everything is counted before anything is printed, so a count that could not be made is the only thing said.
const counted = [SOURCE, TESTS].map((dirs) => dirs.map((dir) => [dir, count(dir)]));
const [source, tests] = counted.map((rows) => rows.reduce((sum, [, n]) => sum + n, 0));
for (const [title, total, rows] of [["source", source, counted[0]], ["tests", tests, counted[1]]]) {
  console.log(`${title.padEnd(8)}${fmt(total)} lines`);
  for (const [dir, n] of rows) console.log(`  ${dir.padEnd(24)}${fmt(n)}`);
}
const problems = [];
if (source > BUDGET.lines) problems.push(`source is ${source - BUDGET.lines} lines over the Stage ${BUDGET.stage} budget of ${BUDGET.lines}`);
console.log(problems.length ? `over budget: ${problems.join("; ")}` : `within the Stage ${BUDGET.stage} budget of ${BUDGET.lines}`);
process.exit(problems.length ? 1 : 0);
