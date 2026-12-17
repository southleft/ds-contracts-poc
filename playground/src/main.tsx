import { createRoot } from "react-dom/client";
import { App } from "./page/App";
import type { First } from "./page/work";
import "./page/styles.css";

const main = document.getElementById("main")!;
fetch(new URL("first.json", document.baseURI))
  .then((got) => got.json() as Promise<First>)
  .then((first) => createRoot(main).render(<App first={first} />), () => {
    const bar = main.querySelector(".bar")!;
    bar.querySelector(".title")!.textContent = "The page did not load";
    bar.querySelector(".next")!.append(Object.assign(document.createElement("button"), { className: "btn primary", type: "button", textContent: "Load it again", onclick: () => location.reload() }));
  });
