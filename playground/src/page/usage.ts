// The line of code that gives what the stage shows, as a person would write it.
import type { CodeProp } from "@dsc/core";

const text = (value: string) => (/["{}<>\\]/.test(value) ? `{${JSON.stringify(value)}}` : `"${value}"`);
/** Props at their default are left out, as they would be. */
export function usageOf(name: string, props: Record<string, unknown>, has: CodeProp[]): string {
  const { children, ...rest } = props;
  const said = Object.entries(rest).filter(([prop, value]) => value !== (has.find((one) => one.name === prop)?.default ?? (value === false ? false : undefined))).map(([prop, value]) => (value === true ? prop : `${prop}=${typeof value === "string" ? text(value) : `{${String(value)}}`}`));
  const open = [`<${name}`, ...said].join(" ");
  return typeof children === "string" && children ? `${open}>${/[{}<>]/.test(children) ? `{${JSON.stringify(children)}}` : children}</${name}>` : `${open} />`;
}
