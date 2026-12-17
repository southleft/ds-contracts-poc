// The set's own panel: its layers with their fields, and its properties. Each control makes the edit a designer makes.
import type { FigmaProperty, FigmaSet, FigmaVariant, RawLayer, Rgba } from "@dsc/core";
import { FrameCorners } from "@phosphor-icons/react/dist/csr/FrameCorners";
import { Plus } from "@phosphor-icons/react/dist/csr/Plus";
import { Shapes } from "@phosphor-icons/react/dist/csr/Shapes";
import { TextT } from "@phosphor-icons/react/dist/csr/TextT";
import { X } from "@phosphor-icons/react/dist/csr/X";
import { useState } from "react";
import { Select } from "./Controls";
import type { State } from "../worker";
import { edit, fieldsOf, give, layerAt, worths } from "./figma";
import type { Field, Given, Reach } from "./figma";
import { Tabs } from "./Tabs";
import { PROPERTIES } from "./marks";
import type { Mark } from "./marks";

interface Props {
  name: string;
  state: State;
  set: FigmaSet;
  variant: FigmaVariant | undefined;
  marks: Record<Mark, string[]>;
  locked: boolean;
  jump: { n: number };
  onChange: (next: State) => void;
}
const hex = (value: unknown) => (value ? `#${[(value as Rgba).r, (value as Rgba).g, (value as Rgba).b].map((one) => Math.round(one).toString(16).padStart(2, "0")).join("")}` : "none");
const colorOf = (text: string): Rgba => ({ r: parseInt(text.slice(1, 3), 16), g: parseInt(text.slice(3, 5), 16), b: parseInt(text.slice(5, 7), 16), a: 1 });
const css = (value: unknown) => (value ? `rgb(${(value as Rgba).r} ${(value as Rgba).g} ${(value as Rgba).b} / ${(value as Rgba).a})` : "transparent");

/** A box that says what it was given once the person is done with it: on Enter, or on leaving it. */
function Box({ label, value, type = "text", disabled, onDone }: { label: string; value: string; type?: string; disabled?: boolean; onDone: (text: string) => void }) {
  const [text, setText] = useState<string>();
  const done = () => {
    if (text !== undefined && text.trim() !== "" && text !== value) onDone(text.trim());
    setText(undefined);
  };
  return <input aria-label={label} type={type} value={text ?? value} disabled={disabled} step="any" onChange={(event) => setText(event.target.value)} onBlur={done} onKeyDown={(event) => event.key === "Enter" && done()} />;
}

function FieldRow({ field, layer, state, locked, onGive }: { field: Field; layer: RawLayer; state: State; locked: boolean; onGive: (given: Given) => void }) {
  const values = field.keys.map((key) => layer.values[key]);
  const [value, bound] = [values[0], layer.bound[field.keys[0]!]];
  const mixed = field.keys.some((key) => JSON.stringify([layer.values[key], layer.bound[key]]) !== JSON.stringify([value, bound]));
  const worth = worths(state.files);
  const { variables } = state.figma.file;
  const token = variables.find((one) => one.id === bound)?.name;
  const offered = variables.filter((one) => one.type === (field.kind === "color" ? "COLOR" : "FLOAT") && worth.has(one.name)).map((one) => one.name).sort();
  const families = [...new Set(offered.map((one) => one.split("-")[0]!))];
  const id = `field ${field.label}`.replaceAll(/\W+/g, "-");
  return (
    <div className="field">
      <label htmlFor={id}>{field.label}</label>
      <Select id={id} value={mixed ? "mixed" : (token ?? "")} disabled={locked} onChange={({ target }) => onGive(target.value ? { value: worth.get(target.value)!, token: target.value } : { value: (value ?? { r: 0, g: 0, b: 0, a: 1 }) as number | Rgba })}>
        {mixed && <option value="mixed" disabled>Mixed</option>}
        <option value="">No variable</option>
        {families.map((family) => <optgroup key={family} label={family}>{offered.filter((one) => one.split("-")[0] === family).map((one) => <option key={one} value={one}>{one}</option>)}</optgroup>)}
      </Select>
      {field.kind === "color" ? (
        <span className="worth"><i className="swatch" style={{ background: css(value) }} />{token || mixed ? hex(value) : <input type="color" aria-label={`${field.label}, plain value`} value={value ? hex(value) : "#000000"} disabled={locked} onChange={({ target }) => onGive({ value: colorOf(target.value) })} />}</span>
      ) : (
        <span className="worth">{mixed ? values.join(", ") : token ? `${value as number} px` : <Box label={`${field.label}, in pixels`} type="number" value={String(value)} disabled={locked} onDone={(text) => Number.isFinite(Number(text)) && onGive({ value: Number(text) })} />}</span>
      )}
    </div>
  );
}

const Kind = ({ type }: { type: string }) => (type === "frame" ? <FrameCorners aria-hidden="true" /> : type === "text" ? <TextT aria-hidden="true" /> : <Shapes aria-hidden="true" />);

function Layers({ name, state, set, variant, locked, onChange }: Props) {
  const [path, setPath] = useState<string[]>([]);
  const [reach, setReach] = useState<Reach>("same");
  if (!variant?.layer) return <p className="empty">The set has no variant for this combination.</p>;
  const at = layerAt(variant.layer, path) ? path : [];
  const layer = layerAt(variant.layer, at)!;
  const fields = fieldsOf(layer);
  const rows: { layer: RawLayer; path: string[] }[] = [];
  const walk = (one: RawLayer, where: string[]) => { rows.push({ layer: one, path: where }); one.children.forEach((child) => walk(child, [...where, child.name])); };
  walk(variant.layer, []);
  return (
    <div className="layers">
      <ul aria-label="Layers of this variant">
        {rows.map((row) => (
          <li key={row.path.join("/")} style={{ paddingLeft: `${row.path.length * 14}px` }}>
            <button type="button" aria-pressed={row.path.join("/") === at.join("/")} onClick={() => setPath(row.path)}>
              <Kind type={row.layer.type} />{row.path.length ? row.layer.name : name}<span className="note"> {row.layer.type}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="fields">
        {fields.length === 0 && <p className="empty">Nothing of this layer can be changed here.</p>}
        {fields.map((field) => <FieldRow key={field.label} field={field} layer={layer} state={state} locked={locked} onGive={(given) => onChange(give(state, name, variant.nodeId, at, field.keys, given, reach))} />)}
        {fields.length > 0 && set.variants.length > 1 && (
          <div className="field reach">
            <label htmlFor="reach">Change it in</label>
            <Select id="reach" value={reach} onChange={({ target }) => setReach(target.value as Reach)}>
              <option value="same">variants with the same value</option>
              <option value="this">this variant</option>
              <option value="every">every variant</option>
            </Select>
          </div>
        )}
      </div>
    </div>
  );
}

function Properties({ name, state, set, locked, onChange }: Props) {
  const does = (...ops: Parameters<typeof edit>[2]) => onChange(edit(state, name, ops));
  const taken = (property: FigmaProperty, text: string) => property.options!.includes(text);
  return (
    <ul className="properties">
      {set.properties.map((property) => (
        <li key={property.name}>
          <div className="property">
            <Box label={`Name of the property ${property.name}`} value={property.name} disabled={locked} onDone={(to) => !set.properties.some((one) => one.name === to) && does({ op: "renameProperty", from: property.name, to, kind: property.kind, ...(property.id ? { id: property.id } : {}) })} />
            <span className="note">{{ VARIANT: "variants", TEXT: "text", BOOLEAN: "true or false", INSTANCE_SWAP: "instance" }[property.kind as string]}</span>
          </div>
          {property.options && (
            <ul className="options" aria-label={`Options of ${property.name}`}>
              {property.options.map((option) => (
                <li key={option}>
                  <Box label={`Name of the option ${option}`} value={option} disabled={locked} onDone={(to) => !taken(property, to) && does({ op: "renameOption", property: property.name, from: option, to })} />
                  <button type="button" aria-label={`Delete the option ${option} and its variants`} disabled={locked || property.options!.length < 2} onClick={() => does({ op: "removeOption", property: property.name, option })}><X weight="bold" aria-hidden="true" /></button>
                </li>
              ))}
              <li><button type="button" className="btn" disabled={locked} onClick={() => { let n = 1; while (taken(property, `New ${n}`)) n++; does({ op: "addOption", property: property.name, option: `New ${n}`, cloneFrom: property.options!.at(-1)! }); }}><Plus weight="bold" aria-hidden="true" />Add option</button></li>
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}

export function SetPanel(props: Props) {
  const mark = (["changed", "followed"] as const).find((one) => props.marks[one].includes(PROPERTIES));
  return <Tabs label="The Figma set" jump={props.jump} tabs={[{ name: "Layers", body: () => <Layers {...props} /> }, { name: "Properties", mark, body: () => <Properties {...props} /> }]} />;
}
