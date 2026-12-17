// What crosses the bridge between the CLI and the plugin. Data only: read, apply, and a press of one of the window's two buttons.
import type { Names } from "./contract";
import type { FigmaSet, Op } from "./figma";
import type { FigmaFile, FigmaPicture, VariableWrite } from "./look";

/** Also in packages/plugin/manifest.json. Change both or neither. */
export const BRIDGE_PORT = 9410;
export const PROTOCOL = 15;
/** What the plugin says of a drawing no color was written to: a side with no value that sync writes to all the same (0303). */
export const UNWRITTEN = "no color has been written to it yet";
/** What the CLI may ask of the plugin. The plugin's window passes on nothing else that comes over the bridge. */
export const ASKS: readonly string[] = ["read", "apply", "press", "pictures", "images", "tokens"];
/** Whether two file keys name one file. No key is no match: a node id counts only in a file both sides name. */
export const sameFile = (one: string | undefined, other: string | undefined): boolean => Boolean(one) && one === other;

/** The plugin's first message: which file it has open. */
export interface Hello {
  type: "hello";
  protocol: number;
  fileKey: string;
  fileName: string;
}

export interface ReadTarget {
  /** The contract id; replies use it to say which answer is whose. */
  key: string;
  name: string;
  nodeId?: string;
}
export interface ReadItem {
  key: string;
  set?: FigmaSet;
  /** The node the contract is bound to is not in the file any more. */
  gone?: boolean;
  /** Unbound sets with the contract's name. Offered for pairing, never adopted silently. */
  candidates?: { nodeId: string; page: string }[];
  error?: string;
}

/** A set on a page, by its name. */
export interface SetName {
  nodeId: string;
  name: string;
  /** The contract the tool made the set for, where the set carries the tool's mark. */
  marker?: string;
  /** What the set lies in on its page, outermost first: the names of sections and frames. Left out: it lies on the page itself. */
  within?: string[];
}

export interface ApplyTarget {
  key: string;
  /** Left out when the first operation creates the set. */
  nodeId?: string;
  ops: Op[];
}
export interface ApplyItem {
  key: string;
  /** The set as it reads after the operations. */
  set?: FigmaSet;
  error?: string;
}

/** Every request names the file. The plugin refuses when it has a different one open. */
export type Request =
  | { type: "read"; id: number; fileKey: string; targets: ReadTarget[]; /** Font families the answer should list the styles of. */ fonts: string[]; /** A page whose sets the answer should list. */ page?: string }
  | { type: "apply"; id: number; fileKey: string; page: string; targets: ApplyTarget[]; /** The names the setup file declares. The plugin notes them on every set it writes to. */ names?: Names }
  | { type: "pictures"; id: number; fileKey: string; nodeId: string }
  /** The files behind the pictures a set shows, by their hash, for a new component (0206). */
  | { type: "images"; id: number; fileKey: string; hashes: string[] }
  /** New values for variables, each written by itself (0161). */
  | { type: "tokens"; id: number; fileKey: string; writes: VariableWrite[] }
  /** What a person does in the plugin's window, for the live loop: Copy with this set selected, or Paste with this text in the box. */
  | { type: "press"; id: number; fileKey: string; button: "copy"; select: string }
  | { type: "press"; id: number; fileKey: string; button: "paste"; text: string };

export type Reply =
  | { type: "read"; id: number; items: ReadItem[]; file: FigmaFile; /** The sets on the page the request named, in the order they lie on it. */ sets?: SetName[] }
  | { type: "apply"; id: number; items: ApplyItem[]; file: FigmaFile }
  | { type: "pictures"; id: number; pictures: FigmaPicture[] }
  /** Each one's bytes as base64. One the file does not have, or that is larger than PICTURE_LIMIT, is left out. */
  | { type: "images"; id: number; images: Record<string, string> }
  /** What Figma refused, by the write's place in the list, and the file as it then is. */
  | { type: "tokens"; id: number; refused: { at: number; why: string }[]; file: FigmaFile }
  /** What the window says after the press, and for Copy the contract it puts on the clipboard, and what the window says where the clipboard does not take it. */
  | { type: "press"; id: number; lines: string[]; text?: string; unwritten?: string[] }
  | { type: "error"; id: number; message: string };
