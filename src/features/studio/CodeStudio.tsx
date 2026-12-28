"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, Code2, LoaderCircle, LockKeyhole, WrapText } from "lucide-react";
import { EditorView } from "@codemirror/view";
import type { Extension } from "@codemirror/state";
import { blinkDropEditorTheme, blinkDropSyntax } from "@/lib/codemirror-theme";
import { DropControls } from "@/features/vault/DropControls";
import { Switch } from "@/components/ui/Controls";
import { SharePopover } from "./SharePopover";
import { useStudioShare } from "./useStudioShare";
import { SPRING_SNAPPY } from "@/lib/motion";

const CodeMirror = dynamic(() => import("@uiw/react-codemirror"), { ssr: false, loading: () => <div className="grid h-[480px] place-items-center text-[11px] text-muted"><LoaderCircle size={18} className="animate-spin"/></div> });
const languages = {
  TypeScript: () => import("@codemirror/lang-javascript").then((module) => module.javascript({ typescript: true, jsx: true })),
  JavaScript: () => import("@codemirror/lang-javascript").then((module) => module.javascript({ jsx: true })),
  Python: () => import("@codemirror/lang-python").then((module) => module.python()),
  Java: () => import("@codemirror/lang-java").then((module) => module.java()),
  "C++": () => import("@codemirror/lang-cpp").then((module) => module.cpp()),
  Rust: () => import("@codemirror/lang-rust").then((module) => module.rust()),
  Go: () => import("@codemirror/lang-go").then((module) => module.go()),
  PHP: () => import("@codemirror/lang-php").then((module) => module.php()),
  JSON: () => import("@codemirror/lang-json").then((module) => module.json()),
  SQL: () => import("@codemirror/lang-sql").then((module) => module.sql()),
  YAML: () => import("@codemirror/lang-yaml").then((module) => module.yaml()),
  Bash: () => Promise.all([import("@codemirror/legacy-modes/mode/shell"), import("@codemirror/language")]).then(([mode, language]) => language.StreamLanguage.define(mode.shell)),
} satisfies Record<string, () => Promise<Extension>>;
type Language = keyof typeof languages;
const sample = `interface DropPolicy {\n  expiresIn: "1h" | "24h" | "7d" | "30d";\n  burnAfterView: boolean;\n}\n\nexport function assertPrivateDrop(policy: DropPolicy) {\n  if (policy.burnAfterView && policy.expiresIn === "30d") {\n    console.info("Burn limit takes precedence after the first view.");\n  }\n  return policy;\n}\n`;

export function CodeStudio() {
  const [value, setValue] = useState(sample); const [filename, setFilename] = useState("drop-policy.ts"); const [language, setLanguage] = useState<Language>("TypeScript");
  const [extension, setExtension] = useState<Extension>([]); const [wrap, setWrap] = useState(true); const [languageOpen, setLanguageOpen] = useState(false); const [ready, setReady] = useState(false);
  const studio = useStudioShare();
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const draft = localStorage.getItem("blinkdrop:code:draft"); const pasted = new URLSearchParams(location.search).has("paste") ? localStorage.getItem("blinkdrop:intake:text") : null;
      if (pasted) setValue(pasted); else if (draft) setValue(draft);
      const savedName = localStorage.getItem("blinkdrop:code:filename"); if (savedName) setFilename(savedName);
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => { if (ready) { const timer = window.setTimeout(() => { localStorage.setItem("blinkdrop:code:draft", value); localStorage.setItem("blinkdrop:code:filename", filename); }, 300); return () => window.clearTimeout(timer); } }, [value, filename, ready]);
  useEffect(() => { let live = true; void languages[language]().then((loaded) => { if (live) setExtension(loaded); }); return () => { live = false; }; }, [language]);
  const share = useCallback(() => {
    const bytes = new TextEncoder().encode(value); void studio.share(bytes, filename.trim() || "snippet.txt", language === "JSON" ? "application/json" : "text/plain;charset=utf-8");
  }, [value, filename, language, studio]);
  useEffect(() => {
    const key = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key === "Enter") { event.preventDefault(); share(); } };
    window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key);
  }, [share]);
  const extensions = useMemo(() => [extension, blinkDropEditorTheme, blinkDropSyntax, ...(wrap ? [EditorView.lineWrapping] : [])], [extension, wrap]);
  const lines = value ? value.split("\n").length : 0;
  return <div className="mx-auto max-w-[1180px]">
    <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end"><div><p className="eyebrow">DEVELOPER STUDIO / CODE</p><h1 className="mb-0 mt-3 text-balance text-4xl font-medium tracking-[-.05em]">Share code without exposing it.</h1><p className="mt-3 max-w-xl text-pretty text-[12px] leading-6 text-secondary">A real CodeMirror 6 workspace. Language grammars load only when selected; encryption always happens before upload.</p></div><div className="flex gap-2 text-[10px] text-muted"><span className="pill numeric">{lines} lines</span><span className="pill numeric">{value.length.toLocaleString()} chars</span></div></div>
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_320px]"><section className="min-w-0 overflow-hidden rounded-2xl border border-hairline bg-surface p-2 shadow-[var(--specular)]"><div className="flex min-h-12 flex-wrap items-center gap-2 px-2"><Code2 size={15} className="text-muted"/><input value={filename} onChange={(event) => setFilename(event.target.value)} className="numeric min-w-0 flex-1 bg-transparent text-[12px] outline-none" aria-label="Snippet filename"/>
      <div className="relative"><button onClick={() => setLanguageOpen((open) => !open)} className="flex h-8 items-center gap-2 rounded-md border border-hairline px-2.5 text-[10px] text-secondary" aria-expanded={languageOpen}>{language}<ChevronDown size={11}/></button><AnimatePresence>{languageOpen && <motion.div initial={{ opacity: 0, y: -5, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -5, scale: .98 }} transition={SPRING_SNAPPY} className="absolute right-0 top-10 z-30 grid max-h-64 w-40 grid-cols-2 overflow-auto rounded-lg border border-hairline bg-elevated p-1 shadow-xl">{Object.keys(languages).map((item) => <button key={item} onClick={() => { setLanguage(item as Language); setLanguageOpen(false); }} className={`flex items-center justify-between rounded-md px-2 py-2 text-left text-[10px] ${language === item ? "bg-hover text-primary" : "text-secondary hover:bg-hover"}`}>{item}{language === item && <Check size={10}/>}</button>)}</motion.div>}</AnimatePresence></div>
      <div className="flex items-center gap-2 px-2"><WrapText size={13} className="text-muted"/><Switch checked={wrap} onChange={setWrap} label="Toggle word wrap"/></div>
    </div><div className="h-[480px] overflow-auto rounded-xl border border-hairline bg-surface"><CodeMirror value={value} onChange={setValue} theme="none" extensions={extensions} basicSetup={{ lineNumbers: true, foldGutter: true, highlightActiveLine: true }} placeholder="Paste or write code…" aria-label="Code snippet editor"/></div><div className="flex items-center justify-between px-3 py-2 text-[9px] text-muted"><span className="numeric">UTF-8 · LF · {new TextEncoder().encode(value).length} bytes</span><span>Seal & share <kbd>⌘↵</kbd></span></div></section>
      <aside className="space-y-3"><DropControls options={studio.options} setOptions={studio.setOptions}/><button onClick={share} disabled={studio.busy || !value.length} className="btn-primary w-full">{studio.busy ? <LoaderCircle size={14} className="animate-spin"/> : <LockKeyhole size={14}/>}Seal & share snippet<kbd>⌘↵</kbd></button>{studio.error && <p role="alert" className="text-[11px]" style={{ color: "var(--danger)" }}>{studio.error}</p>}<div className="rounded-xl border border-hairline bg-surface p-4"><p className="eyebrow">LOCAL DRAFT</p><p className="mb-0 mt-2 text-[11px] leading-5 text-muted">This draft autosaves only to this browser. Sealing creates a new random IV and opaque object path; sharing never publishes your draft history.</p></div></aside>
    </div><SharePopover result={studio.result} onClose={studio.clearResult}/>
  </div>;
}
