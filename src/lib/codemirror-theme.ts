import { EditorView } from "@codemirror/view";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags } from "@lezer/highlight";

export const blinkDropEditorTheme = EditorView.theme({
  "&": {
    backgroundColor: "var(--surface)",
    color: "var(--text-primary)",
    fontSize: "13px",
    height: "100%",
  },
  ".cm-content": {
    fontFamily: "var(--font-geist-mono)",
    padding: "18px 0",
    caretColor: "var(--text-primary)",
    lineHeight: "1.75",
  },
  ".cm-cursor": { borderLeftColor: "var(--text-primary)", borderLeftWidth: "1px" },
  ".cm-gutters": {
    backgroundColor: "var(--surface)",
    color: "var(--text-muted)",
    border: "none",
    paddingLeft: "8px",
    fontFamily: "var(--font-geist-mono)",
    fontVariantNumeric: "tabular-nums",
  },
  ".cm-activeLine": {
    backgroundColor: "color-mix(in srgb, var(--hover) 55%, transparent)",
  },
  ".cm-activeLineGutter": { backgroundColor: "transparent", color: "var(--text-secondary)" },
  ".cm-selectionBackground, &.cm-focused .cm-selectionBackground": {
    backgroundColor: "var(--hairline-strong)",
  },
  ".cm-panels": { backgroundColor: "var(--elevated)", color: "var(--text-primary)" },
  ".cm-placeholder": { color: "var(--text-muted)" },
  ".cm-scroller": { overflow: "auto" },
});

const highlight = HighlightStyle.define([
  { tag: [tags.keyword, tags.modifier], color: "var(--text-primary)", fontWeight: "500" },
  { tag: [tags.string, tags.special(tags.string)], color: "#10b981" },
  { tag: [tags.number, tags.bool, tags.null], color: "var(--text-primary)" },
  {
    tag: [tags.comment, tags.lineComment, tags.blockComment],
    color: "var(--text-muted)",
    fontStyle: "italic",
  },
  {
    tag: [tags.function(tags.variableName), tags.function(tags.propertyName)],
    color: "var(--text-primary)",
  },
  { tag: [tags.typeName, tags.className, tags.tagName], color: "var(--text-secondary)" },
  { tag: [tags.propertyName, tags.attributeName], color: "var(--text-secondary)" },
  { tag: [tags.operator, tags.punctuation], color: "var(--text-muted)" },
]);

export const blinkDropSyntax = syntaxHighlighting(highlight);
