import { EditorView } from "@codemirror/view";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags } from "@lezer/highlight";

export const blinkDropEditorTheme = EditorView.theme({
  "&": { backgroundColor: "var(--surface)", color: "var(--text-primary)", fontSize: "13px", height: "100%" },
  ".cm-content": { fontFamily: "var(--font-geist-mono)", padding: "18px 0", caretColor: "var(--text-primary)", lineHeight: "1.75" },
  ".cm-cursor": { borderLeftColor: "var(--text-primary)", borderLeftWidth: "1px" },
  ".cm-gutters": { backgroundColor: "var(--surface)", color: "var(--text-muted)", border: "none", paddingLeft: "8px", fontFamily: "var(--font-geist-mono)", fontVariantNumeric: "tabular-nums" },
  ".cm-activeLine": { backgroundColor: "color-mix(in srgb, var(--hover) 50%, transparent)" },
  ".cm-activeLineGutter": { backgroundColor: "transparent", color: "var(--text-secondary)" },
  ".cm-selectionBackground, &.cm-focused .cm-selectionBackground": { backgroundColor: "var(--hairline-strong)" },
  ".cm-panels": { backgroundColor: "var(--elevated)", color: "var(--text-primary)" },
  ".cm-placeholder": { color: "var(--text-muted)" },
  ".cm-scroller": { overflow: "auto" },
}, { dark: true });

const highlight = HighlightStyle.define([
  { tag: [tags.keyword, tags.modifier], color: "#d4d4d8" },
  { tag: [tags.string, tags.special(tags.string)], color: "#a1a1aa" },
  { tag: [tags.number, tags.bool, tags.null], color: "#e4e4e7" },
  { tag: [tags.comment, tags.lineComment, tags.blockComment], color: "#62626b", fontStyle: "italic" },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: "#f4f4f5" },
  { tag: [tags.typeName, tags.className, tags.tagName], color: "#d4d4d8" },
  { tag: [tags.propertyName, tags.attributeName], color: "#a1a1aa" },
  { tag: [tags.operator, tags.punctuation], color: "#71717a" },
]);
export const blinkDropSyntax = syntaxHighlighting(highlight);
