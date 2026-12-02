"use client";

import { FloatingDock } from "@/components/ui/floating-dock";
import {
  IconFileText,
  IconShieldLock,
  IconTerminal2,
  IconTransfer,
} from "@tabler/icons-react";

export function Dock() {
  const items = [
    {
      title: "File Transfer",
      icon: (
        <IconTransfer className="w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 text-blue-400" />
      ),
      href: "/",
    },
    {
      title: "Code Snippets",
      icon: (
        <IconTerminal2 className="w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 text-blue-400" />
      ),
      href: "/code-snippets",
    },
    {
      title: "Markdownpad",
      icon: (
        <IconFileText className="w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 text-blue-400" />
      ),
      href: "/txt-share",
    },
    {
      title: "Decrypt Viewer",
      icon: (
        <IconShieldLock className="w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 text-emerald-400" />
      ),
      href: "/open",
    },
  ];

  return <FloatingDock items={items} />;
}
