// What the page has to show: each component by its level, what it is in a line, the words it starts with, and what a press on it changes.
// The first four are the fixture's (fixtures/ui); the rest are the starter's (starter/src, 0400). What each is made of is read from its imports.
import type { Value } from "@dsc/core";
import type { State } from "../worker";

export const LEVELS = ["Atoms", "Molecules", "Organisms", "Patterns"] as const;
export interface Piece {
  level: (typeof LEVELS)[number];
  about: string;
  /** The words and options both stages start with. A contract's own defaults are the props' names. */
  start: Record<string, Value>;
  /** An attribute only code has, which the component needs to be used. */
  also?: Record<string, string>;
  /** A callback the component has, and the prop that a person's press on it changes. */
  acts?: Record<string, string>;
  /** The width a new contract of it is shown at, where that is not the setup file's 320px. */
  width?: string;
}
export const LIBRARY: Record<string, Piece> = {
  Avatar: { level: "Atoms", about: "A person in two letters, with a dot for who is online.", start: { initials: "MO", online: true } },
  Badge: { level: "Atoms", about: "A word or two that says what state a thing is in.", start: { children: "Beta" } },
  Button: { level: "Atoms", about: "One action. Three variants, three sizes and five states.", start: { children: "Save changes" } },
  Checkbox: { level: "Atoms", about: "One yes or no, with its words beside it.", start: { label: "Send me the receipt", checked: true }, acts: { onChange: "checked" } },
  Switch: { level: "Atoms", about: "Turns one thing on or off, at once.", start: { checked: true }, also: { "aria-label": "Email me" }, acts: { onChange: "checked" } },
  Tag: { level: "Atoms", about: "One of several choices a person can select.", start: { children: "Accessibility", selected: true }, acts: { onSelect: "selected" } },
  Alert: { level: "Molecules", about: "A message that stays until it is dismissed.", start: { title: "Update ready", children: "Restart the app to finish.", dismissible: true } },
  MenuItem: { level: "Molecules", about: "One line of a menu, with its shortcut.", start: { label: "Duplicate", shortcut: "Ctrl D" } },
  Person: { level: "Molecules", about: "Who somebody is: an avatar, a name and a line about them.", start: { name: "Marisol Okafor", detail: "Design systems lead", initials: "MO" } },
  SettingRow: { level: "Molecules", about: "A setting in words, and the switch that turns it on.", start: { title: "A comment on your work", description: "Sent at once, by email.", checked: true }, acts: { onChange: "checked" } },
  Stat: { level: "Molecules", about: "One number, and how it moved since the last time.", start: { label: "Sign-ups this week", value: "1,284", change: "6.2% more than last week" } },
  TextField: { level: "Molecules", about: "A label, a box to type in, and a hint or what is wrong.", start: { label: "Work email", hint: "We send the receipt here." } },
  Toast: { level: "Molecules", about: "A message that comes and goes, with one thing to do about it.", start: { title: "Link copied", description: "Anyone with the link can view it.", actionLabel: "Undo" } },
  Comment: { level: "Organisms", about: "What somebody wrote, who they are, and what to do with it.", start: { name: "Teodor Lindqvist", time: "Yesterday at 16:40", initials: "TL", children: "The focus ring is gone on the small size. Can we bring it back before Friday?" } },
  NavBar: { level: "Organisms", about: "The top of every page: the name, three places and who is signed in.", start: { brand: "Fernhill", initials: "MO", current: "team" }, width: "720px" },
  PlanCard: { level: "Organisms", about: "One plan, what it costs, and the button to choose it.", start: { name: "Studio", price: "$18", description: "For each person, each month. Shared files and version history.", note: "Most chosen", action: "Choose Studio", emphasis: "featured" } },
  SignInForm: { level: "Organisms", about: "Two fields, a checkbox and one button.", start: { title: "Sign in to Fernhill", description: "Use the address you work with.", action: "Sign in", remember: true }, acts: { onRemember: "remember" } },
  BillingPage: { level: "Patterns", about: "A page of a workspace: the bill, two numbers and two plans.", start: { title: "Billing", description: "What Fernhill pays, and for what.", notice: "The November bill is $412.60" }, width: "720px" },
  SettingsPage: { level: "Patterns", about: "A page of settings, with fields, switches and one way to save.", start: { title: "Settings", description: "For everyone in this workspace." }, width: "720px" },
  TeamPage: { level: "Patterns", about: "The people in a workspace, and what each may do.", start: { title: "Team", description: "Four people can open this workspace.", action: "Invite someone" }, width: "720px" },
};
export const NAMES = Object.keys(LIBRARY);

/** The components a component imports, in the order it does. */
export const madeOf = (files: State["files"], name: string): string[] => [...(files[`src/${name}/${name}.tsx`] ?? "").matchAll(/from "\.\.\/(\w+)\/\1"/g)].map(([, one]) => one!);
/** Those, and what they are made of in turn. */
export const allIn = (files: State["files"], name: string): string[] => [...new Set(madeOf(files, name).flatMap((one) => [one, ...allIn(files, one)]))];
export const usedIn = (files: State["files"], name: string): string[] => NAMES.filter((one) => madeOf(files, one).includes(name));
