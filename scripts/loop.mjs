#!/usr/bin/env node
// The live loop: the steps of the look loop against real Figma, through the plugin.
//   pnpm loop            runs the steps on a fresh copy of the fixture and checks each one
//   pnpm loop --prepare  only makes the fresh copy, for doing the demo by hand
// It needs Figma open on the file named in fixtures/ui/dsc.config.json, with the plugin running.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const fixture = path.join(root, "fixtures/ui");
const dir = path.join(fixture, ".loop");
const built = path.join(root, "packages/cli/dist/dsc.js");
const BUTTON = "src/Button/Button.tsx";
const BUTTON_CSS = "src/Button/Button.module.css";
const BADGE_CSS = "src/Badge/Badge.module.css";
const BUTTON_CONTRACT = "contracts/button.contract.json";

/** Every line is printed here. A name from Figma can carry the codes a terminal obeys, or turn the text around: each but the line break becomes "?". */
const say = (text) => console.log(text.replace(/[\0-\x09\x0b-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g, "?"));
function stop(why) {
  say(why);
  process.exit(1);
}
if (!existsSync(built)) stop("Run pnpm build first.");
const { main, openBridge, loadConfig } = await import(built);
const { fileKey, page } = loadConfig(fixture).figma;
if (!fileKey) stop("fixtures/ui/dsc.config.json names no Figma file. Put the URL of the one file this project may write to in figma.file, then run this again.");

const read = (name) => readFileSync(path.join(dir, name), "utf8");
const button = () => JSON.parse(read(BUTTON_CONTRACT));
const badge = () => JSON.parse(read("contracts/badge.contract.json"));
const toast = () => JSON.parse(read("contracts/toast.contract.json"));
const alert = () => JSON.parse(read("contracts/alert.contract.json"));
function change(name, from, to) {
  if (!read(name).includes(from)) throw new Error(`${name} does not contain ${JSON.stringify(from)}`);
  writeFileSync(path.join(dir, name), read(name).replace(from, to));
}
/** Runs one dsc command in the copy. Throws, with what dsc printed, when it does not end as expected. */
async function dsc(args, expected = 0) {
  const lines = [];
  const code = await main(args.split(" "), { cwd: dir, out: (line) => lines.push(line) });
  if (code !== expected) throw new Error(`dsc ${args} ended with code ${code}, not ${expected}. It printed:\n\n${lines.join("\n")}`);
  return lines.join("\n");
}
/** Asks the plugin for something, on a connection of its own. */
async function plugin(ask) {
  const link = await openBridge(fileKey);
  try {
    return await ask(link);
  } finally {
    link.close();
  }
}
/** Changes Figma the way a designer would, through the plugin. */
async function inFigma(targets) {
  const failed = (await plugin((link) => link.apply(page, targets))).items.filter((item) => item.error);
  if (failed.length) throw new Error(failed.map((item) => `${item.key}: ${item.error}`).join("\n"));
}
/** The set a contract goes with, as Figma has it now. */
const setOf = async ({ id, name, bindings }) => (await plugin((link) => link.read([{ key: id, name, nodeId: bindings.figma.nodeId }], []))).items[0].set;
function check(ok, what) {
  if (!ok) throw new Error(what);
}

/**
 * The sets this run drew, each with the mark the plugin put on it: a list of the loop's own, written down the moment a set is made, so
 * the next run removes them also when a step fails. Nothing else is ever removed: not a set a contract of the copy is bound to, and not a set by its name.
 */
const LIST = path.join(dir, "drawn.json");
/** The list names the Figma file its sets were drawn in. A node id says nothing in another file. One the loop cannot read as its own removes nothing. */
function list() {
  if (!existsSync(LIST)) return { fileKey, sets: [] };
  let found;
  try {
    found = JSON.parse(readFileSync(LIST, "utf8"));
  } catch {
    // Said below, like any other list that is not the loop's.
  }
  const mine = typeof found?.fileKey === "string" && Array.isArray(found.sets) && found.sets.every((one) => typeof one?.marker === "string" && typeof one?.nodeId === "string");
  if (!mine) stop(`fixtures/ui/.loop/drawn.json is not a list this loop wrote: it is not JSON, or has another shape (an older loop wrote a bare list). Nothing is removed by it.\nIf a run before this one drew sets on the page "${page}", remove them by hand in Figma. Then delete fixtures/ui/.loop and run this again.`);
  return found;
}
const ours = () => list().sets;
const keep = (sets) => writeFileSync(LIST, JSON.stringify({ fileKey, sets }));
const drew = (marker, nodeId) => keep([...ours().filter((one) => one.nodeId !== nodeId), { marker, nodeId }]);
const gone = (nodeId) => keep(ours().filter((one) => one.nodeId !== nodeId));
/** Removes sets of the list. A set leaves the list only when the plugin answered that it removed it. One it refused, or did not find, stays on the list and is handed back with why. */
async function removeOurs(link, sets) {
  const { items } = sets.length ? await link.apply(page, sets.map(({ marker, nodeId }) => ({ key: marker, nodeId, ops: [{ op: "remove", marker }] }))) : { items: [] };
  sets.forEach((set, at) => !items[at]?.error && gone(set.nodeId));
  return sets.flatMap((set, at) => (items[at]?.error ? [`${set.marker} (${set.nodeId}): ${items[at].error}`] : []));
}
/**
 * Presses Paste for a contract. Whatever the press does, also when it throws after it drew, every set on the page that the tool made
 * for that contract goes on the list: `free` saw to it that there was none before this run.
 */
async function paste(link, marker, text) {
  try {
    return await link.press({ button: "paste", text });
  } finally {
    const sets = await link.read([], [], page).then((answer) => answer.sets, (error) => void say(`After a Paste for ${marker} Figma could not be read (${error.message}): a set it drew may be on the page "${page}" and is not on the loop's list.`));
    for (const set of sets ?? []) if (set.marker === marker) drew(marker, set.nodeId);
  }
}
/** The window's first line for a new set where every value of the contract was drawn and agrees. Nothing comes before it: nothing could not be compared. */
const drewWhole = (said, name) => {
  const count = /: (\d+) values were drawn, (\d+) values agree\.$/.exec(said.lines[0]);
  return said.lines[0].startsWith(`Drew "${name}" on the page "${page}": `) && Boolean(count) && count[1] === count[2];
};
/** After a sync that drew sets: the sets its contracts are bound to. Only for a copy whose every contract sync wrote from code, so every bound set is one sync made. */
const drewBound = () => {
  for (const name of existsSync(path.join(dir, "contracts")) ? readdirSync(path.join(dir, "contracts")).filter((one) => one.endsWith(".contract.json")) : []) {
    const contract = JSON.parse(read(`contracts/${name}`));
    if (contract.bindings?.figma?.nodeId) drew(contract.id, contract.bindings.figma.nodeId);
  }
};
/**
 * A set of this name on the page, or one the tool made for this contract, that this run did not draw is somebody's. The loop stops; it does
 * not remove it, and nothing is drawn on it. The plugin's listing is the one Paste looks through: every set of the page, inside sections and frames too.
 */
const lies = (set) => (set.within?.length ? `in "${set.within.join('" > "')}"` : "on the page itself");
const free = async (link, name, marker) => {
  const theirs = (await link.read([], [], page)).sets.filter((set) => (set.name === name || set.marker === marker) && !ours().some((one) => one.nodeId === set.nodeId));
  check(!theirs.length, `The page "${page}" has ${theirs.map((set) => `"${set.name}" (${set.nodeId}, ${lies(set)}${set.marker ? `, made by the tool for ${set.marker}` : ""})`).join(" and ")}, which this run did not draw and which a step would take for its own. The loop removes and draws on only what it drew itself: remove or rename ${theirs.length === 1 ? "it" : "them"} by hand, then run this again.`);
};

/** Removes the sets the last run drew, then makes a fresh copy of the fixture. */
async function prepare() {
  // A list from another Figma file is not used: nothing is removed by it, here or there.
  if (list().fileKey !== fileKey) stop(`The sets the last run drew are in another Figma file (${list().fileKey}) than figma.file in fixtures/ui/dsc.config.json names now (${fileKey}). Nothing is removed by that list.\nRemove those sets by hand in that file (${ours().map((set) => set.nodeId).join(", ")}), delete fixtures/ui/.loop, and run this again.`);
  // The plugin only removes a set it made for that same contract. What it did not remove stays on the list, and is said.
  // Where the plugin cannot be reached, refuses or does not answer, the run stops here with what to do: nothing was removed, and no copy was made.
  const unreached = (error) => stop(`The sets the last run drew could not be removed: ${error.message}.\nOpen Figma on the file fixtures/ui/dsc.config.json names, run the DS Contracts plugin there, and run this again. Nothing was removed, and fixtures/ui/.loop is as it was.`);
  const left = ours().length ? await plugin((link) => removeOurs(link, ours())).catch(unreached) : [];
  if (left.length) stop(`Could not remove the component sets the last run drew: ${left.join("; ")}\nRemove them by hand on the page "${page}", delete fixtures/ui/.loop, and run this again.`);
  // Sets with the tool's mark that this loop did not draw (a demo done by hand in the copy) are named and left alone, so a person sees why the next sync may stop.
  const others = await plugin((link) => link.read([], [], page)).then((answer) => answer.sets.filter((set) => set.marker), (error) => say(`Figma was not read (${error.message}), so the sets on the page "${page}" were not looked at.`));
  if (others?.length) say(`Left alone on the page "${page}": ${others.map((set) => `"${set.name}" (${set.nodeId}, ${lies(set)})`).join(", ")}. The tool made ${others.length === 1 ? "it" : "them"}, and this loop did not draw ${others.length === 1 ? "it" : "them"}. A set with a name the fixture uses stops the next sync with "Figma already has a set named ...": remove or rename it by hand in Figma.`);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir);
  for (const name of ["src", "tsconfig.json", "dsc.config.json", "component.template"]) cpSync(path.join(fixture, name), path.join(dir, name), { recursive: true });
  writeFileSync(path.join(dir, "package.json"), `${JSON.stringify({ name: "dsc-loop", private: true, type: "module", scripts: { dsc: "node ../../../packages/cli/bin/dsc.js" } }, null, 2)}\n`);
}

const steps = [
  ["1. generate writes four contracts, each with its parts and their styles", async () => {
    await dsc("generate");
    const names = readdirSync(path.join(dir, "contracts")).filter((name) => name.endsWith(".contract.json"));
    check(names.length === 4, "there are not four contract files");
    check(names.every((name) => JSON.parse(read(`contracts/${name}`)).anatomy), "a contract has no parts");
    check(button().when.some((rule) => rule.if.state === "hover"), "the Button contract has no rule for hover");
    check(button().anatomy.root.styles["align-items"] === "center", "the Button contract does not say where its items sit");
    check(button().when.some((rule) => rule.if.fullWidth === "true" && rule.set.root?.width === "fill"), "the Button contract has no rule for its full-width form");
  }],
  ["2. sync draws four component sets and makes the variables; all three sides then agree", async () => {
    await dsc("sync --apply").finally(drewBound);
    check(button().bindings.figma?.nodeId, "the Button contract was not bound to its new set");
    await dsc("status");
    const drawn = (await setOf(button())).variants[0].layer.values;
    check(drawn.justify === "center" && drawn.align === "center", "Figma does not have the Button's items in the middle");
    // The primary Button has a sheen over its color, at an angle that is not straight, so the fill Figma has for it depends on the Button's size.
    const sheen = "linear-gradient(160deg, #ffffff/16% 0%, transparent 100%)";
    check(button().anatomy.root.styles["background-image"] === sheen && drawn.gradient === sheen && drawn.fill && (await setOf(button())).variants.every((variant) => (variant.values.Variant === "Primary") === (variant.layer.values.gradient === sheen)), "the primary Button does not have its sheen over its color, at 160 degrees, in the contract and in Figma, and the other Buttons none");
    const edge = (await setOf(alert())).variants[0].layer;
    check(edge.values.strokeLeftWeight === 4 && edge.bound.strokeLeftWeight && edge.values.strokeTopWeight === 1, "Figma does not have the Alert's left border four pixels wide, from a variable, and the others one");
    check(edge.values.topLeftRadius === 0 && edge.values.topRightRadius === 8, "Figma does not have the Alert's left corners square and its right ones round");
    // The Alert's left side has a stronger color than the rest of its border. In Figma that is one stroke in bands of color, each from its variable.
    check(alert().anatomy.root.styles["border-left-color"] === "{color-info-fg}" && edge.values.strokeLeft?.a === 1 && edge.bound.strokeLeft && edge.bound.stroke && edge.bound.stroke !== edge.bound.strokeLeft && edge.values.strokeTop === "auto",
      "the Alert's left side does not have a color of its own, from a variable, in the contract and in Figma, with the other sides in the border's color");
    // A ghost Button has a dashed line around it, and no other Button has.
    check(button().when.some((rule) => rule.set.root?.["border-style"] === "dashed") && (await setOf(button())).variants.every((variant) => (variant.values.Variant === "Ghost") === (variant.layer.values.strokeStyle === "dashed")),
      "the ghost Button does not have a dashed border in the contract and in Figma, and the other Buttons a solid one");
    // The Alert's pattern is a picture. Its bytes went to Figma with the look, and Figma knows it by the hash the reader worked out from the file.
    const pattern = createHash("sha1").update(readFileSync(path.join(dir, "src/Alert/pattern.png"))).digest("hex");
    // Over the pattern a light runs to the bottom right corner. Its angle depends on the Alert's size, so the contract and Figma's reading keep the word.
    const light = "linear-gradient(to bottom right, #ffffff/60% 0%, transparent 100%)";
    check(alert().anatomy.root.styles["background-image"] === `${light}, url(src/Alert/pattern.png#${pattern}) repeat` && edge.values.gradient === `url(#${pattern}) repeat, ${light}` && edge.values.fill, "the Alert does not have its light to the bottom right corner over its pattern, by its path and the hash of its bytes in the contract, and both over its color in Figma, the picture tiled");
    const [icon, content, dismiss] = edge.children;
    // The Alert's title and the note beside it stand in one line. In Figma that is a row on the baseline, with the title's words, which still follow
    // their property, the note, and between them the room of a space. The sentence under them has a key in it, and is one text with all its words.
    const [heading, , hint] = content.children;
    check(heading.type === "frame" && heading.values.direction === "row" && heading.values.align === "baseline" && heading.values.gap > 2 && heading.values.gap < 6 && heading.children.length === 2 &&
      heading.children[0].textProperty === "Title" && heading.children[1].characters === "now", "Figma does not have the Alert's title and the note beside it as a row on the baseline, a space apart, with the title from its property");
    check(alert().anatomy.root.parts.div.parts.p.text === "Press Esc to dismiss." && hint?.characters === "Press Esc to dismiss.", "the Alert's sentence with a key in it is not one text with all its words, in the contract and in Figma");
    // The Alert is a grid of one row in code, and the Toast's text a grid of one column. In Figma each is an ordinary auto layout.
    check(edge.values.direction === "row" && edge.values.align === "flex-start" && edge.values.gap === 12 && edge.bound.gap, "Figma does not have the Alert, a grid of one row in code, as a row with a gap of 12, from a variable");
    check(icon.type === "icon" && icon.bound.color && icon.values.width === 16 && icon.bound.width, "Figma does not have the Alert's icon as a drawing, 16 wide, with its color from a variable");
    // The Alert's text is a plain block whose title has a margin under it; the Toast's items are pushed apart by margins.
    check(content.values.direction === "column" && content.values.gap === 4 && content.bound.gap, "Figma does not have the Alert's text as a column with a gap of 4, from a variable");
    // The Alert fills. It is shown at the width the setup file declares (0050): the contract has it, and the frame in Figma is that wide.
    check(alert().anatomy.root.styles.width === "fill" && alert().anatomy.root.styles["shown-width"] === "320px" && edge.values.width === 320 && content.values.width === "fill", "the Alert does not fill in the contract at the width the setup file declares, with its frame that wide in Figma and its text filling in both");
    check(dismiss.values.width === 24 && dismiss.bound.width && dismiss.values.height === 24, "Figma does not have the Alert's dismiss button 24 by 24, from a variable");
    check(drawn.minWidth === 72, "Figma does not keep the Button at least 72 wide");
    const focused = (await setOf(button())).variants.find((variant) => variant.values.State === "Focus visible").layer;
    check(focused.values.outlineWidth === 2 && focused.values.outlineOffset === 2 && focused.bound.outlineColor && drawn.outlineWidth === 0, "Figma does not have the Button's focus ring, 2 wide and 2 away, with its color from a variable, under focus only");
    // The Button clips. Both ways of clipping read as hidden, and the plugin says which it used: at rest "Clip content", and under focus the mask
    // with "Clip content" off, so that the ring, which is read from its own layer, is not cut off.
    const atRest = (await setOf(button())).variants[0].layer;
    check(button().anatomy.root.styles.overflow === "hidden" && drawn.clip === "hidden" && focused.values.clip === "hidden" && focused.children.length === 1, "the Button does not clip at rest and under focus, in the contract and in Figma, with its label as the one part under it");
    check(atRest.clipsBy === "content" && atRest.values.outlineWidth === 0, 'the Button at rest is not clipped by "Clip content" alone, with no outline');
    check(focused.clipsBy === "mask" && focused.values.outlineWidth === 2, 'the Button under focus is not clipped by the mask, with "Clip content" off and its outline layer there');
    const wide = (await setOf(button())).properties.find((property) => property.name === "Full width");
    check(wide?.kind === "VARIANT" && wide.options.join() === "False,True" && wide.default === "False", "Figma does not have the Button's full width as a variant property with False and True");
    // What a stylesheet puts before or after the content is a layer in its place: the Badge's dot, the arrow after the Toast's action.
    const [dot, label] = (await setOf(badge())).variants[0].layer.children;
    check(dot.type === "frame" && dot.values.width === 6 && dot.values.height === 6 && dot.bound.fill, "Figma does not have the Badge's dot first, 6 by 6, with its color from a variable");
    // Code says 50%. On a dot 6 by 6 that is a round corner of 3.
    check(badge().anatomy.root.parts.before.styles["border-top-left-radius"] === "3px" && dot.values.topLeftRadius === 3, "the Badge's dot does not have a corner of 3 in the contract and in Figma");
    check(label?.bound.letterSpacing && label.values.letterSpacing === 0.5, "Figma does not have the Badge's letters half a pixel apart, from a variable");
    check(label.values.textCase === "uppercase", "Figma does not have the Badge in capitals");
    const raised = (await setOf(toast())).variants[0].layer;
    // The Toast has a shade around its middle that reaches its corners.
    const shade = "radial-gradient(transparent 0%, #0f172a/6% 100%)";
    check(toast().anatomy.root.styles["background-image"] === shade && raised.values.gradient === shade && raised.values.fill, "the Toast does not have its shade around the middle over its color, in the contract and in Figma");
    // CSS draws the first shadow on top, Figma the last, so Figma has them the other way around.
    check(raised.values.shadow === "0px 0px 0px 1px #0f172a/4%, 0px 4px 12px 0px #0f172a/16%", "Figma does not have the Toast's two shadows, the first one last");
    check(raised.values.gap === 12 && raised.bound.gap, "Figma does not have the Toast's items 12 apart, from a variable");
    // A spread does not make the Toast clip: its shadows are on a layer of their own, which is no part. The Alert clips because code says so.
    check(raised.values.clip === "visible" && toast().anatomy.root.styles.overflow === undefined, "the Toast clips, in the contract or in Figma");
    check(edge.values.clip === "hidden" && alert().anatomy.root.styles.overflow === "hidden", "the Alert does not clip, in the contract or in Figma");
    check(raised.clipsBy === undefined && edge.clipsBy === "content", 'the Toast clips, or the Alert, which has no outline, is not clipped by "Clip content"');
    // In code the line comes first. It has a position, so it lies over the two in the flow, and Figma has it after them.
    check(toast().anatomy.root.styles["z-order"] === "div actionLabel before button after-2" && raised.children.map((child) => child.name).join(" ") === "div actionLabel before button after-2", "the Toast's line does not lie over what is in the flow, in the contract and in Figma");
    const [words, action, line, close, mark] = raised.children;
    // The mark on the Toast's top edge is a square turned 45 degrees about its middle (0100): its sides are read as it stands upright. Figma gives a turned layer's numbers a hair off.
    check(mark.values.turn === 45 && Math.abs(mark.values.top + 4) < 0.01 && Math.abs(mark.values.left - 16) < 0.01 && mark.bound.left && toast().anatomy.root.parts["after-2"].styles.rotate === "45deg", "the Toast's mark is not turned 45 degrees at 4 over the top edge and 16 from the left, in the contract and in Figma");
    check(words.values.direction === "column" && words.values.gap === 4 && words.bound.gap && words.children.every((line) => line.values.width === "fill"), "Figma does not have the Toast's text, a grid of one column in code, as a column with a gap of 4, from a variable, whose lines fill");
    // A title that is too long ends in an ellipsis after one line, a description after two.
    const lines = toast().anatomy.root.parts.div.parts;
    // The description is italic, at a weight that comes from a variable. In Figma an italic is a style of the font.
    check(lines.description.styles["font-style"] === "italic" && lines.title.styles["font-style"] === undefined && words.children[1].values.fontSlant === "italic" && words.children[1].bound.fontWeight && words.children[0].values.fontSlant === "normal",
      "the Toast's description is not italic in the contract and in Figma, with its weight from a variable, and its title upright");
    check(lines.title.styles["line-clamp"] === "1" && lines.description.styles["line-clamp"] === "2" && words.children[0].values.maxLines === 1 && words.children[1].values.maxLines === 2, "the Toast's title is not cut off after one line and its description after two, in the contract and in Figma");
    // The line along the Toast's bottom edge is out of the layout: held to both sides, 16 in, and to the bottom.
    check(line?.values.left === 16 && line.bound.left && line.values.right === 16 && line.bound.right && line.values.bottom === -1 && line.values.top === "auto", "Figma does not have the Toast's line 16 from both sides, from a variable, on the bottom border");
    check(line.values.width === "fill" && line.values.height === 2 && raised.values.gap === 12, "Figma does not have the Toast's line filling between its sides, 2 high, and out of the Toast's layout");
    check(action?.children[0]?.values.textDecoration === "underline", "Figma does not have the Toast's action underlined");
    check(action.values.align === "baseline" && action.values.gap === 4 && action.bound.gap && action.children[1]?.characters === "→", "Figma does not have an arrow after the Toast's action, 4 away, on its baseline");
    check(close?.bound.opacity && Math.abs(close.values.opacity - 0.7) < 0.005, "Figma does not have the Toast's close button at 70%, from a variable");
    check(close.values.top === "center" && close.values.bottom === "auto" && close.values.right === 12 && close.bound.right && toast().anatomy.root.parts.button.styles.top === "center", "the Toast's close button is not held to the middle of the right edge, 12 in, in the contract and in Figma");
    check((await dsc("sync --apply")).includes("Nothing to write."), "a second sync wrote something");
  }],
  ["3. a style change in code reaches the contract and Figma", async () => {
    change(BUTTON_CSS, "padding: var(--space-2) var(--space-4);", "padding: var(--space-2) var(--space-6);");
    await dsc("sync --apply");
    check(button().anatomy.root.styles["padding-right"] === "{space-6}", "the contract did not take the new padding");
    await dsc("status");
  }],
  ["4. a new option in code, with its styles, reaches the contract and is drawn in Figma", async () => {
    change(BUTTON, '"sm" | "md" | "lg"', '"sm" | "md" | "lg" | "xl"');
    change(BUTTON_CSS, ".primary {", ".xl {\n  padding: var(--space-4) var(--space-6);\n  font-size: var(--font-size-md);\n  line-height: var(--line-height-relaxed);\n}\n\n.primary {");
    await dsc("sync --apply");
    check(button().when.some((rule) => rule.if.size === "xl" && rule.set.root?.["padding-top"] === "{space-4}"), "the contract has no rule for how xl looks");
    await dsc("status");
  }],
  ["5. a designer's change reaches the contract, and code too: a plain value in the stylesheet, where a render proves it (0088)", async () => {
    const [set, css] = [await setOf(badge()), read(BADGE_CSS)];
    const variants = set.variants.map((variant) => ({ nodeId: variant.nodeId, layers: [{ path: [], set: { topLeftRadius: 6, topRightRadius: 6, bottomRightRadius: 6, bottomLeftRadius: 6 } }] }));
    await inFigma([{ key: "ui.badge", nodeId: set.nodeId, ops: [{ op: "look", tokens: {}, variants }] }]);
    const said = await dsc("sync --apply");
    check(badge().anatomy.root.styles["border-bottom-left-radius"] === "6px", "the contract did not take the designer's corner radius");
    check(said.includes(`${BADGE_CSS}: now uses 6px in place of --radius-full`) && !said.includes("By hand"), "sync did not say that it changed the corner in the stylesheet, or left a line for a person");
    check(read(BADGE_CSS) === css.replace("border-radius: var(--radius-full);", "border-radius: 6px;"), "the stylesheet did not change in that one place and nowhere else");
    await dsc("status");
  }],
  ["6. a hand edit of the contract's look reaches Figma, and code too: one token for another, where a render proves the swap", async () => {
    const css = read(BUTTON_CSS);
    change(BUTTON_CONTRACT, '"gap": "{space-2}"', '"gap": "{space-1}"');
    // The stylesheet uses the old token for the gap and for a padding. Only the gap was asked for, and only that place passes its trial.
    const said = await dsc("sync --apply");
    check(said.includes(`${BUTTON_CSS}: now uses --space-1 in place of --space-2`) && !said.includes("By hand"), "sync did not say that it changed the token in the stylesheet, or left a line for a person");
    check(read(BUTTON_CSS) === css.replace("gap: var(--space-2);", "gap: var(--space-1);"), "the stylesheet did not change in that one place and nowhere else");
    await dsc("status");
  }],
  ["7. a rename and a deleted state in Figma reach the contract, and the look goes along", async () => {
    await inFigma([{ key: "ui.button", nodeId: button().bindings.figma.nodeId, ops: [
      { op: "renameProperty", from: "Size", to: "Scale", kind: "VARIANT" },
      { op: "removeOption", property: "State", option: "Disabled" },
    ] }]);
    // The deleted state is held until deleting is allowed.
    await dsc("sync --apply", 1);
    const size = button().props[1];
    check(size.bindings.figma.property === "Scale" && size.bindings.code.prop === "size" && size.name === "size", "the rename changed more than the Figma label");
    check(button().states.includes("disabled"), "the state was removed without --allow-delete");
    // Removing the prop would break the component, so it is left for a person. This is that person.
    await dsc("sync --apply --allow-delete", 1);
    check(!button().states.includes("disabled") && !button().when.some((rule) => rule.if.state === "disabled"), "the state and its rules should be gone from the contract");
    change(BUTTON, "  disabled?: boolean;\n", "");
    change(BUTTON, "  disabled = false,\n", "");
    change(BUTTON, " disabled={disabled}", "");
    await dsc("sync --apply");
    await dsc("status");
  }],
  ["8. a code change Figma cannot express changes nothing", async () => {
    const before = read(BUTTON_CONTRACT);
    change(BUTTON, "  onClick?: MouseEventHandler<HTMLButtonElement>;", "  onClick?: MouseEventHandler<HTMLButtonElement>;\n  onHover?: () => void;");
    change(BUTTON, "  return (", "  for (const step of [1, 2, 3]) void step;\n  return (");
    check((await dsc("sync --apply")).includes("Nothing to write."), "sync wrote something");
    check(read(BUTTON_CONTRACT) === before, "the contract changed");
  }],
  ["9. a set drawn with short words and then given long ones is as wide as one drawn with the long words from the start", async () => {
    const TOAST_CONTRACT = "contracts/toast.contract.json";
    const widths = async () => (await setOf(toast())).variants.map((variant) => variant.layer.laidOut[0]).join();
    const write = (contract) => writeFileSync(path.join(dir, TOAST_CONTRACT), `${JSON.stringify(contract, null, 2)}\n`);
    // The Toast fills, and is shown at the width declared for it, so its words do not size it. For this step the width is taken out of its
    // contract: sync writes the variants back to hugging, once, and says that no width is declared (0050).
    const bare = toast();
    delete bare.anatomy.root.styles["shown-width"];
    write(bare);
    check((await dsc("sync --apply")).includes("no width is declared for it (shown-width)"), "sync did not say that the Toast has no width declared");
    await dsc("sync"); // A second sync that had something to write would end with code 1, and this line throws.
    const short = await widths();
    check(!short.includes("320"), `the Toast does not hug once its width is taken out of the contract: it is ${short} wide`);
    // The title's words come from a property, so the look is not written: only the property's default is.
    change(TOAST_CONTRACT, '"default": "Title"', '"default": "A title that is much too long for this toast"');
    await dsc("sync --apply");
    const grown = await widths();
    check(grown !== short && Number(grown.split(",")[0]) > Number(short.split(",")[0]) + 100, `the Toast did not grow with its words: it was ${short} wide and is ${grown}`);
    // Now from nothing, with the long words: the set is taken away, and the contract and the last agreed copy forget it.
    await inFigma([{ key: "ui.toast", nodeId: toast().bindings.figma.nodeId, ops: [{ op: "remove", marker: "ui.toast" }] }]);
    gone(toast().bindings.figma.nodeId);
    const forgetful = toast();
    delete forgetful.bindings.figma;
    write(forgetful);
    rmSync(path.join(dir, "contracts/.base/toast.json"));
    await dsc("sync --apply").finally(drewBound);
    await dsc("status");
    const fresh = await widths();
    check(fresh === grown, `drawn with the long words from the start the Toast is ${fresh} wide, and given them later it was ${grown}`);
    // Its width declared again, by hand in the contract: it is drawn at it. The sync ends with code 0, so nothing differs or waits after it.
    write({ ...toast(), anatomy: { root: { ...toast().anatomy.root, styles: { ...toast().anatomy.root.styles, "shown-width": "320px" } } } });
    await dsc("sync --apply");
    check((await widths()) === "320,320,320", `the Toast is not drawn at the width declared for it again: it is ${await widths()} wide`);
  }],
  ["10. a conflict between code and Figma is settled for the side --prefer names", async () => {
    const ALERT_CSS = "src/Alert/Alert.module.css";
    // Code and a designer change the Alert's padding in different ways.
    change(ALERT_CSS, "padding: var(--space-4);", "padding: var(--space-3);");
    const set = await setOf(alert());
    const variants = set.variants.map((variant) => ({ nodeId: variant.nodeId, layers: [{ path: [], set: { paddingTop: 20, paddingRight: 20, paddingBottom: 20, paddingLeft: 20 } }] }));
    await inFigma([{ key: "ui.alert", nodeId: set.nodeId, ops: [{ op: "look", tokens: {}, variants }] }]);
    check((await dsc("sync --apply", 1)).includes("Conflict: changed in code and Figma in different ways"), "sync did not call it a conflict");
    check(alert().anatomy.root.styles["padding-top"] === "{space-4}", "the contract changed while the conflict stood");
    // For Figma: its value goes to the contract, and to code too: the padding in the stylesheet becomes the designer's number (0088).
    const css = read(ALERT_CSS);
    const said = await dsc("sync --apply --prefer figma");
    check(said.includes("for Figma (--prefer figma)") && said.includes(`${ALERT_CSS}: now uses 20px in place of --space-3`) && !said.includes("By hand"), "sync did not say that it settled the conflict for Figma and changed the padding in the stylesheet, or left a line for a person");
    check(alert().anatomy.root.styles["padding-top"] === "20px", "the contract did not take Figma's padding");
    check(read(ALERT_CSS) === css.replace("padding: var(--space-3);", "padding: 20px;"), "the stylesheet did not change in that one place and nowhere else");
    check((await dsc("sync")).includes("Nothing to write."), "a second sync had something to write");
    await dsc("status");
  }],
  ["11. generate --from figma writes a contract for each of the four sets, from Figma alone, and the first sync after it has nothing to write", async () => {
    // The sets stay, and their contracts and last agreed copies go: as if a designer had made the four sets. The old contracts are set aside for the next step.
    const was = button();
    const sets = () => ["alert", "badge", "button", "toast"].map((name) => JSON.parse(read(`contracts/${name}.contract.json`)).bindings.figma.nodeId).join();
    const before = sets();
    renameSync(path.join(dir, "contracts"), path.join(dir, "contracts-before"));
    // By name: the four sets this run drew, and no other set that lies on the page.
    const said = await dsc("generate --from figma Alert Badge Button Toast");
    check(readdirSync(path.join(dir, "contracts")).filter((name) => name.endsWith(".contract.json")).join() === "alert.contract.json,badge.contract.json,button.contract.json,toast.contract.json" && sets() === before, "the four sets this run drew, and no other, did not each get a contract bound to it");
    check(button().bindings.figma.nodeId === was.bindings.figma.nodeId && !button().bindings.code, "the Button's contract is not bound to its set, or names a component in code");
    check(JSON.stringify(button().anatomy.root.styles) === JSON.stringify(was.anatomy.root.styles) && button().anatomy.root.parts.children.text.prop === "children", "the Button's look and its label did not come back from Figma as the contract had them");
    // The Alert's icon is a drawing, which is no frame and no text: it gets no part, and the report counts it.
    check(/1 of the \d+ layers of its default variant got no part: "svg"/.test(said) && !alert().anatomy.root.parts.svg, "the report does not count the Alert's drawing as a layer that got no part");
    await dsc("sync"); // With something to write, the first sync after generate --from figma would end with code 1, and this line throws.
  }],
  ["12. in the plugin's window, Paste draws a set from a contract alone, Copy reads it back as the set sync drew from code, and Paste draws nothing for two marked sets or a token with no variable", async () => {
    // The loop plays the designer who presses the window's two buttons. The plugin runs what the buttons run.
    const pasted = { id: "ui.pasted-alert", name: "Pasted Alert" };
    // The Alert's contract as sync kept it in step with code and Figma, as a contract of its own that is bound to no set. The Alert has the most
    // to draw: a drawing, a picture, a gradient, sides in colors of their own, and parts a true/false property shows.
    const own = JSON.parse(read("contracts-before/alert.contract.json"));
    const text = JSON.stringify({ ...own, ...pasted, bindings: {} });
    await plugin(async (link) => {
      const named = async (name) => (await link.read([], [], page)).sets.filter((set) => set.name === name);
      const remove = async (nodeId) => check(!(await removeOurs(link, [{ marker: pasted.id, nodeId }])).length, `the plugin did not remove the set ${nodeId} that this step drew. It stays on the loop's list.`);
      // Paste draws on the page that is open. Copy goes to the page of the set it is pressed for, and that set is one sync drew on the
      // configured page: so the loop goes there first, before every Paste that could draw. Where that set is gone, the step stops here.
      const home = () => link.press({ button: "copy", select: own.bindings.figma.nodeId });
      await free(link, pasted.name, pasted.id);
      await free(link, "Pasted Nothing", "ui.pasted-nothing");
      await home();
      // What this step makes is written down at once, also when the press throws after it drew.
      const first = await paste(link, pasted.id, text);
      const [made, ...more] = await named(pasted.name);
      check(drewWhole(first, pasted.name) && made && !more.length, `Paste did not draw one new set. The window said:\n${first.lines.join("\n")}`);
      check(first.lines.some((line) => line.includes("the tool's default names")), "the window does not say that a new set is drawn under the default names");
      // Copy reads a set as the contract generate --from figma writes for it. The id is the set's name alone, and the window says so.
      const copy = async (nodeId) => {
        const said = await link.press({ button: "copy", select: nodeId });
        check(typeof said.text === "string", `Copy gave no contract. The window said:\n${said.lines.join("\n")}`);
        return said;
      };
      const read1 = await copy(own.bindings.figma.nodeId);
      check(read1.text.replace('"id": "alert"', '"id": "ui.alert"') === read("contracts/alert.contract.json"), "Copy of the Alert is not the contract generate --from figma wrote for it, apart from the id");
      check(read1.lines.some((line) => line.includes("comes from the set's name alone") && line.includes("last written under")), "the window does not say where the copied contract's id and names come from");
      // What the contract leaves out of the set is said in the window as generate --from figma says it. "Copied" is the line for a clipboard that took the text; there is another for one that did not.
      check(read1.lines[0] === 'Copied the contract of "Alert".' && read1.lines.some((line) => line.startsWith("Not carried: Figma: 1 of the 9 layers of its default variant got no part")) && read1.unwritten?.[0].startsWith("The clipboard could not be written, so nothing was copied."), `Copy does not say what the contract leaves out, or has no line for a clipboard that was not written. The window said:\n${read1.lines.join("\n")}`);
      // The set Paste drew from the contract alone reads back as the set sync drew from code.
      const bare = (contract) => JSON.stringify({ ...JSON.parse(contract), id: "", name: "", bindings: {} });
      check(bare((await copy(made.nodeId)).text) === bare(read1.text), "the set Paste drew does not read back, through Copy, as the set sync drew from code");
      await home();
      const again = await paste(link, pasted.id, text);
      check(again.lines[0].startsWith(`"${pasted.name}" on the page "${page}" is as the contract says already: all `) && again.lines[0].endsWith(" agree. Nothing was drawn."), `a second Paste of the same contract did something. The window said:\n${again.lines.join("\n")}`);
      // A designer's duplicate of the set carries the tool's mark for the contract too. It is played by a second set made under the same mark.
      // With two on the page and the contract bound to neither, Paste takes neither.
      const twin = (await link.apply(page, [{ key: pasted.id, ops: [{ op: "create", name: pasted.name, axes: [{ property: "Copy", options: ["A", "B"], default: "A" }], props: [] }] }])).items[0].set;
      drew(pasted.id, twin.nodeId);
      await home();
      const two = await paste(link, pasted.id, text);
      check(two.lines[0].startsWith("Nothing was drawn. This page has 2 sets the tool made for this contract"), `with two sets marked for the contract, Paste did not refuse. The window said:\n${two.lines.join("\n")}`);
      await remove(twin.nodeId);
      // A token the file has no variable for: nothing is drawn, and the token is named.
      const token = /\{color-[a-z-]+\}/.exec(text)[0];
      await home();
      const lost = await paste(link, "ui.pasted-nothing", JSON.stringify({ ...own, id: "ui.pasted-nothing", name: "Pasted Nothing", bindings: {} }).replace(token, "{color-no-such-token}"));
      check(lost.lines[0].startsWith("Nothing was drawn.") && lost.lines[0].includes("color-no-such-token") && !(await named("Pasted Nothing")).length, `Paste drew something for a token that has no variable. The window said:\n${lost.lines.join("\n")}`);
      await remove(made.nodeId);
    });
  }],
  ["13. Figma first: a set a designer made gets its contract from Figma, and code gets a new component from the system's template", async () => {
    // The designer's set: a small chip with two tones, a text, and a part that a true/false property shows. It is made through the plugin,
    // by pasting what a designer would draw. From then on nothing but the set is used.
    const type = { "font-family": "{font-family-body}", "font-size": "{font-size-sm}", "font-weight": "{font-weight-medium}", "line-height": "{line-height-normal}", color: "{color-neutral-fg}" };
    const sketch = {
      contract: 1, id: "ui.chip", name: "Chip", bindings: {}, states: [],
      props: [{ name: "tone", type: { enum: ["neutral", "info"] }, default: "neutral" }, { name: "removable", type: "boolean", default: false }, { name: "label", type: "text", default: "Label" }],
      anatomy: { root: {
        styles: { "flex-direction": "row", "align-items": "center", gap: "{space-1}", "padding-top": "{space-1}", "padding-right": "{space-2}", "padding-bottom": "{space-1}", "padding-left": "{space-2}", "background-color": "{color-neutral-bg}", "border-top-left-radius": "{radius-full}", "border-top-right-radius": "{radius-full}", "border-bottom-right-radius": "{radius-full}", "border-bottom-left-radius": "{radius-full}" },
        parts: { label: { text: { prop: "label" }, styles: type }, close: { visible: { prop: "removable" }, styles: { "flex-direction": "row" }, parts: { "close-text": { text: "×", styles: type } } } },
      } },
      when: [{ if: { tone: "info" }, set: { root: { "background-color": "{color-info-bg}" } } }],
    };
    await plugin(async (link) => {
      await free(link, "Chip", sketch.id);
      // To the configured page first, by a Copy of a set sync drew there: Paste draws on the page that is open.
      await link.press({ button: "copy", select: JSON.parse(read("contracts-before/button.contract.json")).bindings.figma.nodeId });
      const said = await paste(link, sketch.id, JSON.stringify(sketch));
      check(drewWhole(said, "Chip"), `the set was not made. The window said:\n${said.lines.join("\n")}`);
    });
    // The contract comes from the set alone. The setup file says how a new component is written, and sync writes it.
    await dsc("generate --from figma Chip");
    const chip = () => JSON.parse(read("contracts/chip.contract.json"));
    check(!chip().bindings.code && chip().props.length === 3, "the Chip's contract from Figma names a component in code, or does not have its three props");
    const setup = JSON.parse(read("dsc.config.json"));
    writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, create: { template: "component.template", file: "src/{Name}/{Name}.tsx", styles: "src/{Name}/{Name}.module.css", box: "div", text: "span" } } }, null, 2));
    check((await dsc("sync Chip", 1)).includes("Code has no component for it yet. dsc sync --apply writes src/Chip/Chip.tsx from component.template.") && !existsSync(path.join(dir, "src/Chip/Chip.tsx")), "without --apply sync did not say which file it would write, or wrote it");
    const wrote = await dsc("sync --apply Chip");
    check(wrote.includes("wrote src/Chip/Chip.tsx: a new component, from component.template"), "sync did not say that it wrote the component");
    const made = read("src/Chip/Chip.tsx");
    check(made.includes('tone?: "neutral" | "info";') && made.includes("removable = false,") && made.includes('<span className={styles.label} data-scope="Chip" data-part="label">{label}</span>') && made.includes("{removable ? ("), `the component is not what the contract says:\n${made}`);
    // Its stylesheet is written from the contract, each line read back from a render. Nothing that was right without it is changed, and nothing is left for a person.
    const count = /wrote src\/Chip\/Chip\.module\.css: (\d+) values of the look written from the contract, each read back from a render; (\d+) left By hand/.exec(wrote);
    check(count && Number(count[1]) > 0 && count[2] === "0" && !wrote.includes("Chip.module.css changed") && !wrote.includes("By hand:"), `the stylesheet was not written in full:\n${wrote}`);
    const sheet = read("src/Chip/Chip.module.css");
    check(sheet.includes("  gap: var(--space-1);") && sheet.includes('.root:where([data-tone="info"]) {\n  background-color: var(--color-info-bg);'), `the stylesheet is not what the contract says:\n${sheet}`);
    check(chip().bindings.code.file === "src/Chip/Chip.tsx" && chip().anatomy.root.parts.label.bindings.code.selector === '[data-scope="Chip"][data-part="label"]', "the contract does not name the new file, or where its parts are found");
    // All three sides are read, and they agree: the interface and the look.
    const status = await dsc("status Chip");
    check(status.includes(`Figma: connected to`) && status.includes("1 component: all in agreement"), `after the write the three sides do not agree:\n${status}`);
  }],
  ["14. a write changes nothing but what it names: everything the plugin reads of a set is the same before and after, but for the one color written", async () => {
    // What a pass over the whole set once changed, as far as a contract can say it: a text with a height of its own that fills in width, and a hidden
    // layer out of the layout that is held on two sides. A hidden shadow, an effect style or a variable on a shadow is for a person (docs/demo-stage-3.md).
    const type = { "font-family": "Inter", "font-size": "14px", "font-weight": "400", "line-height": "20px", color: "#000000" };
    const still = {
      contract: 1, id: "ui.still", name: "Still", bindings: {}, states: [], props: [{ name: "tone", type: { enum: ["a", "b"] }, default: "a" }, { name: "shown", type: "boolean", default: false }],
      anatomy: { root: { styles: { "flex-direction": "column", gap: "8px", width: "240px", "background-color": "#ffffff" }, parts: {
        note: { text: "A note of some words", styles: { ...type, width: "fill", height: "40px" } },
        line: { visible: { prop: "shown" }, styles: { "flex-direction": "row", left: "8px", right: "8px", bottom: "0px" }, parts: { "line-text": { text: "Line", styles: type } } },
      } } },
    };
    await plugin(async (link) => {
      await free(link, still.name, still.id);
      await link.press({ button: "copy", select: JSON.parse(read("contracts-before/button.contract.json")).bindings.figma.nodeId });
      const said = await paste(link, still.id, JSON.stringify(still));
      const [made] = (await link.read([], [], page)).sets.filter((set) => set.name === still.name);
      check(drewWhole(said, still.name) && made, `the set was not drawn as its contract says. The window said:\n${said.lines.join("\n")}`);
      const whole = async () => (await link.read([{ key: still.id, name: still.name, nodeId: made.nodeId }], [])).items[0].set;
      const before = await whole();
      const [first] = before.variants;
      check(first.layer.children[0].values.height === 40 && first.layer.children[0].values.width === "fill" && first.layer.children[1].values.height === "hug", "the set does not have its text 40 high and filling, and its hidden layer hugging in height");
      const color = { r: 1, g: 2, b: 3, a: 1 };
      await link.apply(page, [{ key: still.id, nodeId: made.nodeId, ops: [{ op: "look", tokens: {}, variants: [{ nodeId: first.nodeId, layers: [{ path: [], set: { fill: color } }] }] }] }]);
      first.layer.values.fill = color;
      check(JSON.stringify(await whole()) === JSON.stringify(before), "a write of one color changed something else that the plugin reads of the set");
    });
  }],
  ["15. in the plugin's window, a contract with no props is drawn onto the set it is bound to, and one Figma cannot follow is never said to be as the set is", async () => {
    await plugin(async (link) => {
      // A single component with no properties, as a designer makes one. It is made through the plugin and goes on the list at once.
      await free(link, "Solo", "ui.solo");
      const made = (await link.apply(page, [{ key: "ui.solo", ops: [{ op: "create", name: "Solo", axes: [], props: [] }] }])).items[0].set;
      check(made, "the single component was not made");
      drew("ui.solo", made.nodeId);
      const solo = { contract: 1, id: "ui.solo", name: "Solo", bindings: { figma: { fileKey, nodeId: made.nodeId } }, props: [], states: [], anatomy: { root: { styles: { "flex-direction": "row", "background-color": "#ff0000", "padding-left": "8px" } } } };
      // No component is made from a contract with no props. This one has its set, so what holds for a set that is still to be made does not stop it.
      const first = await paste(link, solo.id, JSON.stringify(solo));
      const now = (await link.read([{ key: solo.id, name: solo.name, nodeId: made.nodeId }], [])).items[0].set.variants[0].layer.values;
      check(first.lines[0].startsWith(`Drew "Solo" on the page "${page}": `) && now.paddingLeft === 8 && now.fill?.r === 255, `Paste did not draw a contract with no props onto its own set. The window said:\n${first.lines.join("\n")}`);
      // A variant property cannot be added to a single component. The problem comes first, then what still differs by name, and the window says the set is not as the contract says, with nothing drawn.
      const stuck = await paste(link, solo.id, JSON.stringify({ ...solo, props: [{ name: "tone", type: { enum: ["a", "b"] }, default: "a" }] }));
      check(stuck.lines[0].startsWith("Figma could not follow: ") && stuck.lines[1]?.startsWith("Still differs: prop tone") && stuck.lines[2]?.startsWith(`"Solo" on the page "${page}" is not as the contract says: `) && stuck.lines[2].includes("nothing was drawn") && !stuck.lines.some((line) => line.includes("is as the contract says already")),
        `Paste of a contract Figma cannot follow did not give the problem first, or said the set is as the contract says. The window said:\n${stuck.lines.join("\n")}`);
    });
  }],
  ["16. a component that fills is shown at its declared width on both sides: before anything is written the tool says what code shows at a designer's width, and how wide a component with a largest width is in a box that wide; then the width reaches the contract", async () => {
    // The contracts that name code come back, with their last agreed copies: the width is held between code and Figma. Nothing changed the four sets since.
    cpSync(path.join(dir, "contracts-before"), path.join(dir, "contracts"), { recursive: true });
    const set = await setOf(alert());
    check(alert().anatomy.root.styles["shown-width"] === "320px" && set.variants.every((variant) => variant.layer.laidOut[0] === 320), "the Alert is not declared 320 wide, or not drawn that wide");
    // The full-width Button is drawn at the width too, and the one beside it hugs.
    const buttons = (await setOf(button())).variants.map((variant) => [variant.values["Full width"], variant.layer.laidOut[0]]);
    check(buttons.every(([full, width]) => (full === "True") === (width === 320)), "the full-width Buttons, and no others, are not 320 wide");
    const resize = (width) => inFigma([{ key: "ui.alert", nodeId: set.nodeId, ops: [{ op: "look", tokens: {}, variants: set.variants.map((variant) => ({ nodeId: variant.nodeId, layers: [{ path: [], set: { width } }] })) }] }]);
    // A designer makes the Alert 100 wide. There its title and the note beside it no longer stand in one line, which the tool reads as no gap between
    // them. A run that writes nothing renders the Alert again at that width and says so. A render that was not made again fails here, and at 400 below.
    await resize(100);
    check(await dsc("status", 1).then((said) => said.includes('Figma has "100px"') && /gap of title: the contract has "[\d.]+px", code has "0px"/.test(said)), "status did not say what code shows at the width a designer gave the Alert: code was not rendered again at it before anything was written");
    // Played as the developer, the Alert gets a largest width: 300, which is 345 as a whole box. A designer goes beyond it, to 400, and before
    // anything is written the tool says how wide the Alert is in a box that wide. Then the largest width goes out again.
    change("src/Alert/Alert.module.css", "overflow: hidden;", "overflow: hidden; max-width: 300px;");
    await resize(400);
    check((await dsc("status", 1)).includes("root is declared 400px wide (shown-width), and the component is 345px wide in a box that wide"), "status did not name that the Alert, with a largest width, is not as wide as a designer made it");
    change("src/Alert/Alert.module.css", " max-width: 300px;", "");
    check((await dsc("status", 1)).includes('shown-width of root: the contract has "320px", Figma has "400px". Changed in Figma; sync writes "400px" to the contract.'), "status did not report the width a designer gave the Alert");
    // Code has no word on that width. A reader that does not give the box the width fails this sync, with code 1 and the line that names both
    // widths. Whether this run, which writes, rendered code again the loop cannot tell: without a largest width the Alert reads the same at 320 and 400.
    await dsc("sync --apply");
    check(alert().anatomy.root.styles["shown-width"] === "400px", "the contract did not take the designer's width");
    await dsc("sync"); // A second sync that had something to write would end with code 1, and this line throws.
  }],
  ["17. a default code does not write is seen in the look, a prop the contract keeps in code is not drawn in Figma, and one it keeps in Figma is none of code's (0054, 0055)", async () => {
    // A small component of its own. Its size has no default in its parameters: it takes it from a table, as the first real system does.
    mkdirSync(path.join(dir, "src/Tag"));
    writeFileSync(path.join(dir, "src/Tag/Tag.module.css"), ".tag {\n  display: inline-flex;\n  border-radius: var(--radius-full);\n  background-color: var(--color-neutral-bg);\n  color: var(--color-neutral-fg);\n  font-family: var(--font-family-body);\n  font-weight: var(--font-weight-medium);\n}\n\n.loud {\n  background-color: var(--color-info-bg);\n}\n\n.sm {\n  padding: 0 var(--space-2);\n  font-size: var(--font-size-xs);\n  line-height: var(--line-height-tight);\n}\n\n.md {\n  padding: var(--space-1) var(--space-3);\n  font-size: var(--font-size-sm);\n  line-height: var(--line-height-normal);\n}\n");
    writeFileSync(path.join(dir, "src/Tag/Tag.tsx"), 'import styles from "./Tag.module.css";\n\nconst rest = { size: "md" } as const;\n\nexport function Tag({ tone = "plain", size, children }: { tone?: "plain" | "loud"; size?: "sm" | "md"; children: string }) {\n  return <span className={`${styles.tag} ${tone === "loud" ? styles.loud : ""} ${styles[size ?? rest.size]}`}>{children}</span>;\n}\n');
    const tag = () => JSON.parse(read("contracts/tag.contract.json"));
    await dsc("generate src/Tag/Tag.tsx");
    check(tag().props.find((prop) => prop.name === "size").default === "md", "the contract did not take the size the Tag shows when its size is left out");
    // The person who says which side has what: the tone is code's alone, and Figma has a mark that code knows nothing of.
    const kept = tag();
    const mark = { name: "mark", type: { enum: ["none", "dot"] }, default: "none", only: "figma", bindings: { figma: { kind: "VARIANT", property: "Mark" } } };
    kept.props = [...kept.props.map((prop) => (prop.name === "tone" ? { name: "tone", type: prop.type, default: prop.default, only: "code", bindings: { code: prop.bindings.code } } : prop)), mark];
    writeFileSync(path.join(dir, "contracts/tag.contract.json"), `${JSON.stringify(kept, null, 2)}\n`);
    // The one set this sync draws goes on the loop's list, also when the sync fails after drawing it.
    await dsc("sync --apply").finally(() => tag().bindings.figma?.nodeId && drew(tag().id, tag().bindings.figma.nodeId));
    const set = await setOf(tag());
    const has = (name) => set.properties.find((one) => one.name === name);
    check(!has("Tone") && has("Mark") && set.variants.length === 4 * (1 + tag().states.length), "Figma's set does not have the two sizes with and without the mark, and nothing of the tone");
    check(has("Size")?.default === "Md", "Figma's set does not rest at the size code shows when it is left out");
    await dsc("sync");
    // A designer gives the marked ones other corners. The contract follows, and code is given no line: it shows no such combination.
    const variants = set.variants.filter((variant) => variant.values.Mark === "Dot").map((variant) => ({ nodeId: variant.nodeId, layers: [{ path: [], set: { topLeftRadius: 4, topRightRadius: 4, bottomRightRadius: 4, bottomLeftRadius: 4 } }] }));
    await inFigma([{ key: tag().id, nodeId: set.nodeId, ops: [{ op: "look", tokens: {}, variants }] }]);
    const said = await dsc("sync --apply");
    check(tag().when.some((rule) => rule.if.mark === "dot" && rule.set.root?.["border-top-left-radius"] === "4px"), "the contract has no rule for the designer's corners on the marked Tag");
    check(!said.includes("By hand"), "code was given a line for a combination it does not show");
    await dsc("sync");
  }],
  ["18. a component inside another is an instance of its set: it is told the options code gives it, a designer's other variant reaches the contract, and code is told by the component's name (0167)", async () => {
    mkdirSync(path.join(dir, "src/Notice"));
    writeFileSync(path.join(dir, "src/Notice/Notice.module.css"), ".notice {\n  display: flex;\n  align-items: center;\n  gap: var(--space-3);\n  padding: var(--space-3);\n  font-family: var(--font-family-body);\n  font-size: var(--font-size-sm);\n  line-height: var(--line-height-normal);\n  color: var(--color-info-fg);\n}\n.words {\n  flex: 1;\n  min-width: 0;\n}\n");
    const button = (variant) => `<Button variant={tone === "urgent" ? "primary" : "${variant}"} size="sm">{action}</Button>`;
    writeFileSync(path.join(dir, "src/Notice/Notice.tsx"), `import { Badge } from "../Badge/Badge";\nimport { Button } from "../Button/Button";\nimport styles from "./Notice.module.css";\n\nexport function Notice({ tone = "calm", action, children }: { tone?: "calm" | "urgent"; action: string; children: string }) {\n  return (\n    <div className={styles.notice}>\n      <Badge tone={tone === "urgent" ? "danger" : "info"}>New</Badge>\n      <span className={styles.words}>{children}</span>\n      ${button("secondary")}\n    </div>\n  );\n}\n`);
    const notice = () => JSON.parse(read("contracts/notice.contract.json"));
    await dsc("generate src/Notice/Notice.tsx");
    check(notice().anatomy.root.parts.button?.component === "ui.button" && notice().anatomy.root.parts.badge?.component === "ui.badge", "the contract does not name the Button and the Badge in the Notice");
    await dsc("sync --apply").finally(() => notice().bindings.figma?.nodeId && drew(notice().id, notice().bindings.figma.nodeId));
    const other = JSON.parse(read("contracts/button.contract.json"));
    const button2 = other.bindings.figma.nodeId;
    // The designer gave this property another name in step 7.
    const size = other.props.find((prop) => prop.name === "size").bindings.figma.property;
    const at = async (tone) => (await setOf(notice())).variants.find((variant) => variant.values.Tone === tone);
    const held = async (tone) => (await at(tone)).layer.children.find((layer) => layer.name === "button").instance;
    const [calm, urgent] = [await held("Calm"), await held("Urgent")];
    check(calm?.of === button2 && calm.properties.Variant === "Secondary" && urgent.properties.Variant === "Primary" && calm.properties[size] === "Sm", "Figma does not have the Button's instance with the options code gives it");
    check(calm.own?.includes("width") && calm.own.includes("height"), "the Button's instance is not as large as the Button's own set has it");
    await dsc("sync");
    // A designer gives the calm one another variant.
    const set = await setOf(notice());
    await inFigma([{ key: notice().id, nodeId: set.nodeId, ops: [{ op: "look", tokens: {}, variants: [{ nodeId: (await at("Calm")).nodeId, layers: [{ path: ["button"], instance: { of: button2, properties: { Variant: "Ghost" } } }] }] }] }]);
    const said = await dsc("sync --apply", 1);
    check(notice().anatomy.root.parts.button.styles["prop:variant"] === "ghost", "the contract did not take the designer's variant for the Button");
    check(said.includes("give Button (button) another variant: from secondary to ghost"), "code was not told which variant to give the Button");
    change("src/Notice/Notice.tsx", button("secondary"), button("ghost"));
    await dsc("sync --apply");
    await dsc("sync");
  }],
  ["19. a prop that takes another component is a switch and an instance swap on its layer, shown with the component the setup file names (0168), and an icon there has the color around it and the size it is given (0169)", async () => {
    const setup = read("dsc.config.json");
    writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...JSON.parse(setup), code: { ...JSON.parse(setup).code, slots: { mark: "ui.badge", icon: "ui.plus", "src/Panel/Panel.tsx:action": "ui.button" } } }, null, 2));
    for (const name of ["Panel", "Plus"]) mkdirSync(path.join(dir, "src", name));
    writeFileSync(path.join(dir, "src/Plus/Plus.tsx"), `export function Plus() {\n  return (\n    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">\n      <path d="M8 3v10M3 8h10" />\n    </svg>\n  );\n}\n`);
    writeFileSync(path.join(dir, "src/Panel/Panel.module.css"), ".panel {\n  display: flex;\n  align-items: center;\n  gap: var(--space-3);\n  padding: var(--space-3);\n  font-family: var(--font-family-body);\n}\n.calm {\n  background: var(--color-info-bg);\n}\n.urgent {\n  background: var(--color-danger-bg);\n  color: var(--color-danger-fg);\n}\n.urgent > svg {\n  width: 24px;\n  height: 24px;\n}\n.mark {\n  display: flex;\n}\n.words {\n  margin: 0;\n  font-size: var(--font-size-sm);\n  line-height: var(--line-height-normal);\n  color: var(--color-info-fg);\n}\n");
    writeFileSync(path.join(dir, "src/Panel/Panel.tsx"), `import type { ReactNode } from "react";\nimport styles from "./Panel.module.css";\n\nexport function Panel({ tone = "calm", icon, mark, action, children }: { tone?: "calm" | "urgent"; icon: ReactNode; mark?: ReactNode; action?: ReactNode; children: ReactNode }) {\n  return (\n    <div className={[styles.panel, styles[tone]].join(" ")}>\n      {icon}\n      {mark && <span className={styles.mark}>{mark}</span>}\n      <p className={styles.words}>{children}</p>\n      {action}\n    </div>\n  );\n}\n`);
    const panel = () => JSON.parse(read("contracts/panel.contract.json"));
    await dsc("generate src/Plus/Plus.tsx src/Panel/Panel.tsx");
    check(panel().props.find((prop) => prop.name === "mark")?.type.slot === "ui.badge" && panel().anatomy.root.parts.button?.slot === "action", "the contract does not say which props take a component");
    const plus = () => JSON.parse(read("contracts/plus.contract.json"));
    const done = await dsc("sync --apply").finally(() => [plus(), panel()].forEach((one) => one.bindings.figma?.nodeId && drew(one.id, one.bindings.figma.nodeId)));
    const set = await setOf(panel());
    const swaps = set.properties.filter((one) => one.kind === "INSTANCE_SWAP").map((one) => one.name).sort();
    check(swaps.join() === "Action swap,Icon swap,Mark swap", `the set does not have one instance swap for each such prop, but ${swaps.join() || "none"}`);
    check(set.variants.every(({ layer }) => layer.children.find((one) => one.name === "button")?.swapProperty === "Action swap"), "the Button's layer is not what the instance swap says");
    const icons = set.variants.map(({ values, layer }) => [values.Tone, layer.children.find((one) => one.name === "plus")]);
    check(icons.every(([tone, one]) => (tone === "Urgent" ? one?.values.width === 24 && one.bound.color : one?.instance?.own?.join() === "width,height,color")), "the icon is not 24 pixels in the danger color where the panel is urgent, and as its own component has it where it is calm");
    check(/Panel\n {4}2 of 2 variants look the same/.test(done), "the pictures of the panel are not the same on both sides");
    await dsc("sync");
  }],
  ["20. a token's new value in code reaches its variable, a variable's new value reaches the stylesheet, and the dark look has values of its own (0161)", async () => {
    const css = "src/tokens.css";
    const [was, setup] = [read(css), read("dsc.config.json")];
    const fileNow = () => plugin((link) => link.read([], [])).then((got) => got.file);
    const variable = async (name) => (await fileNow()).variables.find((one) => one.name === name && one.collection === "Tokens");
    const shown = ({ value }) => [value.r, value.g, value.b].map((part) => Math.round(part * 255)).join();
    try {
      change(css, "--color-neutral-bg: #f1f5f9", "--color-neutral-bg: #dbeafe");
      check((await dsc("status", 1)).includes("{color-neutral-bg}: code has #dbeafe, Figma has #f1f5f9. Changed in code."), "status did not say that the token has a new value in code");
      await dsc("sync --apply");
      const now = await variable("color-neutral-bg");
      check(shown(now.modes[0]) === "219,234,254", "the variable does not have the value code gave the token");
      // Played as a designer, the variable gets another value. The stylesheet follows, where a render proves the place.
      await plugin((link) => link.tokens([{ id: now.id, value: { r: 254, g: 243, b: 199, a: 1 } }]));
      await dsc("sync --apply");
      check(read(css).includes("--color-neutral-bg: #fef3c7;"), "the stylesheet did not take the designer's value for the token");
      // A dark look: the mode is added to the tool's collection, and each side gives the other its dark value.
      writeFileSync(path.join(dir, css), `${read(css)}\n.dark {\n  --color-neutral-bg: #1e293b;\n}\n`);
      writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...JSON.parse(setup), code: { ...JSON.parse(setup).code, modes: { Dark: ".dark" } } }, null, 2));
      // The mode stays in the file after a run, with what that run left in it. So a second run meets values nobody agreed on, and names the side.
      await dsc("sync --apply --prefer code");
      const dark = (await variable("color-neutral-bg")).modes.find((one) => one.name === "Dark");
      check(dark && shown(dark) === "30,41,59", "the variable does not have the token's dark value");
      await plugin((link) => link.tokens([{ id: now.id, mode: "Dark", value: { r: 15, g: 23, b: 42, a: 1 } }]));
      await dsc("sync --apply");
      check(read(css).includes("--color-neutral-bg: #0f172a;") && read(css).includes("--color-neutral-bg: #fef3c7;"), "the stylesheet did not take the dark value, or lost the light one");
      await dsc("sync");
    } finally {
      // The variables stay in the file after a run, so they are put back as the fixture has them.
      writeFileSync(path.join(dir, css), was);
      writeFileSync(path.join(dir, "dsc.config.json"), setup);
      await dsc("sync --apply --prefer code");
    }
  }],
];

// Anything else that fails in prepare is said as it is: the script does not know then what was removed and what was copied.
await prepare();
if (process.argv.includes("--prepare")) {
  console.log("A fresh copy of the fixture is in fixtures/ui/.loop. The steps are in docs/demo-stage-2.md and docs/demo-stage-3.md.");
  process.exit(0);
}
for (const [title, run] of steps) {
  const started = Date.now();
  try {
    await run();
    console.log(`ok      ${title} (${((Date.now() - started) / 1000).toFixed(1)} s)`);
  } catch (error) {
    stop(`FAILED  ${title}\n\n${error.message}\n\nThe copy is left as it was in fixtures/ui/.loop.`);
  }
}
console.log(`\nAll ${steps.length} steps did what they should, on the fixture, in this one Figma file. That shows the loop runs here; it is not proof for any other system.`);
