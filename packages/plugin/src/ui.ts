// The plugin's window. It holds the connection to the CLI and passes messages both ways.
import { ASKS, BRIDGE_PORT } from "@dsc/core";
import type { Hello } from "@dsc/core";

const status = document.getElementById("status")!;
const file = document.getElementById("file")!;
const log = document.getElementById("log")!;
const said = document.getElementById("said")!;
const box = document.getElementById("contract") as HTMLTextAreaElement;
let hello: Hello | undefined;
let socket: WebSocket | undefined;

function connect(): void {
  if (!hello || socket) return;
  const ws = new WebSocket(`ws://localhost:${BRIDGE_PORT}`);
  socket = ws;
  ws.onopen = () => {
    ws.send(JSON.stringify(hello));
    status.textContent = "Connected to dsc.";
  };
  ws.onmessage = (event) => {
    try {
      // Only what the CLI may ask goes on to the plugin. The window's own messages (ready, copy, paste) never come over the socket.
      const asked = JSON.parse(String(event.data));
      if (ASKS.includes(asked?.type)) parent.postMessage({ pluginMessage: asked }, "*");
    } catch {
      // Not ours; ignore it.
    }
  };
  // The CLI only listens while a command runs, so keep trying.
  ws.onclose = () => {
    socket = undefined;
    status.textContent = "Waiting for dsc. Run a dsc command in your project.";
    setTimeout(connect, 1000);
  };
}

window.onmessage = (event: MessageEvent) => {
  const message = event.data?.pluginMessage;
  if (!message) return;
  if (message.type === "hello") {
    hello = message as Hello;
    file.textContent = hello.fileKey ? `File: ${hello.fileName}` : "This file has no key. Run the plugin from this project's manifest.";
    connect();
  } else if (message.type === "note") {
    const line = document.createElement("li");
    line.textContent = `${new Date().toLocaleTimeString()}  ${message.text}`;
    log.prepend(line);
  } else if (message.type === "said") {
    // Copy's answer brings the contract. A plugin's code has no clipboard, so the window writes it, from the box.
    // "Copied" is said only once the clipboard took the text. Where it did not, the plugin's other lines are shown.
    let lines: string[] = message.lines;
    if (typeof message.text === "string") {
      box.value = message.text;
      box.select();
      if (!document.execCommand("copy")) lines = message.unwritten;
    }
    said.textContent = lines.join("\n");
  } else if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
};
document.getElementById("copy")!.onclick = () => parent.postMessage({ pluginMessage: { type: "copy" } }, "*");
document.getElementById("paste")!.onclick = () => parent.postMessage({ pluginMessage: { type: "paste", text: box.value } }, "*");

parent.postMessage({ pluginMessage: { type: "ready" } }, "*");
