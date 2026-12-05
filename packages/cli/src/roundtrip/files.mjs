import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

export const fileHash = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");

export function declaredInputs(P, root) {
  return [...new Set([
    P.source, P.component.behaviorContract, P.story, P.stylesheet, P.capture.font.file,
    ...Object.values(P.tokens).map(t => t.file), ...Object.values(P.dependencies).map(d => d.source),
    ...(P.capture.inputs ?? []),
    ...Object.values(P.capture.callerTree?.exports??{}).map(d=>d.source),
  ].filter(Boolean))].map(file => ({ file: path.resolve(root, file), sha256: fileHash(path.resolve(root, file)) }));
}
