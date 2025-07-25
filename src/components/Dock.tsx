'use client';

import { FloatingDock } from '@/components/ui/floating-dock';
import {
  IconTransfer,
  IconFileText,
  IconTerminal2,
} from '@tabler/icons-react';

export function Dock() {
  const items = [
    {
      title: 'File Transfer',
      icon: <IconTransfer className="w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 lg:w-12 lg:h-12 text-blue-400" />,
      href: '/',
    },
    {
      title: 'Code Snippets',
      icon: <IconTerminal2 className="w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 lg:w-12 lg:h-12 text-blue-400" />,
      href: '/code-snippets',
    },
    {
      title: 'Text File',
      icon: <IconFileText className="w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 lg:w-12 lg:h-12 text-blue-400" />,
      href: '/txt-share',
    },
  ];

  return <FloatingDock items={items} />;
}
