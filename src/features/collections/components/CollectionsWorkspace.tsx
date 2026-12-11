'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { FolderOpen, FolderPlus, Trash2, X } from 'lucide-react';
import gsap from 'gsap';
import type { CollectionRecord } from '@/core/history/types';

export function CollectionsWorkspace() {
  const [collections, setCollections] = useState<CollectionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [savingNew, setSavingNew] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const fetchCollections = useCallback(() => {
    return fetch('/api/collections', { cache: 'no-store' })
      .then((res) => res.json().then((json) => ({ res, json })))
      .then(({ res, json }) => {
        if (!res.ok || !json.success) {
          setError(json.error?.message ?? 'Unable to load collections.');
          return;
        }
        setError(null);
        setCollections(json.data ?? []);
      })
      .catch(() => {
        setError('Network error while loading collections.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => { void fetchCollections(); }, [fetchCollections]);

  useEffect(() => {
    if (prefersReducedMotion || !listRef.current || collections.length === 0) return;
    const items = listRef.current.querySelectorAll('[data-item]');
    gsap.fromTo(
      items,
      { opacity: 0, x: -8 },
      { opacity: 1, x: 0, duration: 0.25, stagger: 0.05, ease: 'power2.out', clearProps: 'transform,opacity' },
    );
  }, [collections.length, prefersReducedMotion]);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setSavingNew(true);
    try {
      const res = await fetch('/api/collections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName.trim().slice(0, 100), description: newDesc.trim().slice(0, 500) || undefined }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setCollections((prev) => [json.data, ...prev]);
        setCreating(false);
        setNewName('');
        setNewDesc('');
      }
    } finally {
      setSavingNew(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/collections/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setCollections((prev) => prev.filter((c) => c.id !== id));
    }
    setDeletingId(null);
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 md:px-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="cs-title-page">Threat Collections</h1>
          <p className="cs-subtitle-page mt-1">
            Organize related assessments into named collections for easier review.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#132728] px-3.5 py-2 text-[12.5px] font-medium text-[#37E5DB] hover:bg-[#193537]"
        >
          <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>New Collection</span>
        </button>
      </div>

      {/* Create form */}
      {creating && (
        <div className="mb-4 cs-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[13px] font-medium text-[#FBFBFB]">New Collection</span>
            <button type="button" onClick={() => setCreating(false)} aria-label="Cancel">
              <X className="h-4 w-4 text-[#5A6468]" />
            </button>
          </div>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-[11px] text-[#5A6468]">Name *</label>
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                maxLength={100}
                placeholder="e.g. Suspicious banking messages"
                className="w-full rounded-lg border border-[#1C292B] bg-[#070E10] px-3 py-1.5 text-[12.5px] text-[#FBFBFB] placeholder:text-[#4A5558] outline-none focus:border-[#19C0BA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#5A6468]">Description (optional)</label>
              <textarea
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                maxLength={500}
                rows={2}
                placeholder="A brief description…"
                className="w-full rounded-lg border border-[#1C292B] bg-[#070E10] px-3 py-1.5 text-[12.5px] text-[#FBFBFB] placeholder:text-[#4A5558] outline-none focus:border-[#19C0BA] resize-none"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void handleCreate()}
                disabled={!newName.trim() || savingNew}
                className="rounded-lg border border-[#1E3B3E] bg-[#132728] px-3.5 py-1.5 text-[12px] font-medium text-[#37E5DB] hover:bg-[#193537] disabled:opacity-50"
              >
                {savingNew ? 'Creating…' : 'Create Collection'}
              </button>
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="rounded-lg border border-[#1C292B] bg-[#070E10] px-3.5 py-1.5 text-[12px] text-[#9A9E9F] hover:text-[#FBFBFB]"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-lg border border-[#4A1C20] bg-[#2B1215]/70 p-3 text-[12px] text-[#FCA5A5]">
          {error}
        </div>
      )}

      {loading && (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-lg border border-[#1C292B] bg-[#0B1113]" />
          ))}
        </div>
      )}

      {!loading && collections.length === 0 && !creating && (
        <div className="cs-card flex flex-col items-center gap-3 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#1C292B] bg-[#0B1113]">
            <FolderOpen className="h-5 w-5 text-[#5A6468]" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[13.5px] font-medium text-[#E6EBEB]">No collections yet</p>
            <p className="mt-1 text-[12px] text-[#5A6468]">
              Create a collection to organize related assessments.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#132728] px-3.5 py-2 text-[12px] font-medium text-[#37E5DB] hover:bg-[#193537]"
          >
            <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New Collection</span>
          </button>
        </div>
      )}

      {!loading && collections.length > 0 && (
        <div ref={listRef} className="space-y-2.5">
          {collections.map((collection) => (
            <article
              key={collection.id}
              data-item
              className="cs-card flex items-center justify-between gap-4 p-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#1C292B] bg-[#0B1113]">
                  <FolderOpen className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-[#E6EBEB]">{collection.name}</p>
                  {collection.description && (
                    <p className="truncate text-[11.5px] text-[#5A6468]">{collection.description}</p>
                  )}
                  <p className="text-[10.5px] text-[#4A5558]">
                    Created {new Date(collection.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <Link
                  href={`/collections/${collection.id}`}
                  className="rounded-lg border border-[#1C292B] bg-[#070E10] px-2.5 py-1.5 text-[11.5px] text-[#9A9E9F] hover:text-[#FBFBFB]"
                >
                  View
                </Link>
                {deletingId === collection.id ? (
                  <div className="flex items-center gap-1.5 text-[11.5px]">
                    <span className="text-[#9A9E9F]">Delete?</span>
                    <button
                      type="button"
                      onClick={() => void handleDelete(collection.id)}
                      className="text-[#FCA5A5] hover:text-[#F87171]"
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingId(null)}
                      className="text-[#5A6468] hover:text-[#FBFBFB]"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setDeletingId(collection.id)}
                    aria-label={`Delete collection "${collection.name}"`}
                    className="flex h-7 w-7 items-center justify-center rounded text-[#5A6468] hover:text-[#FCA5A5]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <p className="mt-6 text-[11px] text-[#5A6468]">
        Deleting a collection removes the grouping only. The underlying assessments remain in your history.
      </p>
    </div>
  );
}
