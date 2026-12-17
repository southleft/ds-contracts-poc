// What the plugin does by itself, from its window: Copy puts a set's contract on the clipboard, and Paste draws a set from a contract.
// There is no setup file here and no code. So names cross as the set was last written under, or else by the tool's defaults,
// and a token is worth what its variable holds. This file calls Figma and shows lines. Every sentence it shows is made in core (`says.ts`),
// where each has a test: a window has none.
import { DEFAULT_NAMES, NOTHING_SELECTED, NOT_JSON, contractOf, copyLines, formatContract, isToken, pasteLines, pasteRound, picturesOf, rulesOf, sameFile, stemOf, takenLine, tokenOf, tokensOf, twinsLine, unreadLine, validateContract, wentLine } from "@dsc/core";
import type { ApplyItem, Contract, FigmaSet, Pasted, RawToken, Seen } from "@dsc/core";
import { fileInfo, learn, sketch } from "./look";
import { describe, find, isSet, layersOf, message, pageOf, setsUnder } from "./read";
import type { SetNode } from "./read";
import { MARK, applyTargets } from "./write";

/**
 * The contract of the set that is selected, or that the selection is in, as `generate --from figma` would write it. Nothing in the file
 * changes. `lines`: what the window says once the clipboard has taken the text. `unwritten`: what it says where the clipboard did not.
 */
export async function copy(): Promise<{ text?: string; lines: string[]; unwritten?: string[] }> {
  let node: BaseNode | null = figma.currentPage.selection[0] ?? null;
  while (node && node.type !== "PAGE" && !isSet(node)) node = node.parent;
  if (!node || !isSet(node)) return { lines: [NOTHING_SELECTED] };
  await learn();
  let set: FigmaSet;
  try {
    await sketch(node);
    set = describe(node);
  } catch (error) {
    return { lines: [unreadLine(node.name, message(error), "copied")] };
  }
  const { naming, disabledProp } = set.names ?? DEFAULT_NAMES;
  const [id, named] = [stemOf(node.name), Boolean(set.names)];
  if (id === undefined) return { lines: copyLines({ name: node.name, named }, false) };
  const { contract, ...made } = contractOf(set, await fileInfo([], layersOf([{ set }])), naming, { id, fileKey: figma.fileKey ?? "", disabledProp });
  const say = (taken: boolean) => copyLines({ name: node.name, id, named, made }, taken);
  return made.errors.length ? { lines: say(false) } : { text: formatContract(contract), lines: say(true), unwritten: say(false) };
}

/** What a variable is worth in its collection's first mode, said as code would say it: a color, pixels, a plain number, or a font family. */
async function worth(variable: Variable, fields: Set<string>): Promise<RawToken | undefined> {
  let value: VariableValue | undefined;
  for (let at: Variable | null = variable, hops = 0; at && hops < 8; hops++) {
    const collection = await figma.variables.getVariableCollectionByIdAsync(at.variableCollectionId);
    value = collection ? at.valuesByMode[collection.defaultModeId] : undefined;
    at = typeof value === "object" && "type" in value && value.type === "VARIABLE_ALIAS" ? await figma.variables.getVariableByIdAsync(value.id) : null;
  }
  const token = (type: RawToken["type"], resolved: string): RawToken => ({ type, marker: "", resolved });
  if (typeof value === "string") return token("family", value);
  // A variable that gives a layer its opacity counts from 0 to 100 in Figma, and from 0 to 1 in code.
  if (typeof value === "number") return fields.has("opacity") ? token("number", String(value / 100)) : fields.has("font-weight") ? token("number", String(value)) : token("length", `${value}px`);
  if (typeof value === "object" && "r" in value) return token("color", `rgba(${[value.r, value.g, value.b].map((part) => Math.round(part * 255)).join(", ")}, ${"a" in value ? value.a : 1})`);
  return undefined;
}

/**
 * Draws the set a contract describes: the set the contract is bound to in this file, on whatever page it is, else the one the tool
 * made for it on the open page, else a new one there. Core says whether it may, and what to do in each round. Hands back what to say in the window.
 */
export async function paste(text: string): Promise<string[]> {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return [NOT_JSON];
  }
  await learn();
  // Of the pictures the contract shows, the ones this file has. Asked only of what is a contract.
  const pictures = validateContract(value).length ? [] : picturesOf(value as Contract).filter((hash) => Boolean(figma.getImageByHash(hash)));
  // Nothing is looked up before core has said that this is a contract. Everything else is judged in the rounds below, against the set the
  // contract goes with and under that set's names: what holds only for a set that is still to be made must not stop a contract that has one.
  const first = validateContract(value).length ? pasteRound(value, null, await fileInfo([], []), {}, [], pictures) : undefined;
  if (first && "refused" in first) return first.refused;
  const contract = value as Contract;
  const bound = sameFile(contract.bindings.figma?.fileKey, figma.fileKey ?? undefined) ? contract.bindings.figma?.nodeId : undefined;
  let node: SetNode | null = bound === undefined ? null : await find(bound);
  // The set the contract is bound to may be on another page. A second set is never made for it: Paste goes to where it is.
  const home = node && pageOf(node);
  const went = Boolean(home && home !== figma.currentPage);
  if (home && went) await figma.setCurrentPageAsync(home);
  // A designer may have put the set into a section or a frame. It is still the set: every set on the page counts, not only those that lie on it directly.
  const sets = setsUnder(figma.currentPage);
  // Figma copies the tool's mark when a designer duplicates a set. With more than one, none is taken: the first on the page is no better than the next.
  const marked = sets.filter((set) => set.getPluginData(MARK) === contract.id);
  if (!node && marked.length > 1) return [twinsLine(marked.map((set) => set.name))];
  node ??= marked[0] ?? null;
  if (!node && sets.some((set) => set.name === contract.name)) return [takenLine(contract.name)];
  const fresh = !node;
  const variables = await figma.variables.getLocalVariablesAsync();
  const tokens: Record<string, RawToken> = {};
  for (const [id, fields] of tokensOf(contract)) {
    const variable = variables.find((one) => tokenOf({ id: one.id, name: one.name, type: "FLOAT", ...(one.codeSyntax.WEB ? { syntax: one.codeSyntax.WEB } : {}) }) === id);
    const is = variable && (await worth(variable, fields));
    if (is) tokens[id] = is;
  }
  const rules = rulesOf(contract);
  const named = [rules.styles, ...rules.when.map((rule) => rule.set)].flatMap((set) => Object.values(set).flatMap((fields) => (fields["font-family"] && !isToken(fields["font-family"]) ? [fields["font-family"]] : [])));
  const families = [...new Set([...named, ...Object.values(tokens).flatMap((token) => (token.type === "family" ? [token.resolved] : []))])];
  let [drawn, problems, before, seen]: [string[], string[], string[] | undefined, Seen | undefined] = [[], [], undefined, undefined];
  let put: string[] | undefined;
  /** Shows the person the set this was about, and says what the press came to. Every sentence is core's. */
  const say = (failed?: Pasted["failed"], stopped = false): string[] => {
    if (node) [figma.currentPage.selection] = [[node]];
    if (node) figma.viewport.scrollAndZoomIntoView([node]);
    return pasteLines({ name: contract.name, page: figma.currentPage.name, went, fresh, problems, before: before!, seen: seen!, stopped, ...(put ? { put } : {}), ...(failed ? { failed } : {}) });
  };
  for (let round = 0; ; round++) {
    let set: FigmaSet | null;
    try {
      set = node ? describe(node) : null;
    } catch (error) {
      return round ? say({ error: message(error), left: true }) : [...(went ? [wentLine(figma.currentPage.name)] : []), unreadLine(node!.name, message(error), "drawn")];
    }
    const step = pasteRound(contract, set, await fileInfo(families, set ? layersOf([{ set }]) : []), tokens, drawn, pictures);
    // After a write, "nothing was drawn" would not be true any more: what stops the tool then is said as a write that did not go through.
    if ("refused" in step) return round ? say({ error: step.refused.join(" "), left: true, refused: true }) : [...(went ? [wentLine(figma.currentPage.name)] : []), ...step.refused];
    [before, seen, problems] = [before ?? step.seen.agreed, step.seen, [...new Set([...problems, ...step.problems])]];
    // Four writes at most. A look comes after the last of them, so what is said is what the set reads as now.
    if (!step.ops.length || round === 4) return say(undefined, step.ops.length > 0);
    const item: ApplyItem | undefined = (await applyTargets(figma.currentPage, [{ key: contract.id, ...(node ? { nodeId: node.id } : {}), ops: step.ops }], step.names)).items[0];
    node = item?.set ? await find(item.set.nodeId) : node;
    // A write that stops halfway leaves what it had done. That is said, so nobody takes the set for drawn.
    if (!item || item.error !== undefined) return say({ error: item?.error ?? "no answer", left: Boolean(node) });
    [drawn, put] = [step.drawn, [...(put ?? []), ...step.ops.flatMap((op) => (op.op === "look" ? (op.mends ?? []) : []))]];
  }
}
