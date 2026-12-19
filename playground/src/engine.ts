// One run of the tool. `run` and `report` are what `dsc status` and `dsc sync` are made of (packages/cli/src/cli.ts); this file calls them
// and hands back what they said. It decides nothing. It works on whatever disk node:fs is: a real one in Node, the one in memory in the page.
import type { CodeProp, Contract, Decision, Side } from "@dsc/core";
import { loadConfig } from "../../packages/cli/src/config";
import { failing, report } from "../../packages/cli/src/report";
import { run } from "../../packages/cli/src/sync";
import type { Item } from "../../packages/cli/src/sync";
import { linkTo } from "./standin";
import type { Figma } from "./standin";

export interface Command {
  command: "status" | "sync" | "generate";
  name: string;
  apply?: boolean;
  allowDelete?: boolean;
  prefer?: Side;
  /** The contract's file, where it is not the one the playground names after the component (contracts/button.contract.json). */
  file?: string;
}
export type Move = Pick<Decision, "address" | "action" | "from" | "to" | "values">;
export interface Said {
  /** The report, line for line as the tool prints it. */
  lines: string[];
  code: 0 | 1;
  /** The engine found two sides that changed one fact, and no side was named. */
  conflict: boolean;
  /** Something was removed on one side, and the tool takes nothing out of another without --allow-delete. */
  held: boolean;
  /** Why nothing was compared: a contract that is no contract, say. */
  blocked?: string;
  /** Why the component's look was not read: its sources do not build, say. */
  unseen?: string;
  /** Each fact that is not settled, as the engine decided it: where it changed, and where sync takes it. */
  moves: Move[];
  /** What is left for a person to do, in the tool's words. */
  hand: string[];
  /** The contract as a sync would leave it, and the props code has. Left out where the tool could not read them. */
  contract?: Contract;
  props?: CodeProp[];
}

export async function perform(root: string, figma: Figma, { command, name, file, ...how }: Command): Promise<Said> {
  const config = loadConfig(root);
  const id = name.toLowerCase();
  const path = file ?? `${config.contracts}/${id}.contract.json`;
  const empty: Contract = { contract: 1, id: `${config.idPrefix}.${id}`, name, bindings: { code: { file: `src/${name}/${name}.tsx`, export: name } }, props: [], states: [] };
  const apply = command === "generate" || Boolean(how.apply);
  const result = await run(
    config,
    command === "generate"
      ? { targets: [path], apply, allowDelete: false, figma: "dsc generate reads code", fresh: [{ path, contract: empty }] }
      : // A contract that is no valid JSON has no name, so it is asked for by its file.
        { targets: [path], apply, allowDelete: Boolean(how.allowDelete), figma: true, sync: command === "sync", ...(how.prefer ? { prefer: how.prefer } : {}) },
    async () => linkTo(figma),
  );
  // The run's own items carry the component as it was read, which their public type leaves out.
  const item = result.items[0] as (Item & { code?: { props: CodeProp[] } | null }) | undefined;
  const moves = (item?.blocked ? [] : (item?.evaluation?.decisions ?? [])).filter((one) => one.action !== "none").map(({ address, action, from, to, values }): Move => ({ address, action, from, to, values }));
  const unseen = /^How it looks in code was not read: (.*)$/s;
  return {
    lines: report(result, command === "status" ? "status" : apply ? "apply" : "sync"),
    code: failing(result) ? 1 : 0,
    conflict: moves.some((one) => one.action === "conflict"),
    held: moves.some((one) => one.action === "held"),
    moves,
    hand: item?.todo ?? [],
    ...(item?.blocked ? { blocked: item.blocked } : {}),
    ...(item?.notes.some((one) => unseen.test(one)) ? { unseen: item.notes.map((one) => unseen.exec(one)?.[1]).find(Boolean)! } : {}),
    ...(item?.evaluation && !item.blocked ? { contract: item.evaluation.contract } : {}),
    ...(item?.code ? { props: item.code.props } : {}),
  };
}
