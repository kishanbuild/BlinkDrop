"use client";
import { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { LoaderCircle, LockKeyhole } from "lucide-react";
import { DropControls } from "@/features/vault/DropControls";
import { useStudioShare } from "./useStudioShare";
import { SharePopover } from "./SharePopover";
import { motion } from "motion/react";
import { SPRING_SNAPPY } from "@/lib/motion";

const starter = `# Launch handoff\n\nA private Markdown drop with **GFM tables**, task lists, and fenced code.\n\n## Checklist\n\n- [x] Seal locally with AES-256-GCM\n- [x] Keep the key in the URL fragment\n- [ ] Revoke after the handoff\n\n| Surface | Data path |\n| --- | --- |\n| Nearby | Direct WebRTC DataChannel |\n| Global Link | Encrypted BLKD object |\n\n\`\`\`sh\n# The key after #k= is never sent in HTTP requests\ncurl 'https://blinkdrop.kishanbuild.com/aB3xY9z'\n\`\`\`\n`;
type Mode = "write" | "split" | "preview";
export function MarkdownStudio() {
  const [value, setValue] = useState(starter); const [filename, setFilename] = useState("launch-handoff.md"); const [mode, setMode] = useState<Mode>("split"); const [ready, setReady] = useState(false);
  const studio = useStudioShare();
  useEffect(() => { const timer = window.setTimeout(() => { const pasted = new URLSearchParams(location.search).has("paste") ? localStorage.getItem("blinkdrop:intake:text") : null; const draft = localStorage.getItem("blinkdrop:markdown:draft"); if (pasted) setValue(pasted); else if (draft) setValue(draft); setReady(true); }, 0); return () => window.clearTimeout(timer); }, []);
  useEffect(() => { if (ready) { const timer = window.setTimeout(() => localStorage.setItem("blinkdrop:markdown:draft", value), 300); return () => window.clearTimeout(timer); } }, [value, ready]);
  const words = useMemo(() => value.trim() ? value.trim().split(/\s+/).length : 0, [value]);
  const share = () => void studio.share(new TextEncoder().encode(value), filename.trim() || "note.md", "text/markdown;charset=utf-8");
  const preview = <div className="prose-blink h-full overflow-y-auto p-5 md:p-7"><ReactMarkdown remarkPlugins={[remarkGfm]}>{value}</ReactMarkdown></div>;
  return <div className="mx-auto max-w-[1180px]"><div className="mb-8"><p className="eyebrow">DEVELOPER STUDIO / MARKDOWN</p><h1 className="mb-0 mt-3 text-balance text-4xl font-medium tracking-[-.05em]">Notes with a private destination.</h1><p className="mt-3 max-w-xl text-pretty text-[12px] leading-6 text-secondary">Write in Markdown, inspect a safe GFM preview, then seal the exact UTF-8 source. Raw HTML is not rendered.</p></div>
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_320px]"><section className="min-w-0 overflow-hidden rounded-2xl border border-hairline bg-surface p-2 shadow-[var(--specular)]"><div className="flex min-h-12 flex-wrap items-center gap-3 px-2"><input value={filename} onChange={(event) => setFilename(event.target.value)} className="numeric min-w-[140px] flex-1 bg-transparent text-[12px] outline-none" aria-label="Markdown filename"/><div className="flex rounded-lg border border-hairline bg-canvas p-1">{(["write","split","preview"] as Mode[]).map((item) => <button key={item} onClick={() => setMode(item)} className={`relative h-7 rounded-md px-3 text-[10px] capitalize ${mode === item ? "text-primary" : "text-muted"}`}>{mode === item && <motion.span layoutId="editor-mode-pill" transition={SPRING_SNAPPY} className="absolute inset-0 rounded-md border border-hairline bg-elevated"/>}<span className="relative">{item}</span></button>)}</div></div>
      <div className={`grid h-[520px] overflow-hidden rounded-xl border border-hairline ${mode === "split" ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1"}`}>{mode !== "preview" && <textarea value={value} onChange={(event) => setValue(event.target.value)} className="h-full w-full resize-none bg-canvas p-5 font-mono text-[12px] leading-7 outline-none md:p-7" spellCheck aria-label="Markdown source" placeholder="# Start writing…"/>}{mode !== "write" && <div className={`h-full min-w-0 overflow-hidden ${mode === "split" ? "border-t border-hairline md:border-l md:border-t-0" : ""}`}>{preview}</div>}</div>
      <div className="flex items-center justify-between px-3 py-2 text-[9px] text-muted"><span className="numeric">{words.toLocaleString()} words · {value.length.toLocaleString()} chars</span><span className="numeric">~{Math.max(1,Math.ceil(words/200))} min read · draft saved locally</span></div></section>
      <aside className="space-y-3"><DropControls options={studio.options} setOptions={studio.setOptions}/><button onClick={share} disabled={studio.busy || !value.length} className="btn-primary w-full">{studio.busy ? <LoaderCircle size={14} className="animate-spin"/> : <LockKeyhole size={14}/>}Seal & share note</button>{studio.error && <p className="text-[11px]" style={{ color: "var(--danger)" }}>{studio.error}</p>}<div className="rounded-xl border border-hairline bg-surface p-4"><p className="eyebrow">SAFE PREVIEW</p><p className="mb-0 mt-2 text-[11px] leading-5 text-muted">Tables, checklists, links and code blocks are supported. Embedded raw HTML is escaped rather than executed.</p></div></aside></div><SharePopover result={studio.result} onClose={studio.clearResult}/></div>;
}
