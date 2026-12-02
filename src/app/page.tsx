"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import Upload from "@/components/Upload";
import { AnimatedShinyTextDemo } from "@/components/CreatorButton";
import Cards from "@/components/Card2";
import { AppHeader } from "@/components/AppHeader";
import { Dock } from "@/components/Dock";
import { Banner } from "@/components/ui/banner";
import { ContainerTextFlip } from "@/components/ui/container-text-flip";
import Newsletter from "@/components/Newsletter";

export default function Home() {
  return (
    <div className="min-h-screen bg-black text-white relative overflow-x-hidden pb-28">
      <Link href="/code-snippets" className="block group w-full relative z-10">
        <Banner
          variant="rainbow"
          className="h-11 md:text-base sm:text-sm text-xs"
        >
          <p className="group-hover:underline underline-offset-4 flex flex-wrap gap-1.5 items-center">
            <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
            Client-side <span className="font-semibold">AES-256-GCM Encryption</span>
            <span className="md:inline-block hidden"> & Code Snippets up to 50 MB</span>
          </p>
          <ArrowUpRight
            className="size-4 ml-1.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-200 ease-out shrink-0"
            strokeWidth={2}
          />
        </Banner>
      </Link>

      <div className="absolute -top-[30rem] left-1/2 -translate-x-1/2 w-[1000px] h-[1000px] rounded-full bg-gradient-to-br from-blue-400/25 via-purple-400/15 to-transparent blur-[200px] pointer-events-none z-0" />

      <div className="mt-4">
        <AppHeader />
      </div>

      <main className="relative z-10 container mx-auto px-4 pt-10 sm:pt-14 flex flex-col lg:flex-row items-center justify-center gap-10">
        <div className="lg:w-1/2 text-center lg:text-left order-1 p-2 sm:p-6">
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="whitespace-pre-wrap bg-gradient-to-b from-blue-400 to-blue-700/80 bg-clip-text text-transparent text-4xl sm:text-5xl lg:text-7xl font-semibold leading-tight max-w-full mx-auto lg:mx-0"
          >
            Share
            <ContainerTextFlip
              words={["Files.", "Images.", "Videos.", "Text.", "Code.", "Zip."]}
            />
            <br />
            In a Blink.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.25 }}
            className="text-sm sm:text-base lg:text-lg text-gray-300 mb-6 sm:mb-8 max-w-lg mx-auto lg:mx-0 mt-5 leading-relaxed"
          >
            Drop any file, encrypt it locally with AES-256-GCM before upload,
            and share an offline-generated QR code or short link across all your
            devices—zero sign-up required.
          </motion.p>

          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 text-xs text-gray-400">
            <Link
              href="/code-snippets"
              className="rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 hover:border-blue-400/40 hover:text-blue-300 transition-colors"
            >
              Code Editor &rarr;
            </Link>
            <Link
              href="/txt-share"
              className="rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 hover:border-blue-400/40 hover:text-blue-300 transition-colors"
            >
              Markdown Notepad &rarr;
            </Link>
            <Link
              href="/open"
              className="rounded-full border border-emerald-400/20 bg-emerald-500/10 text-emerald-300 px-3.5 py-1.5 hover:border-emerald-400/50 transition-colors"
            >
              Decrypt Viewer &rarr;
            </Link>
          </div>
        </div>

        <div className="lg:w-1/2 order-2 w-full">
          <Upload />
        </div>
      </main>

      <Dock />

      <section className="relative z-10 container mx-auto px-4 mt-8">
        <Cards />
      </section>

      <div className="hidden sm:block sm:fixed sm:bottom-4 sm:left-4 z-40">
        <Link href="https://github.com/thekishandev" target="_blank" rel="noreferrer">
          <AnimatedShinyTextDemo />
        </Link>
      </div>

      <div className="hidden sm:block sm:fixed sm:bottom-4 sm:right-4 z-40">
        <Newsletter />
      </div>

      <div className="absolute -bottom-36 left-1/2 -translate-x-1/2 w-[1400px] h-[300px] rounded-t-full bg-gradient-to-t from-blue-500/25 to-transparent blur-3xl pointer-events-none" />
    </div>
  );
}
