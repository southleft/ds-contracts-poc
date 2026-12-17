import type { Side } from "@dsc/core";
/** The mark: code, contract, Figma, in that order. A filled square is the one meant. Its styles are the shared header's. */
export const Mark = ({ on }: { on: Side[] }) => <span className="mark" aria-hidden="true">{(["code", "contract", "figma"] as const).map((side) => <i key={side} className={on.includes(side) ? "on" : undefined} />)}</span>;
