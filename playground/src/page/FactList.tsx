// The contract's facts in words, for the combination the pictures show. Where another side has another value, the row says which and what.
import { lookParts } from "@dsc/core";
import type { Contract, Prop, Rgba, Side } from "@dsc/core";
import { Fragment, useEffect, useRef } from "react";
import type { Move } from "../engine";
import { rowsOf } from "./facts";
import type { Row } from "./facts";
import type { Mark } from "./marks";
import { optionsOf, valueOf } from "./shown";
import type { Shown } from "./shown";
import { SIDE, and } from "./standing";

interface Props {
  contract: Contract;
  shown: Shown;
  moves: Move[];
  /** The contract before the last change, and who made that change. */
  was: Contract | undefined;
  by: Mark | undefined;
  worth: Map<string, number | Rgba>;
}
/** What stands under a row's value: who has another one. Both sides are told at once where they have the same. */
function asideOf({ others, value }: Pick<Row, "others" | "value">): string {
  const { code, figma, was } = others;
  if (code !== undefined && code === figma) return `code and Figma have ${code}`;
  const told = (["code", "figma"] as const).flatMap((side) => (others[side] === undefined ? [] : [`${SIDE[side]} has ${others[side]}`]));
  return told.length ? told.join(", ") : was !== undefined && was !== value ? `was ${was}` : "";
}
function Value({ text, worth }: { text: string; worth: Props["worth"] }) {
  const color = worth.get(text);
  return <>{typeof color === "object" && <i className="swatch" style={{ background: `rgb(${color.r} ${color.g} ${color.b})` }} />}{text}</>;
}
/** A prop with its words. One that a side does not have, or that is new, is marked and said. */
function PropRow({ prop, shown, moves, was, by }: { prop: Prop; shown: Shown; moves: Move[]; was: Prop | undefined; by: Mark | undefined }) {
  const at = moves.filter((move) => !lookParts(move.address));
  const lacking = (option: string): Side[] => {
    const move = at.find((one) => one.address === `props/${prop.name}/options/${option}`);
    return move ? (["code", "figma"] as const).filter((side) => move.values[side] === undefined) : [];
  };
  const fresh = (option: string) => was !== undefined && !optionsOf(was).includes(option);
  const options = optionsOf(prop);
  const told = options.filter((option) => lacking(option).length);
  const news = options.filter(fresh);
  // What another side has and the contract does not: an option, or another name in Figma.
  const more = at.flatMap(({ address, values }) => {
    const [, option] = address.split(`props/${prop.name}/options/`);
    const [, name] = address.split(`props/${prop.name}/figma/values/`);
    if (name && values.figma !== undefined) return [`Figma calls ${name} ${String(values.figma)}`];
    return option && values.contract === undefined ? [`${and((["code", "figma"] as const).filter((side) => values[side] !== undefined))} also has ${option}`] : [];
  });
  const named = (one: Prop | undefined) => one?.bindings?.figma?.values ?? {};
  const renamed = was ? Object.entries(named(prop)).filter(([option, name]) => named(was)[option] !== name).map(([option, name]) => `${option} is ${name} in Figma`) : [];
  const said = told.length ? `${told.join(", ")}: not in ${and(told.flatMap(lacking)).replace(" and ", " or ")}` : (more[0] ?? (news.length ? `${news.join(", ")} is new` : renamed[0]));
  const mark: Mark | undefined = told.length || more.length ? "changed" : said ? by : undefined;
  return (
    <div className={`row ${mark ?? ""}`}>
      <dt><code>{prop.name}</code></dt>
      <dd>
        {options.length ? <span>{options.map((option, i) => <Fragment key={option}>{i > 0 && " "}<span className={`option${option === valueOf(shown, prop) ? " on" : ""}${lacking(option).length || fresh(option) ? " new" : ""}`}>{option}</span></Fragment>)}</span> : <span>{prop.type === "boolean" ? "true or false" : "text"}</span>}
        {mark && <small>{said}</small>}
      </dd>
    </div>
  );
}
export function FactList({ contract, shown, moves, was, by, worth }: Props) {
  const list = useRef<HTMLDivElement>(null);
  const rows = rowsOf(contract, shown, moves, was);
  const parts = [...new Set(rows.map((row) => row.part))];
  const marked = JSON.stringify(rows.filter((row) => asideOf(row)));
  // The first row with something to say is brought into view. Only this list moves.
  useEffect(() => {
    const [box, row] = [list.current!, list.current!.querySelector<HTMLElement>(".row.changed, .row.followed")];
    if (row) box.scrollTop = row.offsetTop - box.clientHeight / 3;
  }, [marked, contract.props.length]);
  return (
    <div className="facts" ref={list} tabIndex={0} role="region" aria-label={`What the contract says of this ${contract.name}`}>
      <dl>
        {contract.props.filter((prop) => prop.visual !== false).map((prop) => <PropRow key={prop.name} prop={prop} shown={shown} moves={moves} was={was?.props.find((one) => one.name === prop.name)} by={by} />)}
      </dl>
      {parts.map((part) => (
        <section key={part}>
          <h3><code>{part}</code></h3>
          <dl>
            {rows.filter((row) => row.part === part).map((row) => {
              const aside = asideOf(row);
              const mark = aside ? (row.others.code !== undefined || row.others.figma !== undefined ? "changed" : (by ?? "")) : "";
              return <div key={row.label} className={`row ${mark}`}><dt>{row.label}</dt><dd><span title={row.value}><Value text={row.value} worth={worth} /></span>{aside && <small>{aside}</small>}</dd></div>;
            })}
          </dl>
        </section>
      ))}
    </div>
  );
}
