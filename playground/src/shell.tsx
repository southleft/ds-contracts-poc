// The page as it is before its scripts are there, and for who has none: made by the build from the same components and the same first state.
// So is the gallery on the docs site's Components page (gallery.tsx).
import { renderToString } from "react-dom/server";
import { Gallery } from "./gallery/Gallery";
import type { GalleryData } from "./gallery/Gallery";
import { App } from "./page/App";
import type { First } from "./page/work";

export const shell = (first: First): string => renderToString(<App first={first} waiting />);
export const gallery = (data: GalleryData): string => renderToString(<Gallery data={data} />);
