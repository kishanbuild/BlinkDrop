"use client";

import * as React from "react";
import {
  InputButton,
  InputButtonAction,
  InputButtonProvider,
  InputButtonSubmit,
  InputButtonInput,
} from "@/components/ui/newsletter";
import { Check, Loader2 } from "lucide-react";
import { motion } from "framer-motion";

export default function Newsletter() {
  const [showInput, setShowInput] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [success, setSuccess] = React.useState(false);
  const [value, setValue] = React.useState("");

  const handleSubmit = React.useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!showInput) {
        setShowInput(true);
        return;
      }

      const trimmed = value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        return;
      }

      setPending(true);
      try {
        localStorage.setItem("blinkdrop-updates-email", trimmed);
      } catch {
        // Ignore storage quota / private mode restrictions
      }
      setTimeout(() => {
        setPending(false);
        setSuccess(true);
        setTimeout(() => {
          setSuccess(false);
          setShowInput(false);
          setValue("");
        }, 1600);
      }, 350);
    },
    [showInput, value]
  );

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full flex items-center justify-center"
    >
      <InputButtonProvider showInput={showInput} setShowInput={setShowInput}>
        <InputButton>
          <InputButtonAction type="button" onClick={() => setShowInput(true)}>
            Product updates
          </InputButtonAction>
          <InputButtonSubmit
            type="submit"
            disabled={pending}
            className={pending || success ? "aspect-square px-0" : ""}
          >
            {success ? (
              <motion.span
                key="success"
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2 }}
              >
                <Check />
              </motion.span>
            ) : pending ? (
              <motion.span
                key="pending"
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2 }}
              >
                <Loader2 className="animate-spin" />
              </motion.span>
            ) : (
              "Join"
            )}
          </InputButtonSubmit>
        </InputButton>
        <InputButtonInput
          type="email"
          placeholder="you@domain.com"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={pending}
          autoFocus
        />
      </InputButtonProvider>
    </form>
  );
}
