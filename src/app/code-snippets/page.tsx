"use client";

import Link from "next/link";
import { AnimatedShinyTextDemo } from "@/components/CreatorButton";
import { AppHeader } from "@/components/AppHeader";
import { Dock } from "@/components/Dock";
import Newsletter from "@/components/Newsletter";
import CodeEditor from "@/components/CodeEditor";

export default function CodeSnippetsPage() {
  return (
    <div className="min-h-screen bg-black text-white relative overflow-x-hidden flex flex-col pt-5 pb-28">
      <div className="absolute -top-[30rem] left-1/2 -translate-x-1/2 w-[1000px] h-[1000px] rounded-full bg-gradient-to-br from-blue-400/25 via-purple-400/15 to-transparent blur-[200px] pointer-events-none z-0" />

      <AppHeader subtitle="Code Snippets" />

      <main className="relative z-10 container mx-auto px-4 pt-8 flex-1">
        <div className="max-w-6xl mx-auto">
          <CodeEditor />
        </div>
      </main>

      <Dock />

      <div className="hidden sm:block sm:fixed sm:bottom-4 sm:left-4 z-40">
        <Link href="https://github.com/thekishandev" target="_blank" rel="noreferrer">
          <AnimatedShinyTextDemo />
        </Link>
      </div>

      <div className="hidden sm:block sm:fixed sm:bottom-4 sm:right-4 z-40">
        <Newsletter />
      </div>
    </div>
  );
}
