// The page's own controls, on the browser's: a choice, a box to type in, a switch. Each is one box of one height, with its name in it.
// They stay a <select> and an <input>, so the keyboard, a screen reader and a phone have what they know.
import { CaretDown } from "@phosphor-icons/react/dist/csr/CaretDown";
import type { ComponentProps, CSSProperties, ReactNode } from "react";

/** The caret is the page's, a fixed distance from the edge. The browser's own sits against it. */
export const Select = (props: ComponentProps<"select">) => <span className="sel"><select {...props} /><CaretDown weight="bold" aria-hidden="true" /></span>;

/** `--name` and `--long`: how many letters the name and the longest option have. The name's are all as wide (mono), so the room for it is known. */
const sized = (name: string, long: number) => ({ "--name": name.length, "--long": long }) as CSSProperties;
const Named = ({ name, long = 0, children }: { name: string; long?: number; children: ReactNode }) => <label className="named" style={sized(name, long)}><span>{name}</span>{children}</label>;

export const Choice = ({ name, value, options, onGive }: { name: string; value: string; options: string[]; onGive: (value: string) => void }) => (
  <Named name={name} long={Math.max(...options.map((one) => one.length))}>
    <Select value={value} onChange={({ target }) => onGive(target.value)}>{options.map((one) => <option key={one}>{one}</option>)}</Select>
  </Named>
);
export const Words = ({ name, value, onGive }: { name: string; value: string; onGive: (value: string) => void }) => (
  <Named name={name}><input type="text" value={value} onChange={({ target }) => onGive(target.value)} /></Named>
);
export const Toggle = ({ name, value, onGive }: { name: string; value: boolean; onGive: (value: boolean) => void }) => (
  <label className="toggle"><span>{name}</span><input type="checkbox" checked={value} onChange={({ target }) => onGive(target.checked)} /></label>
);
