"use client";

import React, { useCallback, useEffect, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { java } from "@codemirror/lang-java";
import { cpp } from "@codemirror/lang-cpp";
import { rust } from "@codemirror/lang-rust";
import { go } from "@codemirror/lang-go";
import { php } from "@codemirror/lang-php";
import { githubDark } from "@uiw/codemirror-theme-github";
import Confetti from "react-confetti";
import { IconKey, IconLock, IconLockOpen } from "@tabler/icons-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { InteractiveHoverButton } from "@/components/ui/hoverbutton";
import { ShareResultModal } from "@/components/ShareResultModal";
import { uploadAndShare, type ShareUploadOutput } from "@/lib/share";
import { cn } from "@/lib/utils";

const LANGUAGE_DEFAULTS: Record<string, { ext: string; sample: string }> = {
  typescript: {
    ext: "ts",
    sample: `export function greet(name: string): string {\n  return \`BlinkDrop -> \${name}\`;\n}\n\nconsole.log(greet("World"));`,
  },
  javascript: {
    ext: "js",
    sample: "console.log('Hello, BlinkDrop!');",
  },
  python: {
    ext: "py",
    sample: "def greet(name: str) -> str:\n    return f'BlinkDrop -> {name}'\n\nprint(greet('World'))",
  },
  java: {
    ext: "java",
    sample:
      'public class Main {\n    public static void main(String[] args) {\n        System.out.println("BlinkDrop!");\n    }\n}',
  },
  cpp: {
    ext: "cpp",
    sample:
      '#include <iostream>\n\nint main() {\n    std::cout << "BlinkDrop!" << std::endl;\n    return 0;\n}',
  },
  rust: {
    ext: "rs",
    sample: 'fn main() {\n    println!("BlinkDrop!");\n}',
  },
  go: {
    ext: "go",
    sample:
      'package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("BlinkDrop!")\n}',
  },
  php: {
    ext: "php",
    sample: '<?php\necho "BlinkDrop!";\n?>',
  },
};

export default function CodeEditorNoteSharing() {
  const [code, setCode] = useState(LANGUAGE_DEFAULTS.typescript.sample);
  const [language, setLanguage] = useState("typescript");
  const [encryptEnabled, setEncryptEnabled] = useState(true);
  const [usePassphrase, setUsePassphrase] = useState(false);
  const [passphrase, setPassphrase] = useState("");
  const [shareResult, setShareResult] = useState<ShareUploadOutput | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const updateSize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  const handleCodeChange = useCallback((value: string) => {
    setCode(value);
  }, []);

  const handleLanguageChange = (value: string) => {
    setLanguage(value);
    setCode(LANGUAGE_DEFAULTS[value]?.sample || "// Start coding here");
  };

  const getLanguageMode = () => {
    const modes = {
      typescript: javascript({ jsx: true, typescript: true }),
      javascript: javascript({ jsx: true }),
      python: python(),
      java: java(),
      cpp: cpp(),
      rust: rust(),
      go: go(),
      php: php(),
    };
    return modes[language as keyof typeof modes] || javascript({ jsx: true });
  };

  const handleShare = async () => {
    setLoading(true);
    setError("");
    try {
      if (!code.trim()) {
        throw new Error("Code snippet cannot be empty.");
      }

      if (encryptEnabled && usePassphrase && passphrase.trim().length < 4) {
        throw new Error("Passphrase must be at least 4 characters long.");
      }

      const ext = LANGUAGE_DEFAULTS[language]?.ext || "txt";
      const result = await uploadAndShare({
        blob: new Blob([code], { type: "text/plain;charset=utf-8" }),
        filename: `snippet.${ext}`,
        mimeType: "text/plain",
        encrypt: encryptEnabled,
        passphrase: encryptEnabled && usePassphrase ? passphrase : undefined,
      });

      setShareResult(result);
      setIsModalOpen(true);
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 4500);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to share code snippet."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full bg-neutral-900/90 border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
      {showConfetti && viewport.width > 0 && (
        <div className="fixed inset-0 z-[60] pointer-events-none">
          <Confetti
            width={viewport.width}
            height={viewport.height}
            recycle={false}
            numberOfPieces={180}
          />
        </div>
      )}

      <div className="p-3 sm:px-4 bg-neutral-900 flex flex-wrap justify-between items-center border-b border-white/10 gap-3">
        <div className="flex items-center gap-3">
          <div className="flex flex-row gap-x-1.5">
            <div className="size-3 rounded-full bg-red-500" />
            <div className="size-3 rounded-full bg-yellow-500" />
            <div className="size-3 rounded-full bg-green-500" />
          </div>

          <Select onValueChange={handleLanguageChange} value={language}>
            <SelectTrigger className="w-[135px] bg-neutral-950 border-white/15 text-gray-200 rounded-xl h-9">
              <SelectValue placeholder="Language" />
            </SelectTrigger>
            <SelectContent className="bg-neutral-900 border-white/15 text-gray-200">
              <SelectItem value="typescript">TypeScript</SelectItem>
              <SelectItem value="javascript">JavaScript</SelectItem>
              <SelectItem value="python">Python</SelectItem>
              <SelectItem value="java">Java</SelectItem>
              <SelectItem value="cpp">C++</SelectItem>
              <SelectItem value="rust">Rust</SelectItem>
              <SelectItem value="go">Go</SelectItem>
              <SelectItem value="php">PHP</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setEncryptEnabled((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium border transition-colors",
              encryptEnabled
                ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-300"
                : "bg-neutral-950 border-white/15 text-gray-300"
            )}
          >
            {encryptEnabled ? (
              <IconLock className="w-3.5 h-3.5" />
            ) : (
              <IconLockOpen className="w-3.5 h-3.5" />
            )}
            {encryptEnabled ? "E2E Encrypted" : "Public Link"}
          </button>

          {encryptEnabled && (
            <label className="inline-flex items-center gap-1.5 text-xs text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={usePassphrase}
                onChange={(e) => setUsePassphrase(e.target.checked)}
                className="rounded border-white/20 bg-neutral-950"
              />
              Passphrase
            </label>
          )}

          {encryptEnabled && usePassphrase && (
            <div className="relative">
              <IconKey className="w-3.5 h-3.5 text-gray-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder="Passphrase"
                className="w-36 rounded-xl border border-white/15 bg-neutral-950 pl-8 pr-2.5 py-1.5 text-xs text-white outline-none focus:border-blue-400"
              />
            </div>
          )}

          <InteractiveHoverButton onClick={handleShare} loading={loading}>
            Share
          </InteractiveHoverButton>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <CodeMirror
          value={code}
          height="520px"
          theme={githubDark}
          extensions={[getLanguageMode()]}
          onChange={handleCodeChange}
          className="text-sm"
          basicSetup={{
            lineNumbers: true,
            foldGutter: true,
            dropCursor: false,
            allowMultipleSelections: false,
            indentOnInput: true,
            bracketMatching: true,
            closeBrackets: true,
            autocompletion: true,
            highlightActiveLine: true,
            highlightSelectionMatches: false,
            searchKeymap: true,
          }}
        />
      </div>

      {error && (
        <div className="border-t border-red-500/30 bg-red-950/60 px-4 py-2.5 text-sm text-red-200">
          {error}
        </div>
      )}

      <ShareResultModal
        isOpen={isModalOpen && Boolean(shareResult)}
        onClose={() => setIsModalOpen(false)}
        title="Code Shared Successfully!"
        shareUrl={shareResult?.shareUrl || ""}
        rawUrl={shareResult?.rawUrl}
        encrypted={shareResult?.encrypted}
        encryptionMode={shareResult?.encryptionMode}
        warning={shareResult?.shortLinkWarning}
      />
    </div>
  );
}
