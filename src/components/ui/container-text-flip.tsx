"use client";

import React, { useCallback, useEffect, useId, useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface ContainerTextFlipProps {
  words?: string[];
  interval?: number;
  className?: string;
  textClassName?: string;
  animationDuration?: number;
}

export function ContainerTextFlip({
  words = ["better", "modern", "beautiful", "awesome"],
  interval = 3000,
  className,
  textClassName,
  animationDuration = 700,
}: ContainerTextFlipProps) {
  const id = useId();
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [width, setWidth] = useState(140);
  const textRef = React.useRef<HTMLDivElement>(null);

  const updateWidthForWord = useCallback(() => {
    if (!textRef.current) return;
    const textWidth = textRef.current.scrollWidth;
    const isMobile = window.innerWidth < 640;
    const isTablet = window.innerWidth < 1024;
    const padding = isMobile ? 16 : isTablet ? 24 : 32;
    setWidth(textWidth + padding);
  }, []);

  useEffect(() => {
    updateWidthForWord();
  }, [currentWordIndex, updateWidthForWord]);

  useEffect(() => {
    window.addEventListener("resize", updateWidthForWord);
    return () => window.removeEventListener("resize", updateWidthForWord);
  }, [updateWidthForWord]);

  useEffect(() => {
    const intervalId = setInterval(() => {
      setCurrentWordIndex((prevIndex) => (prevIndex + 1) % words.length);
    }, interval);

    return () => clearInterval(intervalId);
  }, [words, interval]);

  const activeWord = words[currentWordIndex] ?? "";

  return (
    <motion.span
      layout
      layoutId={`words-here-${id}`}
      animate={{ width }}
      transition={{ duration: animationDuration / 2000 }}
      className={cn(
        "relative inline-block mx-2 sm:mx-4 lg:mx-6 rounded-lg pt-1 sm:pt-2 px-2 sm:px-3 lg:px-4 pb-1 sm:pb-2 bg-gradient-to-b from-blue-400 to-gray-900/80 text-center font-bold text-white lg:text-left text-2xl sm:text-4xl md:text-5xl lg:text-7xl leading-tight lg:leading-snug",
        "[background:linear-gradient(to_bottom,#60A5FA,#1E40AF)]",
        className
      )}
      key={activeWord}
    >
      <motion.div
        transition={{
          duration: animationDuration / 1000,
          ease: "easeInOut",
        }}
        className={cn("inline-block", textClassName)}
        ref={textRef}
        layoutId={`word-div-${activeWord}-${id}`}
      >
        <motion.div className="inline-block">
          {activeWord.split("").map((letter, index) => (
            <motion.span
              key={index}
              initial={{ opacity: 0, filter: "blur(10px)" }}
              animate={{ opacity: 1, filter: "blur(0px)" }}
              transition={{ delay: index * 0.02 }}
            >
              {letter}
            </motion.span>
          ))}
        </motion.div>
      </motion.div>
    </motion.span>
  );
}
