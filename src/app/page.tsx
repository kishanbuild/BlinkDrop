"use client";

import { motion } from "framer-motion";
import Upload from "@/components/Upload";
import { AnimatedShinyTextDemo } from "@/components/CreatorButton";
import Link from "next/link";
import Image from "next/image";
import Cards from "@/components/Card2";
import { Dock } from "@/components/Dock";
import { Icons } from "@/components/ui/icons";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { GitHubStarButton } from "@/components/ui/github-star-button";
import { Banner } from "@/components/ui/banner";
import { ArrowUpRight } from 'lucide-react';
import { ContainerTextFlip } from "@/components/ui/container-text-flip";
import Newsletter from "@/components/Newsletter";

export const runtime = "edge";

export default function Home() {
  return (
    <>
      <div className="min-h-screen bg-black text-white relative overflow-hidden">

        {/* Banner */}
        <a href="/code-snippets" target="_blank" className="block group w-full relative z-10">
          <Banner
            variant="rainbow"
            className="h-11 md:text-base sm:text-sm text-xs"
          >
            <p className="group-hover:underline underline-offset-4 flex flex-wrap gap-1 items-center">
              <picture>
                <source srcSet="https://fonts.gstatic.com/s/e/notoemoji/latest/1f680/512.webp" type="image/webp" />
                <img
                  src="https://fonts.gstatic.com/s/e/notoemoji/latest/1f680/512.gif"
                  alt="🚀"
                  className="w-6 h-6"
                  width="32"
                  height="32"
                />
              </picture>
              Now Support <span className="font-semibold">Code Snippet</span>
              <span className="md:inline-block hidden"> with more than 10 MB.</span>
            </p>
            <ArrowUpRight className="size-5 ml-1 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-200 ease-out shrink-0" strokeWidth={2} />
          </Banner>
        </a>

        {/* Radial Gradient */}
        <div className="absolute -top-[30rem] left-1/2 transform -translate-x-1/2 w-[1000px] h-[1000px] rounded-full bg-gradient-to-br from-blue-400/30 via-purple-400/20 to-transparent blur-[200px] pointer-events-none z-0" />

        {/* Header */}
        <header className="relative z-10 container mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between backdrop-blur-md bg-white/5 rounded-3xl shadow-xl border border-white/10 gap-4 sm:gap-0">
          {/* Left: Logo & Title */}
          <div className="flex items-center gap-3">
            <motion.div
              className="drop-shadow-md"
              animate={{ rotate: [0, 5, -5, 0] }}
              transition={{ repeat: Infinity, repeatType: "reverse", duration: 2 }}
            >
              <Image src="/BlinkDrop.gif" width={40} height={40} alt="BlinkDrop logo" />
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="text-3xl sm:text-4xl font-bold text-transparent bg-gradient-to-r from-blue-400 via-blue-600 to-blue-800 bg-clip-text">
              Blink
              <span className="ml-1 text-transparent bg-gradient-to-r from-gray-100 to-gray-400 bg-clip-text">
                Drop
              </span>
            </motion.h1>
          </div>

          {/* Right: Buttons */}
          <div className="flex items-center gap-3">
            <GitHubStarButton />
            <Link
              href="https://x.com/Kishan_Patel-dev"
              target="_blank"
              rel="noreferrer"
              aria-label="Follow Kishan on Twitter"
              className={cn(buttonVariants({ variant: "ghost" }), "px-3 flex items-center gap-2")}
            >
              <Icons.twitter className="size-4 fill-current" />
              <span className="sr-only">Follow on X</span>
            </Link>
          </div>
        </header>

        {/* Main Content */}
        <main className="container mx-auto px-4 pt-16 flex flex-col lg:flex-row items-center justify-center gap-10">
          {/* Left: Text */}
          <div className="lg:w-1/2 text-center lg:text-left order-1 bg-black p-6 sm:p-8 rounded-lg shadow-lg">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: 0.3 }}
              className="whitespace-pre-wrap bg-gradient-to-b from-blue-400 to-blue-700/80 bg-clip-text text-transparent text-4xl sm:text-5xl lg:text-7xl font-semibold leading-tight max-w-full mx-auto lg:mx-0"
            >
              Share
              <ContainerTextFlip words={["Files.", "Images.", "Videos.", "Text.", "Code.", "Zip."]} />
              <br />In a Blink.
            </motion.h2>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.6 }}
              className="text-sm sm:text-base lg:text-xl text-gray-300 mb-6 sm:mb-8 lg:mb-10 max-w-md mx-auto lg:mx-0 glow-effect mt-5"
            >
              Upload any file, generate a QR code or short link, and share instantly—no sign-ups, no friction. Works across all your devices.
            </motion.p>

            <style jsx>{`
              .glow-effect {
                text-shadow: 0 0 6px rgba(72, 255, 99, 0.7),
                  0 0 12px rgba(72, 255, 99, 0.5);
                transition: text-shadow 0.3s ease-in-out;
              }
              .glow-effect:hover {
                text-shadow: 0 0 10px rgba(72, 255, 99, 1),
                  0 0 20px rgba(72, 255, 99, 0.8);
              }
            `}</style>
          </div>

          {/* Right: Upload */}
          <div className="lg:w-1/2 order-2 w-full">
            <Upload />
          </div>
        </main>

        {/* Dock (responsive already) */}
        <Dock />

        {/* Cards - hidden on mobile */}
        <div className="container mx-auto px-4 -mt-16 hidden sm:block">
          <Cards />
        </div>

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

        {/* Bottom Hemisphere Gradient */}
        <div className="absolute -bottom-36 left-1/2 transform -translate-x-1/2 w-[1400px] h-[300px] rounded-t-full bg-gradient-to-t from-blue-500/30 to-transparent blur-3xl pointer-events-none" />
      </div>
    </>
  );
}
