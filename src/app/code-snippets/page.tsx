"use client"
import Link from "next/link"
import Image from "next/image"
import { AnimatedShinyTextDemo } from "@/components/CreatorButton"
import { Dock } from '@/components/Dock';
import { Icons } from "@/components/ui/icons";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { GitHubStarButton } from "@/components/ui/github-star-button";
import Newsletter from "@/components/Newsletter";
import CodeEditor from "@/components/CodeEditor";

export default function Home() {

  return (
    <>
      <div className="h-screen bg-black text-white relative overflow-hidden">

        {/* Top Radial Gradient */}
        <div className="absolute -top-[30rem] left-1/2 transform -translate-x-1/2 w-[1000px] h-[1000px] rounded-full bg-gradient-to-br from-blue-400/30 via-purple-400/20 to-transparent blur-[200px] pointer-events-none z-0" />
        <header className="relative z-10 container mx-auto mt-11 px-6 py-4 flex items-center justify-between backdrop-blur-md bg-white/5 rounded-3xl shadow-xl border border-white/10">
          {/* Left: Logo + Title */}
          <div className="flex items-center gap-4">
            <div className="animate-bounce">
              <Image
                src="/BlinkDrop.gif"
                width={48}
                height={48}
                alt="BlinkDrop logo"
                className="drop-shadow-md"
              />
            </div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 via-blue-600 to-blue-800 bg-clip-text text-transparent animate-pulse">
              Blink
              <span className="ml-1 bg-gradient-to-r from-gray-100 to-gray-400 bg-clip-text text-transparent">
                Drop
              </span>
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <h2 className="text-2xl text-gray-400 items-center">Code Editor</h2>
          </div>

          {/* Right: Buttons */}
          <div className="flex items-center gap-4">
            <GitHubStarButton />
            <Link
              href="https://twitter.com/KishanPatelDev"
              target="_blank"
              rel="noreferrer"
              className={cn(buttonVariants({ variant: "ghost" }), "px-3")}
            >
              <Icons.twitter className="size-4 fill-current" />
              <span className="sr-only">Follow on X</span>
            </Link>
          </div>
        </header>

        <main className="container mx-auto px-4 pt-16 pb-20 flex flex-col lg:flex-row items-start justify-between gap-8 lg:gap-16">
          <Dock />

          <CodeEditor />

        </main>

        {/* Creator Button - hidden on mobile */}
        <div className="hidden sm:block sm:fixed sm:bottom-4 sm:left-4">
          <Link href="https://github.com/Kishan-Patel-dev">
            <AnimatedShinyTextDemo />
          </Link>
        </div>

        {/* Newsletter - hidden on mobile */}
        <div className="hidden sm:block sm:fixed sm:bottom-4 sm:right-4">
          <Newsletter />
        </div>
      </div>
    </>
  )
}