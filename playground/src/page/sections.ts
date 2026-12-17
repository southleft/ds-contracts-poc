// The tool's report, cut into its sections for the page. Every word of it stays the tool's.
export interface Parts {
  /** What the tool says before its first section, without the line that names the Figma file. */
  first: string[];
  sections: { title: string; lines: string[] }[];
  /** The end: how the component stands, in the tool's words ("all in agreement"). */
  standing: string;
}
export function partsOf(lines: string[], name: string): Parts {
  const parts: Parts = { first: [], sections: [], standing: "" };
  for (const line of lines) {
    const inSection = line.startsWith("  ");
    const tally = /^1 component: (?:1 )?(.*)$/.exec(line);
    if (tally) parts.standing = tally[1]!;
    else if (inSection && line.trim() !== name) parts.sections.at(-1)?.lines.push(line.trim());
    else if (!inSection && line && !parts.sections.length && lines.indexOf("") > lines.indexOf(line)) { if (!line.startsWith("Figma: connected")) parts.first.push(line); }
    else if (!inSection && line) parts.sections.push({ title: line, lines: [] });
  }
  return parts;
}
