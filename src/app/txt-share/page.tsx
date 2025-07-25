'use client';

import React, { useState, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import CodeMirror from '@uiw/react-codemirror';
import { markdown } from '@codemirror/lang-markdown';
import { githubDark } from '@uiw/codemirror-theme-github';
import { Button } from '@/components/ui/button';
import { IconQrcode, IconCopy, IconDownload } from '@tabler/icons-react';
import { AnimatedShinyTextDemo } from '@/components/CreatorButton';
import { Dock } from '@/components/Dock';
import GenerateShortUrl from '@/lib/actionShortUrl';
import { createClient } from '@/lib/client';
import { motion, AnimatePresence } from 'framer-motion';
import { Icons } from "@/components/ui/icons";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { GitHubStarButton } from "@/components/ui/github-star-button";
import { InteractiveHoverButton } from "@/components/ui/hoverbutton";
import Newsletter from "@/components/Newsletter";
import Confetti from 'react-confetti';

const supabase = createClient();

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
}
const Modal: React.FC<ModalProps> = ({ isOpen, onClose, children }) => (
  <AnimatePresence>
    {isOpen && (
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-lg"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className="bg-secondary/60 rounded-xl p-6 w-full max-w-md relative shadow-2xl border border-gray-700"
          initial={{ scale: 0.8 }}
          animate={{ scale: 1 }}
          exit={{ scale: 0.8 }}
          onClick={(e) => e.stopPropagation()}
        >
          {children}
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);
export default function BlinkDrop() {
  const [noteContent, setNoteContent] = useState("# Welcome to BlinkDrop\n\nStart typing your note here...");
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [shortUrl, setShortUrl] = useState('');
  const [dataUrl, setDataUrl] = useState('');
  const [showQR, setShowQR] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  const handleNoteChange = useCallback((value: string) => {
    setNoteContent(value);
  }, []);

  const handleShare = async () => {
    setLoading(true);
    try {
      if (!noteContent.trim()) {
        setError('Note content cannot be empty.');
        setLoading(false);
        return;
      }

      const fileName = `note-${Date.now()}.md`;
      const { data, error: uploadError } = await supabase.storage
        .from('files')
        .upload(fileName, new Blob([noteContent], { type: 'text/markdown' }));

      if (uploadError) {
        console.error('Upload error:', uploadError);
        throw new Error('Failed to upload note.');
      }

      const { data: publicUrlData } = await supabase.storage.from('files').getPublicUrl(data.path);

      const publicUrl = publicUrlData.publicUrl;
      setDataUrl(publicUrl);

      const shortURL = await GenerateShortUrl(publicUrl);
      setShortUrl(shortURL);

      setError('');
      setIsModalOpen(true);
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 5000); // Stop confetti after 5 seconds
    } catch (err: unknown) {
      if (err instanceof Error) {
        console.error('Error sharing note:', err.message);
        setError('Failed to share note. Please try again.');
      } else {
        console.error('Error sharing note:', err);
        setError('An unknown error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(shortUrl || dataUrl);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const toggleQR = () => {
    setShowQR(!showQR);
  };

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
            <h2 className="text-2xl text-gray-400 items-center">Notepad</h2>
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

        <main className="container mx-auto px-4 pt-16 pb-20 flex flex-col lg:flex-row items-start justify-between gap-8 lg:gap-16 h-[calc(100vh-215px)] overflow-hidden">
          <Dock />

          <div className="w-full max-w-8xl bg-gray-800 rounded-xl shadow-md overflow-hidden h-full flex flex-col">
            <div className="sticky top-0 z-10 p-4 bg-gray-800 flex justify-between items-center border-b border-gray-700 bg-muted border-border/75 dark:border-border/50 gap-y-2 h-12 px-4">
              <div className="flex flex-row gap-x-2">
                <div className="size-3 rounded-full bg-red-500"></div>
                <div className="size-3 rounded-full bg-yellow-500"></div>
                <div className="size-3 rounded-full bg-green-500"></div>
              </div>
              <InteractiveHoverButton onClick={handleShare} loading={loading}>
                Share
              </InteractiveHoverButton>
            </div>
            <div className="flex-1 overflow-hidden">
              <CodeMirror
                value={noteContent}
                height="100%"
                theme={githubDark}
                extensions={[markdown()]}
                onChange={handleNoteChange}
                className="h-full"
              />
            </div>
          </div>
        </main>

        <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}>
          <h2 className="text-2xl font-bold mb-6 text-blue-400">Note Shared Successfully!</h2>
          <div className="space-y-6">
            <div>
              <p className="text-gray-300 mb-2">Shareable Link:</p>
              <div className="flex items-center space-x-2 bg-gray-700 rounded-lg p-2">
                <input
                  type="text"
                  value={shortUrl || dataUrl}
                  readOnly
                  className="bg-transparent text-white flex-grow outline-none"
                />
                <button onClick={copyToClipboard} className="text-blue-400 hover:text-blue-300 transition-colors" aria-label="Copy link">
                  <IconCopy size={20} />
                </button>
                <button onClick={toggleQR} className="text-blue-400 hover:text-blue-300 transition-colors" aria-label="Toggle QR code">
                  <IconQrcode size={20} />
                </button>
                <a
                  href={dataUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-400 hover:text-blue-300 transition-colors"
                  aria-label="Download note"
                >
                  <IconDownload size={20} />
                </a>
              </div>
            </div>
            <AnimatePresence>
              {showQR && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex justify-center overflow-hidden"
                >
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
                      shortUrl || dataUrl
                    )}&color=FFFFFF&bgcolor=000000`}
                    alt="QR Code"
                    className="rounded-2xl shadow-lg"
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </Modal>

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

      {showConfetti && <Confetti />}

      {error && <div className="text-red-500 mt-4">{error}</div>}
    </>
  );
}