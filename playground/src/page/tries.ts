// The changes the page offers as buttons, each with its address (#badge/padding). Each is an edit a person could make by hand: some text in a
// file, or a designer's change to the set. A button does nothing else: what comes of it is the tool's to say. `make` says "made" where what
// it would leave is there already, and nothing where what it changes is not there (a person typed something else, or sync wrote it).
import type { Side, Value } from "@dsc/core";
import type { State } from "../worker";
import { edit, give, setOf, worths } from "./figma";

export type Change = (state: State) => State | "made" | undefined;
export interface Try {
  /** Its name in the page's address. */
  slug: string;
  side: Side | "conflict";
  label: string;
  /** What it takes, as the source has it: shown beside the label. */
  to?: string;
  /** Reached by its address alone: a mistake, or a change the tool does not carry. */
  unlisted?: true;
  /** The options the pictures go to, so that the change can be seen. */
  show?: Record<string, Value>;
  make: Change;
}

/** Puts one text for another in a file, everywhere it stands. */
const text = (file: string, ...swaps: [was: string, is: string][]): Change => (state) => {
  const was = state.files[file]!;
  if (!swaps.every(([from]) => was.includes(from))) return swaps.every(([from, to]) => !was.includes(from) && was.includes(to)) ? "made" : undefined;
  return { ...state, files: { ...state.files, [file]: swaps.reduce((now, [from, to]) => now.replaceAll(from, to), was) } };
};
/** Two edits in one. Where one is made already, the other one is left to make. */
const both = (...changes: Change[]): Change => (state) => {
  let now = state;
  for (const change of changes) {
    const next = change(now);
    if (!next) return undefined;
    if (next !== "made") now = next;
  }
  return now === state ? "made" : now;
};
/** A designer gives fields of a layer a variable, in every variant or in those with the values named. */
const bind = (name: string, path: string[], keys: string[], token: string, where: Record<string, string> = {}): Change => (state) => {
  const hit = setOf(state, name)!.variants.filter((one) => Object.entries(where).every(([property, value]) => one.values[property] === value));
  const value = worths(state.files).get(token);
  const variable = state.figma.file.variables.find((one) => one.name === token);
  if (!hit.length || value === undefined || !variable) return undefined;
  const at = (one: (typeof hit)[number]) => path.reduce((layer, child) => layer?.children.find((other) => other.name === child), one.layer);
  if (hit.every((one) => keys.every((key) => at(one)?.bound[key] === variable.id))) return "made";
  return hit.reduce((now, one) => (at(one) ? give(now, name, one.nodeId, path, keys, { value, token }, "this") : now), state);
};
const optionsOf = (state: State, name: string, property: string) => setOf(state, name)!.properties.find((one) => one.name === property)?.options ?? [];
const renameOption = (name: string, property: string, from: string, to: string): Change => (state) =>
  optionsOf(state, name, property).includes(from) ? edit(state, name, [{ op: "renameOption", property, from, to }]) : optionsOf(state, name, property).includes(to) ? "made" : undefined;
const removeOption = (name: string, property: string, option: string): Change => (state) =>
  optionsOf(state, name, property).includes(option) ? edit(state, name, [{ op: "removeOption", property, option }]) : "made";
const CORNERS = ["topLeftRadius", "topRightRadius", "bottomRightRadius", "bottomLeftRadius"];

const css = (name: string) => `src/${name}/${name}.module.css`;
const contract = (name: string) => `contracts/${name.toLowerCase()}.contract.json`;

export const TRIES: Record<string, Try[]> = {
  Badge: [
    { slug: "padding", side: "code", label: "Use a tighter padding", to: "space-2", make: text(css("Badge"), ["padding: var(--space-1) var(--space-3)", "padding: var(--space-1) var(--space-2)"]) },
    { slug: "corners", side: "code", label: "Square the corners", to: "radius-sm", make: text(css("Badge"), ["border-radius: var(--radius-full)", "border-radius: var(--radius-sm)"]) },
    { slug: "capitals", side: "code", label: "Drop the capitals", to: "text-transform", make: text(css("Badge"), ["  text-transform: uppercase;\n", ""]) },
    { slug: "weight", side: "contract", label: "Make the label bolder", to: "semibold", make: text(contract("Badge"), ["{font-weight-medium}", "{font-weight-semibold}"]) },
    { slug: "option", side: "contract", label: "Add a tone", to: "draft", show: { tone: "draft" }, make: text(contract("Badge"), ['"warning", "danger"]', '"warning", "danger", "draft"]']) },
    { slug: "radius", side: "figma", label: "Use 8px corners", to: "radius-md", make: bind("Badge", [], CORNERS, "radius-md") },
    { slug: "rename", side: "figma", label: "Rename Danger to Critical", to: "Tone", show: { tone: "danger" }, make: renameOption("Badge", "Tone", "Danger", "Critical") },
    { slug: "delete", side: "figma", label: "Delete the tone Warning", to: "2 variants", show: { tone: "warning" }, make: removeOption("Badge", "Tone", "Warning") },
    { slug: "conflict", side: "conflict", label: "Give the corners 4px in code and 8px in Figma", to: "conflict", make: both(text(css("Badge"), ["border-radius: var(--radius-full)", "border-radius: var(--radius-sm)"]), bind("Badge", [], CORNERS, "radius-md")) },
    { slug: "shadow", unlisted: true, side: "code", label: "Give the words a shadow", make: text(css("Badge"), ["  text-transform: uppercase;\n", "  text-transform: uppercase;\n  text-shadow: 0 1px 2px var(--color-neutral-border);\n"]) },
    { slug: "mistake", unlisted: true, side: "code", label: "Forget a quote", make: text("src/Badge/Badge.tsx", ['tone = "neutral"', 'tone = "neutral']) },
    { slug: "comma", unlisted: true, side: "contract", label: "Forget a bracket", make: text(contract("Badge"), ['"warning", "danger"]', '"warning", "danger"']) },
  ],
  Button: [
    { slug: "ends", side: "code", label: "Round the ends", to: "radius-full", make: text(css("Button"), ["border-radius: var(--radius-md)", "border-radius: var(--radius-full)"]) },
    { slug: "padding", side: "code", label: "Widen the padding", to: "space-6", make: text(css("Button"), ["padding: var(--space-2) var(--space-4)", "padding: var(--space-2) var(--space-6)"]) },
    // A token's value (0161): every component that uses radius-md has it, and sync gives it to Figma's variable.
    { slug: "token", side: "code", label: "Give the token radius-md 10px", to: "tokens.css", make: text("src/tokens.css", ["--radius-md: 8px;", "--radius-md: 10px;"]) },
    {
      slug: "size",
      side: "code",
      label: "Add a size", to: "xl",
      show: { size: "xl" },
      make: both(
        text("src/Button/Button.tsx", ['"sm" | "md" | "lg"', '"sm" | "md" | "lg" | "xl"']),
        text(css("Button"), ["/* A sheen over", ".xl {\n  padding: var(--space-4) var(--space-6);\n  font-size: var(--font-size-md);\n  line-height: var(--line-height-relaxed);\n}\n\n/* A sheen over"]),
      ),
    },
    { slug: "weight", side: "contract", label: "Make the label bolder", to: "semibold", make: text(contract("Button"), ["{font-weight-medium}", "{font-weight-semibold}"]) },
    { slug: "option", side: "contract", label: "Add a variant", to: "danger", show: { variant: "danger" }, make: text(contract("Button"), ['"ghost"] }', '"ghost", "danger"] }']) },
    { slug: "corners", side: "figma", label: "Tighten the corners", to: "radius-sm", make: bind("Button", [], CORNERS, "radius-sm") },
    { slug: "rename", side: "figma", label: "Rename Md to Medium", to: "Size", make: renameOption("Button", "Size", "Md", "Medium") },
    { slug: "darken", side: "figma", label: "Darken primary", to: "primary-bg-active", make: bind("Button", [], ["fill"], "color-action-primary-bg-active", { Variant: "Primary", State: "Default" }) },
    { slug: "conflict", side: "conflict", label: "Round the ends in code, tighten them in Figma", to: "conflict", make: both(text(css("Button"), ["border-radius: var(--radius-md)", "border-radius: var(--radius-full)"]), bind("Button", [], CORNERS, "radius-sm")) },
  ],
  Alert: [
    { slug: "room", side: "code", label: "Give it more room", to: "space-5", make: text(css("Alert"), ["padding: var(--space-4);", "padding: var(--space-5);"]) },
    { slug: "tone", side: "code", label: "Add a tone", to: "neutral", show: { tone: "neutral" }, make: both(text("src/Alert/Alert.tsx", ['"info" | "success"', '"neutral" | "info" | "success"']), text(css("Alert"), [".success {", ".neutral {\n  background-color: var(--color-neutral-bg);\n  border-color: var(--color-neutral-border);\n  border-left-color: var(--color-neutral-fg);\n  color: var(--color-neutral-fg);\n}\n\n.success {"])) },
    { slug: "gap", side: "contract", label: "Widen the gap", to: "space-5", make: text(contract("Alert"), ['"gap": "{space-3}"', '"gap": "{space-5}"']) },
    { slug: "corners", side: "figma", label: "Round the corners more", to: "radius-full", make: bind("Alert", [], ["topRightRadius", "bottomRightRadius"], "radius-full") },
    { slug: "rename", side: "figma", label: "Rename Danger to Critical", to: "Tone", show: { tone: "danger" }, make: renameOption("Alert", "Tone", "Danger", "Critical") },
    { slug: "conflict", side: "conflict", label: "Give it more room in code, less in Figma", to: "conflict", make: both(text(css("Alert"), ["padding: var(--space-4);", "padding: var(--space-5);"]), bind("Alert", [], ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft"], "space-3")) },
  ],
  Toast: [
    { slug: "corners", side: "code", label: "Tighten the corners", to: "radius-sm", make: text(css("Toast"), ["border: 1px solid var(--color-neutral-border);\n  border-radius: var(--radius-md)", "border: 1px solid var(--color-neutral-border);\n  border-radius: var(--radius-sm)"]) },
    { slug: "upright", side: "code", label: "Stand the description upright", to: "font-style", make: text(css("Toast"), ["  font-style: italic;\n", ""]) },
    { slug: "darken", side: "contract", label: "Darken the description", to: "color-text", make: text(contract("Toast"), ["{color-text-muted}", "{color-text}"]) },
    { slug: "round", side: "figma", label: "Round the corners fully", to: "radius-full", make: bind("Toast", [], CORNERS, "radius-full") },
    { slug: "rename", side: "figma", label: "Rename Danger to Error", to: "Tone", show: { tone: "danger" }, make: renameOption("Toast", "Tone", "Danger", "Error") },
    { slug: "conflict", side: "conflict", label: "Give it small corners in code, round ones in Figma", to: "conflict", make: both(text(css("Toast"), ["border: 1px solid var(--color-neutral-border);\n  border-radius: var(--radius-md)", "border: 1px solid var(--color-neutral-border);\n  border-radius: var(--radius-sm)"]), bind("Toast", [], CORNERS, "radius-full")) },
  ],
  Avatar: [
    { slug: "square", side: "code", label: "Square it off", to: "radius-md", make: text(css("Avatar"), ["justify-content: center;\n  border-radius: var(--radius-full)", "justify-content: center;\n  border-radius: var(--radius-md)"]) },
    { slug: "weight", side: "contract", label: "Make the letters lighter", to: "medium", make: text(contract("Avatar"), ["{font-weight-semibold}", "{font-weight-medium}"]) },
    { slug: "fill", side: "figma", label: "Lighten the fill of Info", to: "info-bg", show: { tone: "info" }, make: bind("Avatar", [], ["fill"], "color-info-bg", { Tone: "Info" }) },
    { slug: "rename", side: "figma", label: "Rename Lg to Large", to: "Size", show: { size: "lg" }, make: renameOption("Avatar", "Size", "Lg", "Large") },
  ],
  Checkbox: [
    { slug: "gap", side: "code", label: "Move the words away", to: "space-3", make: text(css("Checkbox"), ["gap: var(--space-2)", "gap: var(--space-3)"]) },
    { slug: "corners", side: "code", label: "Round the box", to: "radius-full", make: text(css("Checkbox"), ["border-radius: var(--radius-sm)", "border-radius: var(--radius-full)"]) },
    { slug: "size", side: "contract", label: "Make the words larger", to: "size-md", make: text(contract("Checkbox"), ["{font-size-sm}", "{font-size-md}"]) },
    { slug: "fill", side: "figma", label: "Darken the box when it is on", to: "primary-bg-active", show: { checked: true }, make: both(bind("Checkbox", ["span"], ["fill"], "color-action-primary-bg-active", { Checked: "True", State: "Default" }), bind("Checkbox", ["span"], ["fill"], "color-action-primary-bg-active", { Checked: "True", State: "Focus visible" })) },
  ],
  Switch: [
    { slug: "corners", side: "code", label: "Square the track and the knob", to: "radius-sm", make: text(css("Switch"), ["var(--radius-full)", "var(--radius-sm)"]) },
    { slug: "off", side: "contract", label: "Lighten the track when it is off", to: "neutral-border", show: { checked: false }, make: text(contract("Switch"), ['"{color-action-disabled-fg}"', '"{color-neutral-border}"']) },
    { slug: "on", side: "figma", label: "Make on green", to: "success-fg", show: { checked: true }, make: both(bind("Switch", [], ["fill"], "color-success-fg", { Checked: "True", State: "Default" }), bind("Switch", [], ["fill"], "color-success-fg", { Checked: "True", State: "Focus visible" })) },
  ],
  Tag: [
    { slug: "corners", side: "code", label: "Square the corners", to: "radius-md", make: text(css("Tag"), ["border-radius: var(--radius-full)", "border-radius: var(--radius-md)"]) },
    { slug: "weight", side: "contract", label: "Make the label bolder", to: "semibold", make: text(contract("Tag"), ["{font-weight-medium}", "{font-weight-semibold}"]) },
    { slug: "padding", side: "figma", label: "Widen the padding", to: "space-4", make: bind("Tag", [], ["paddingLeft", "paddingRight"], "space-4") },
  ],
  MenuItem: [
    { slug: "padding", side: "code", label: "Make it taller", to: "space-3", make: text(css("MenuItem"), ["padding: var(--space-2) var(--space-3)", "padding: var(--space-3)"]) },
    { slug: "shortcut", side: "contract", label: "Make the shortcut as large as the label", to: "size-sm", make: text(contract("MenuItem"), ["{font-size-xs}", "{font-size-sm}"]) },
    { slug: "rename", side: "figma", label: "Rename Danger to Destructive", to: "Tone", show: { tone: "danger" }, make: renameOption("MenuItem", "Tone", "Danger", "Destructive") },
  ],
  Person: [
    { slug: "gap", side: "code", label: "Bring the two closer", to: "space-2", make: text(css("Person"), ["gap: var(--space-3)", "gap: var(--space-2)"]) },
    { slug: "avatar", side: "code", label: "Square off the Avatar it uses", to: "Avatar", make: text(css("Avatar"), ["justify-content: center;\n  border-radius: var(--radius-full)", "justify-content: center;\n  border-radius: var(--radius-md)"]) },
    { slug: "name", side: "contract", label: "Make the name blue", to: "info-fg", make: text(contract("Person"), ['"{color-text}"', '"{color-info-fg}"']) },
    { slug: "detail", side: "figma", label: "Darken the second line", to: "color-text", make: bind("Person", ["div", "detail"], ["color"], "color-text") },
  ],
  SettingRow: [
    { slug: "room", side: "code", label: "Give it less room", to: "space-3", make: text(css("SettingRow"), ["padding: var(--space-4)", "padding: var(--space-3)"]) },
    { slug: "switch", side: "code", label: "Square the Switch it uses", to: "Switch", make: text(css("Switch"), ["var(--radius-full)", "var(--radius-sm)"]) },
    { slug: "gap", side: "contract", label: "Move the switch away", to: "space-6", make: text(contract("SettingRow"), ['"gap": "{space-4}"', '"gap": "{space-6}"']) },
    { slug: "edge", side: "figma", label: "Tint the edge", to: "info-border", make: bind("SettingRow", [], ["stroke"], "color-info-border") },
  ],
  Stat: [
    { slug: "room", side: "code", label: "Give it more room", to: "space-6", make: text(css("Stat"), ["padding: var(--space-4) var(--space-5)", "padding: var(--space-5) var(--space-6)"]) },
    { slug: "weight", side: "contract", label: "Make the number lighter", to: "regular", make: text(contract("Stat"), ["{font-weight-semibold}", "{font-weight-regular}"]) },
    { slug: "label", side: "figma", label: "Darken the label", to: "color-text", make: bind("Stat", ["label"], ["color"], "color-text") },
    { slug: "rename", side: "figma", label: "Rename Flat to Steady", to: "Trend", show: { trend: "flat" }, make: renameOption("Stat", "Trend", "Flat", "Steady") },
  ],
  TextField: [
    { slug: "corners", side: "code", label: "Tighten the corners of the box", to: "radius-sm", make: text(css("TextField"), ["border-radius: var(--radius-md)", "border-radius: var(--radius-sm)"]) },
    { slug: "label", side: "contract", label: "Make the label bolder", to: "semibold", make: text(contract("TextField"), ["{font-weight-medium}", "{font-weight-semibold}"]) },
    { slug: "padding", side: "figma", label: "Widen the padding of the box", to: "space-4", make: bind("TextField", ["input"], ["paddingLeft", "paddingRight"], "space-4") },
    { slug: "rename", side: "figma", label: "Rename Danger to Error", to: "Tone", show: { tone: "danger" }, make: renameOption("TextField", "Tone", "Danger", "Error") },
  ],
  Comment: [
    { slug: "room", side: "code", label: "Give it more room", to: "space-6", make: text(css("Comment"), ["padding: var(--space-4)", "padding: var(--space-6)"]) },
    { slug: "button", side: "code", label: "Round the ends of the Button it uses", to: "Button", make: text(css("Button"), ["border-radius: var(--radius-md)", "border-radius: var(--radius-full)"]) },
    { slug: "mine", side: "contract", label: "Make Mine gray", to: "neutral-bg", show: { from: "mine" }, make: text(contract("Comment"), ["{color-info-bg}", "{color-neutral-bg}"]) },
    { slug: "edge", side: "figma", label: "Darken the edge of Others", to: "text-muted", show: { from: "others" }, make: bind("Comment", [], ["stroke"], "color-text-muted", { From: "Others" }) },
    { slug: "rename", side: "figma", label: "Rename Mine to Own", to: "From", show: { from: "mine" }, make: renameOption("Comment", "From", "Mine", "Own") },
  ],
  NavBar: [
    { slug: "height", side: "code", label: "Make it taller", to: "space-5", make: text(css("NavBar"), ["padding: var(--space-3) var(--space-5)", "padding: var(--space-5)"]) },
    { slug: "avatar", side: "code", label: "Square off the Avatar it uses", to: "Avatar", make: text(css("Avatar"), ["justify-content: center;\n  border-radius: var(--radius-full)", "justify-content: center;\n  border-radius: var(--radius-md)"]) },
    { slug: "gap", side: "contract", label: "Bring the links closer to the name", to: "space-4", make: text(contract("NavBar"), ['"gap": "{space-6}"', '"gap": "{space-4}"']) },
    { slug: "brand", side: "figma", label: "Make the name blue", to: "info-fg", make: bind("NavBar", ["brand"], ["color"], "color-info-fg") },
  ],
  PlanCard: [
    { slug: "gap", side: "code", label: "Widen the gap", to: "space-5", make: text(css("PlanCard"), ["gap: var(--space-3)", "gap: var(--space-5)"]) },
    { slug: "button", side: "code", label: "Round the ends of the Button it uses", to: "Button", make: text(css("Button"), ["border-radius: var(--radius-md)", "border-radius: var(--radius-full)"]) },
    { slug: "room", side: "contract", label: "Give it more room", to: "space-10", make: text(contract("PlanCard"), ["{space-6}", "{space-10}"]) },
    { slug: "fill", side: "figma", label: "Tint the card", to: "info-bg", make: bind("PlanCard", [], ["fill"], "color-info-bg") },
    { slug: "rename", side: "figma", label: "Rename Featured to Recommended", to: "Emphasis", show: { emphasis: "featured" }, make: renameOption("PlanCard", "Emphasis", "Featured", "Recommended") },
    { slug: "conflict", side: "conflict", label: "Give it more room in code, less in Figma", to: "conflict", make: both(text(css("PlanCard"), ["padding: var(--space-6)", "padding: var(--space-10)"]), bind("PlanCard", [], ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft"], "space-5")) },
  ],
  SignInForm: [
    { slug: "gap", side: "code", label: "Bring the fields closer", to: "space-4", make: text(css("SignInForm"), ["gap: var(--space-5)", "gap: var(--space-4)"]) },
    { slug: "field", side: "code", label: "Tighten the TextField it uses", to: "TextField", make: text(css("TextField"), ["border-radius: var(--radius-md)", "border-radius: var(--radius-sm)"]) },
    { slug: "room", side: "contract", label: "Give it more room", to: "space-10", make: text(contract("SignInForm"), ["{space-6}", "{space-10}"]) },
    { slug: "title", side: "figma", label: "Make the title smaller", to: "size-md", make: bind("SignInForm", ["div", "title"], ["fontSize"], "font-size-md") },
  ],
  BillingPage: [
    { slug: "gap", side: "code", label: "Bring the rows closer", to: "space-3", make: text(css("BillingPage"), ["flex-direction: column;\n  gap: var(--space-5)", "flex-direction: column;\n  gap: var(--space-3)"]) },
    { slug: "button", side: "code", label: "Round the ends of every Button", to: "Button", make: text(css("Button"), ["border-radius: var(--radius-md)", "border-radius: var(--radius-full)"]) },
    { slug: "title", side: "contract", label: "Make the title larger", to: "28px", make: text(contract("BillingPage"), ['"font-size": "24px"', '"font-size": "28px"']) },
    { slug: "ground", side: "figma", label: "Darken the page", to: "neutral-bg", make: bind("BillingPage", [], ["fill"], "color-neutral-bg") },
  ],
  SettingsPage: [
    { slug: "gap", side: "code", label: "Bring the rows closer", to: "space-3", make: text(css("SettingsPage"), ["flex-direction: column;\n  gap: var(--space-5)", "flex-direction: column;\n  gap: var(--space-3)"]) },
    { slug: "switch", side: "code", label: "Square every Switch", to: "Switch", make: text(css("Switch"), ["var(--radius-full)", "var(--radius-sm)"]) },
    { slug: "title", side: "contract", label: "Make the title larger", to: "28px", make: text(contract("SettingsPage"), ['"font-size": "24px"', '"font-size": "28px"']) },
    { slug: "ground", side: "figma", label: "Darken the page", to: "neutral-bg", make: bind("SettingsPage", [], ["fill"], "color-neutral-bg") },
  ],
  TeamPage: [
    { slug: "gap", side: "code", label: "Move the people apart", to: "space-4", make: text(css("TeamPage"), ["flex-direction: column;\n  gap: var(--space-2)", "flex-direction: column;\n  gap: var(--space-4)"]) },
    { slug: "avatar", side: "code", label: "Square off every Avatar", to: "Avatar", make: text(css("Avatar"), ["justify-content: center;\n  border-radius: var(--radius-full)", "justify-content: center;\n  border-radius: var(--radius-md)"]) },
    { slug: "title", side: "contract", label: "Make the title larger", to: "28px", make: text(contract("TeamPage"), ['"font-size": "24px"', '"font-size": "28px"']) },
    { slug: "ground", side: "figma", label: "Darken the page", to: "neutral-bg", make: bind("TeamPage", [], ["fill"], "color-neutral-bg") },
  ],
};
