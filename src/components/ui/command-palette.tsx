'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Command, Search, X } from 'lucide-react';
import { COMMAND_PALETTE_ITEMS } from '@/config/navigation';
import { useSupabaseAuth } from '@/providers/SupabaseAuthProvider';
import { cn } from '@/lib/utils';

export function CommandPalette() {
  const router = useRouter();
  const { user } = useSupabaseAuth();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => {
          const next = !prev;
          if (next) {
            setQuery('');
            setActiveIndex(0);
          }
          return next;
        });
      } else if (e.key === 'Escape' && open) {
        e.preventDefault();
        setOpen(false);
      }
    };
    const onOpenEvent = () => {
      setQuery('');
      setActiveIndex(0);
      setOpen(true);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('cs:open-command-palette', onOpenEvent);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('cs:open-command-palette', onOpenEvent);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      const id = requestAnimationFrame(() => inputRef.current?.focus());
      return () => cancelAnimationFrame(id);
    }
  }, [open]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COMMAND_PALETTE_ITEMS.filter((item) => {
      if (item.requiresAuth && !user) return false;
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.section.toLowerCase().includes(q) ||
        item.href.toLowerCase().includes(q)
      );
    });
  }, [query, user]);

  const boundedIndex = Math.min(activeIndex, Math.max(filteredItems.length - 1, 0));

  const navigateTo = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  if (!open) return null;

  return (
    <div
      className="cs-backdrop-enter fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-[12vh] backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Global CyberSentinel command palette"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="cs-modal-enter w-full max-w-xl overflow-hidden rounded-xl border border-[#1E3B3E] bg-[#070E10] shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
        <div className="flex items-center gap-2.5 border-b border-[#162628] px-3.5 py-3">
          <Search className="h-4 w-4 shrink-0 text-[#19C0BA]" aria-hidden="true" />
          <label htmlFor="cs-command-search" className="sr-only">
            Search CyberSentinel pages and scanners
          </label>
          <input
            ref={inputRef}
            id="cs-command-search"
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((prev) =>
                  filteredItems.length === 0 ? 0 : (prev + 1) % filteredItems.length,
                );
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((prev) =>
                  filteredItems.length === 0
                    ? 0
                    : (prev - 1 + filteredItems.length) % filteredItems.length,
                );
              } else if (e.key === 'Enter' && filteredItems[boundedIndex]) {
                e.preventDefault();
                navigateTo(filteredItems[boundedIndex].href);
              }
            }}
            placeholder="Jump to scanner, dashboard, intelligence, awareness, emergency..."
            className="cs-command-input w-full bg-transparent text-[13px] text-[#FBFBFB] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close command palette"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#1C292B] text-[#9A9E9F] hover:text-[#FBFBFB]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2" role="listbox" aria-label="Matching destinations">
          {filteredItems.length === 0 ? (
            <p className="px-3 py-6 text-center text-[12px] text-[#8A9496]">
              No matching pages found. Try searching for &ldquo;phishing&rdquo;, &ldquo;url&rdquo;,
              &ldquo;digital arrest&rdquo;, or &ldquo;emergency&rdquo;.
            </p>
          ) : (
            <ul className="space-y-1">
              {filteredItems.map((item, idx) => {
                const selected = idx === boundedIndex;
                return (
                  <li key={item.href}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => navigateTo(item.href)}
                      className={cn(
                        'flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition-colors',
                        selected
                          ? 'border-[#1E3B3E] bg-[#102426] text-[#FBFBFB]'
                          : 'border-transparent text-[#C5CDCE] hover:bg-[#0C1719]',
                      )}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[12.5px] font-medium">{item.label}</span>
                          <span className="cs-mono-meta rounded border border-[#192D30] bg-[#071012] px-1.5 py-0.5 text-[9.5px] text-[#19C0BA]">
                            {item.section}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-[#8A9496]">
                          {item.description}
                        </p>
                      </div>
                      <ArrowRight
                        className={cn(
                          'h-3.5 w-3.5 shrink-0',
                          selected ? 'text-[#37E5DB]' : 'text-[#5F6263]',
                        )}
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#162628] bg-[#050A0C] px-3.5 py-2 text-[10.5px] text-[#7D8587]">
          <span className="inline-flex items-center gap-1.5">
            <Command className="h-3 w-3 text-[#19C0BA]" aria-hidden="true" />
            <span>Navigate with ↑↓ and Enter · Esc to close</span>
          </span>
          <span>Public &amp; authorized routes only</span>
        </div>
      </div>
    </div>
  );
}
