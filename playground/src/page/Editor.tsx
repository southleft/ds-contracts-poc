// A text of one surface: CodeMirror, with the lines a person changed and the lines the last sync wrote told apart.
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { css } from "@codemirror/lang-css";
import { javascript } from "@codemirror/lang-javascript";
import { json } from "@codemirror/lang-json";
import { HighlightStyle, bracketMatching, syntaxHighlighting } from "@codemirror/language";
import { Annotation, Compartment, EditorState, RangeSet, StateEffect, StateField } from "@codemirror/state";
import { Decoration, EditorView, GutterMarker, gutterLineClass, keymap, lineNumbers } from "@codemirror/view";
import type { DecorationSet } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { useEffect, useRef } from "react";
import type { Mark } from "./marks";

export type Lines = Partial<Record<Mark, number[]>>;
/** No hues: on this page a color says that something changed, agrees, or can be pressed. Gray sets apart what holds the words together, and nothing is bold. */
const colors = HighlightStyle.define([
  { tag: [tags.keyword, tags.operatorKeyword, tags.modifier, tags.punctuation, tags.brace, tags.paren, tags.squareBracket, tags.separator, tags.comment], color: "var(--dim)" },
  { tag: [tags.comment], fontStyle: "italic" },
]);
/** A change that did not come from a person typing here. */
const given = Annotation.define<true>();
const setLines = StateEffect.define<Lines>();
class Said extends GutterMarker {
  constructor(override elementClass: string) { super(); }
}
const spots = (state: EditorState, lines: Lines) => (["changed", "followed"] as const).flatMap((mark) => (lines[mark] ?? []).filter((line) => line <= state.doc.lines).map((line) => ({ from: state.doc.line(line).from, mark }))).sort((a, b) => a.from - b.from);
const marked = StateField.define<{ lines: DecorationSet; gutter: RangeSet<GutterMarker> }>({
  create: () => ({ lines: Decoration.none, gutter: RangeSet.empty }),
  update(value, change) {
    for (const effect of change.effects) if (effect.is(setLines)) {
      const at = spots(change.state, effect.value);
      return { lines: Decoration.set(at.map(({ from, mark }) => Decoration.line({ class: `line-${mark}` }).range(from))), gutter: RangeSet.of(at.map(({ from, mark }) => new Said(`line-${mark}`).range(from))) };
    }
    return change.docChanged ? { lines: value.lines.map(change.changes), gutter: value.gutter.map(change.changes) } : value;
  },
  provide: (field) => [EditorView.decorations.from(field, (value) => value.lines), gutterLineClass.from(field, (value) => value.gutter)],
});
const language = { tsx: () => javascript({ jsx: true, typescript: true }), css, json };

export function Editor({ label, value, kind, readOnly = false, lines, go, onChange }: { label: string; value: string; kind: keyof typeof language; readOnly?: boolean; lines: Lines; go?: { n: number; line?: number } | undefined; onChange?: (text: string) => void }) {
  const [host, view, said, locked] = [useRef<HTMLDivElement>(null), useRef<EditorView>(null), useRef(onChange), useRef(new Compartment())];
  said.current = onChange;
  useEffect(() => {
    const made = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: value,
        extensions: [
          lineNumbers(), history(), bracketMatching(), language[kind](), syntaxHighlighting(colors), marked, keymap.of([...defaultKeymap, ...historyKeymap]),
          EditorView.contentAttributes.of({ tabindex: "0", "aria-label": label }), locked.current.of([]),
          EditorView.updateListener.of((update) => { if (update.docChanged && !update.transactions.some((one) => one.annotation(given))) said.current?.(update.state.doc.toString()); }),
        ],
      }),
    });
    view.current = made;
    return () => made.destroy();
    // One view for each file: another file is another editor (its key).
  }, []);
  // A text that came from elsewhere takes the place of what differs, and nothing around it moves.
  useEffect(() => {
    const now = view.current!.state.doc.toString();
    if (now === value) return;
    let [head, tail] = [0, 0];
    while (head < now.length && head < value.length && now[head] === value[head]) head++;
    while (tail < now.length - head && tail < value.length - head && now[now.length - 1 - tail] === value[value.length - 1 - tail]) tail++;
    view.current!.dispatch({ changes: { from: head, to: now.length - tail, insert: value.slice(head, value.length - tail) }, annotations: given.of(true) });
  }, [value]);
  useEffect(() => view.current!.dispatch({ effects: locked.current.reconfigure(readOnly ? [EditorState.readOnly.of(true)] : []) }), [readOnly]);
  // The cursor goes to the first marked line, and the line into view, where a person is not typing in this editor.
  const key = JSON.stringify(lines);
  useEffect(() => {
    const made = view.current!;
    made.dispatch({ effects: setLines.of(lines) });
    const [first] = spots(made.state, lines);
    // Only this box moves. CodeMirror's own way would move the page with it. On a phone the box may not be on the page yet: then when it is.
    if (!first || made.hasFocus) return;
    made.dispatch({ selection: { anchor: first.from } });
    const seen = new ResizeObserver(([box]) => {
      if (!box!.contentRect.height) return;
      seen.disconnect();
      // One frame later: until it is measured once, CodeMirror counts with lines of 14 pixels.
      requestAnimationFrame(() => made.requestMeasure({ read: () => made.lineBlockAt(first.from).top - made.scrollDOM.clientHeight / 4, write: (top) => (made.scrollDOM.scrollTop = top) }));
    });
    seen.observe(host.current!);
    return () => seen.disconnect();
  }, [key]);
  // Asked for by its number, after a mistake: the cursor is put there, ready to type.
  useEffect(() => {
    const made = view.current!;
    if (!go?.line || go.line > made.state.doc.lines) return;
    const { from, to } = made.state.doc.line(go.line);
    made.focus();
    made.dispatch({ selection: { anchor: to }, effects: EditorView.scrollIntoView(from, { y: "center" }) });
  }, [go?.n]);
  return <div className="editor" ref={host}>{typeof document === "undefined" && <pre>{value}</pre>}</div>;
}
