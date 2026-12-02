"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { GitHubStarButton } from "@/components/ui/github-star-button";
import { Icons } from "@/components/ui/icons";

interface AppHeaderProps {
  subtitle?: string;
  className?: string;
}

export function AppHeader({ subtitle, className }: AppHeaderProps) {
  return (
    <header
      className={cn(
        "relative z-10 container mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between backdrop-blur-md bg-white/5 rounded-3xl shadow-xl border border-white/10 gap-3",
        className
      )}
    >
      <Link href="/" className="flex items-center gap-3 group">
        <motion.div
          className="drop-shadow-md shrink-0"
          whileHover={{ rotate: [0, 6, -6, 0] }}
          transition={{ duration: 0.45 }}
        >
          <Image
            src="/BlinkDrop.gif"
            width={40}
            height={40}
            unoptimized
            alt="BlinkDrop logo"
            className="rounded-lg"
          />
        </motion.div>
        <span className="text-2xl sm:text-3xl font-bold text-transparent bg-gradient-to-r from-blue-400 via-blue-500 to-cyan-400 bg-clip-text">
          Blink
          <span className="ml-1 text-transparent bg-gradient-to-r from-gray-100 to-gray-400 bg-clip-text">
            Drop
          </span>
        </span>
      </Link>

      {subtitle && (
        <div className="hidden md:flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-500/10 px-4 py-1 text-sm font-medium text-blue-200">
          {subtitle}
        </div>
      )}

      <div className="flex items-center gap-2.5">
        <GitHubStarButton />
        <Link
          href="https://x.com/thekishandev"
          target="_blank"
          rel="noreferrer"
          aria-label="Follow Kishan Patel on X"
          className={cn(buttonVariants({ variant: "ghost" }), "px-3 flex items-center gap-2")}
        >
          <Icons.twitter className="size-4 fill-current" />
          <span className="sr-only">Follow on X</span>
        </Link>
      </div>
    </header>
  );
}
