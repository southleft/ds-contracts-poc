// The gallery on the docs site's Components page. The page has it already, as the build drew it (shell.tsx); this makes the components live.
import { hydrateRoot } from "react-dom/client";
import { Gallery } from "./gallery/Gallery";
import type { GalleryData } from "./gallery/Gallery";
import "./gallery/gallery.css";

const root = document.getElementById("gallery");
if (root) void fetch(new URL(`gallery.json${new URL(import.meta.url).search}`, import.meta.url)).then((got) => got.json() as Promise<GalleryData>).then((data) => hydrateRoot(root, <Gallery data={data} />));
