'use client';

import { useState } from 'react';

interface ShareProfileBarProps {
  title: string;
  url: string;
  name: string;
}

export function ShareProfileBar({ title, url, name }: ShareProfileBarProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // Ignore clipboard failure in restricted contexts
    }
  }

  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(title);

  const shareLinks = [
    {
      label: 'X / Twitter',
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedText}`,
      short: 'X',
    },
    {
      label: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      short: 'LinkedIn',
    },
    {
      label: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      short: 'Facebook',
    },
    {
      label: 'WhatsApp',
      href: `https://api.whatsapp.com/send?text=${encodedText}%20${encodedUrl}`,
      short: 'WhatsApp',
    },
  ];

  return (
    <div className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest shadow-card flex flex-col gap-gutter-sm">
      <div className="flex items-center justify-between">
        <span className="font-headline text-headline-sm text-light-on-surface">
          Share {name} Profile
        </span>
        <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
          share
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {shareLinks.map((item) => (
          <a
            key={item.short}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Share ${name} review on ${item.label}`}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary hover:text-light-primary font-label text-label-sm text-light-on-surface transition-colors"
          >
            <span>{item.short}</span>
            <span className="text-[11px]" aria-hidden="true">
              ↗
            </span>
          </a>
        ))}
      </div>

      <button
        type="button"
        onClick={handleCopy}
        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded border border-light-primary/30 bg-light-primary/5 hover:bg-light-primary hover:text-light-on-primary text-light-primary font-label text-label-sm transition-colors"
      >
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
          {copied ? 'check' : 'content_copy'}
        </span>
        <span>{copied ? 'Copied Profile Link!' : 'Copy Canonical Link'}</span>
      </button>
    </div>
  );
}
