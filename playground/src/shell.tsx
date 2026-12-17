// The page as it is before its scripts are there, and for who has none: made by the build from the same components and the same first state.
import { renderToString } from "react-dom/server";
import { App } from "./page/App";
import type { First } from "./page/work";

export const shell = (first: First): string => renderToString(<App first={first} waiting />);
