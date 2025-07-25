'use client';

import React, { useState, useCallback } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { java } from '@codemirror/lang-java';
import { cpp } from '@codemirror/lang-cpp';
import { rust } from '@codemirror/lang-rust';
import { go } from '@codemirror/lang-go';
import { php } from '@codemirror/lang-php';
import { githubDark } from '@uiw/codemirror-theme-github';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import { IconQrcode, IconCopy, IconDownload, IconX } from '@tabler/icons-react';
import GenerateShortUrl from '@/lib/actionShortUrl';
import { createClient } from '@/lib/client';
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

export default function CodeEditorNoteSharing() {
  const [code, setCode] = useState("console.log('Hello, World!');");
  const [language, setLanguage] = useState('javascript');
  const [shortUrl, setShortUrl] = useState('');
  const [dataUrl, setDataUrl] = useState('');
  const [showQR, setShowQR] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  const handleCodeChange = useCallback((value: string) => {
    setCode(value);
  }, []);

  const handleLanguageChange = (value: string) => {
    setLanguage(value);

    const defaultCode = {
      javascript: "console.log('BlinkDrop!');",
      python: "print('BlinkDrop!')",
      java: 'public class HelloWorld {\n    public static void main(String[] args) {\n        System.out.println("BlinkDrop!");\n    }\n}',
      cpp: '#include <iostream>\n\nint main() {\n    std::cout << "BlinkDrop!" << std::endl;\n    return 0;\n}',
      rust: 'fn main() {\n    println!("BlinkDrop!");\n}',
      go: 'package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("BlinkDrop!")\n}',
      php: '<?php\necho "BlinkDrop!";\n?>',
    }[value];
    setCode(defaultCode || '// Start coding here');
  };

  const getLanguageMode = () => {
    const modes = {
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
    try {
      if (!code.trim()) {
        setError('Code cannot be empty.');
        setLoading(false);
        return;
      }

      const fileName = `code-${Date.now()}.txt`;
      const { data, error: uploadError } = await supabase.storage
        .from('files')
        .upload(fileName, new Blob([code], { type: 'text/plain' }));

      if (uploadError) {
        console.error('Upload error:', uploadError);
        throw new Error('Failed to upload code.');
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
        console.error('Error sharing code:', err.message);
        setError('Failed to share code. Please try again.');
      } else {
        console.error('Error sharing code:', err);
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
    <div className="w-full h-full bg-gray-800 rounded-xl shadow-md overflow-hidden flex flex-col">
      {showConfetti && (
        <div className="fixed inset-0 z-[60] pointer-events-none">
          <Confetti width={window.innerWidth} height={window.innerHeight} />
        </div>
      )}

      <div className="sticky top-0 z-10 p-4 bg-gray-800 flex justify-between items-center border-b border-gray-700 bg-muted border-border/75 dark:border-border/50 gap-y-2 h-12 px-4">
        <div className="flex flex-row gap-x-2">
              <div className="size-3 rounded-full bg-red-500"></div>
              <div className="size-3 rounded-full bg-yellow-500"></div>
              <div className="size-3 rounded-full bg-green-500"></div>
            </div>
        
        <div className="flex items-center gap-4">
          <Select onValueChange={handleLanguageChange} value={language}>
            <SelectTrigger className="w-[120px] bg-gray-800 border-gray-700 text-gray-200 rounded-3xl">
              <SelectValue placeholder="Language" />
            </SelectTrigger>
            <SelectContent className="bg-gray-800 border-gray-400">
              <SelectItem value="javascript" className="text-gray-200 hover:bg-gray-700">JavaScript</SelectItem>
              <SelectItem value="python" className="text-gray-200 hover:bg-gray-700">Python</SelectItem>
              <SelectItem value="java" className="text-gray-200 hover:bg-gray-700">Java</SelectItem>
              <SelectItem value="cpp" className="text-gray-200 hover:bg-gray-700">C++</SelectItem>
              <SelectItem value="rust" className="text-gray-200 hover:bg-gray-700">Rust</SelectItem>
              <SelectItem value="go" className="text-gray-200 hover:bg-gray-700">Go</SelectItem>
              <SelectItem value="php" className="text-gray-200 hover:bg-gray-700">PHP</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button
          onClick={handleShare}
          className="bg-blue-500 hover:bg-blue-600 text-white font-medium py-2 px-4 transition-colors rounded-2xl"
        >
          {loading ? 'Sharing...' : 'Share'}
        </Button>
      </div>

      <div className="flex-1 overflow-hidden max-h-[calc(100vh-200px)]">
        <CodeMirror
          value={code}
          height="550px"
          theme={githubDark}
          extensions={[getLanguageMode()]}
          onChange={handleCodeChange}
          className="overflow-auto"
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

      {error && <div className="text-red-500 p-4">{error}</div>}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}>
        <h2 className="text-2xl font-bold mb-6 text-blue-400">Code Shared Successfully!</h2>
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
                aria-label="Download code"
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
    </div>
  );
}