'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  RotateCcw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import {
  ANDROID_PERMISSION_CATEGORIES,
  ANDROID_PERMISSION_REGISTRY,
} from '@/core/application/permission-classifier';
import type { PermissionCategory, PermissionSensitivity } from '@/core/application/types';
import { cn } from '@/lib/utils';

gsap.registerPlugin(useGSAP);

export function PermissionExplorer() {
  const router = useRouter();
  const gridRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<PermissionCategory | 'all'>('all');
  const [selectedSensitivity, setSelectedSensitivity] = useState<PermissionSensitivity | 'all'>(
    'all',
  );
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ANDROID_PERMISSION_REGISTRY.filter((perm) => {
      if (selectedCategory !== 'all' && perm.category !== selectedCategory) return false;
      if (selectedSensitivity !== 'all' && perm.sensitivity !== selectedSensitivity) return false;
      if (!q) return true;
      return (
        perm.name.toLowerCase().includes(q) ||
        perm.displayName.toLowerCase().includes(q) ||
        perm.description.toLowerCase().includes(q)
      );
    });
  }, [query, selectedCategory, selectedSensitivity]);

  useGSAP(
    () => {
      if (!gridRef.current) return;
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.cs-explorer-card',
          { opacity: 0, y: 8 },
          {
            opacity: 1,
            y: 0,
            duration: 0.22,
            stagger: 0.025,
            ease: 'power2.out',
            clearProps: 'transform',
          },
        );
      });
      return () => mm.revert();
    },
    { scope: gridRef, dependencies: [selectedCategory, selectedSensitivity, query] },
  );

  const togglePerm = (name: string) => {
    setSelectedPermissions((prev) =>
      prev.includes(name) ? prev.filter((p) => p !== name) : [...prev, name],
    );
  };

  const handleAssessSelected = () => {
    const params = new URLSearchParams({
      mode: 'permissions',
      perms: selectedPermissions.join(','),
    });
    router.push(`/scan/application?${params.toString()}`);
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/scan/application"
          className="inline-flex items-center gap-1.5 text-[12px] text-[#9A9E9F] hover:text-[#19C0BA]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Application Security Inspector</span>
        </Link>

        <span className="cs-mono-meta inline-flex items-center gap-1.5 rounded-[7px] border border-[#193335] bg-[#0B1618] px-2.5 py-1 text-[10.5px] text-[#37E5DB]">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Android Manifest.permission Reference</span>
        </span>
      </div>

      <div className="mb-5">
        <h1 className="cs-title-page">Android Permission Intelligence Explorer</h1>
        <p className="cs-subtitle-page mt-1">
          Search documented Android permissions, understand legitimate uses versus security
          considerations, and select capabilities to run a contextual assessment.
        </p>
      </div>

      {/* Filters & Selection Bar */}
      <section className="cs-card mb-4 space-y-3 p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-5">
            <label htmlFor="perm-search" className="mb-1 block text-[11px] font-medium text-[#D2DADB]">
              Search Permissions
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-[#7D8587]"
                aria-hidden="true"
              />
              <input
                id="perm-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search e.g. READ_SMS, Accessibility, Camera..."
                className="cs-scanner-field w-full rounded-lg border bg-[#070E10] py-2 pr-3 pl-8 text-[12px] text-[#FBFBFB] focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-4">
            <label htmlFor="perm-category" className="mb-1 block text-[11px] font-medium text-[#D2DADB]">
              Capability Category
            </label>
            <select
              id="perm-category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as PermissionCategory | 'all')}
              className="cs-scanner-field w-full rounded-lg border bg-[#070E10] px-2.5 py-2 text-[12px] text-[#FBFBFB] focus:outline-none"
            >
              <option value="all">All Categories ({ANDROID_PERMISSION_REGISTRY.length})</option>
              {ANDROID_PERMISSION_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="perm-sensitivity" className="mb-1 block text-[11px] font-medium text-[#D2DADB]">
              Sensitivity Tier
            </label>
            <select
              id="perm-sensitivity"
              value={selectedSensitivity}
              onChange={(e) =>
                setSelectedSensitivity(e.target.value as PermissionSensitivity | 'all')
              }
              className="cs-scanner-field w-full rounded-lg border bg-[#070E10] px-2.5 py-2 text-[12px] text-[#FBFBFB] focus:outline-none"
            >
              <option value="all">All Tiers</option>
              <option value="special">Special Access / Service</option>
              <option value="high">High (Runtime Sensitive)</option>
              <option value="moderate">Moderate</option>
              <option value="low">Low (Normal)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#142325] pt-3">
          <p className="text-[11.5px] text-[#9A9E9F]">
            Showing <strong className="text-[#FBFBFB]">{filtered.length}</strong> documented
            capabilities ·{' '}
            <strong className="text-[#37E5DB]">{selectedPermissions.length}</strong> selected for
            assessment
          </p>

          <div className="flex flex-wrap items-center gap-2">
            {selectedPermissions.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedPermissions([])}
                className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#1C292B] bg-[#0B1113] px-3 py-1.5 text-[11.5px] text-[#9A9E9F] hover:text-[#FBFBFB]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Selection</span>
              </button>
            )}

            <button
              type="button"
              disabled={selectedPermissions.length === 0}
              onClick={handleAssessSelected}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#19C0BA] px-3.5 py-1.5 text-[12px] font-medium text-[#020607] hover:bg-[#37E5DB] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span>Assess Selected ({selectedPermissions.length})</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Permission Grid */}
      <div ref={gridRef} className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {filtered.map((perm) => {
          const isSelected = selectedPermissions.includes(perm.name);
          return (
            <article
              key={perm.id}
              className={cn(
                'cs-explorer-card cs-card flex flex-col justify-between p-4 transition-colors',
                isSelected && 'border-[#19C0BA]',
              )}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-[13.5px] font-medium text-[#FBFBFB]">{perm.displayName}</h2>
                    <p className="cs-mono-meta text-[10.5px] text-[#37E5DB]">{perm.name}</p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[#1B2D30] bg-[#070E10] px-2 py-1 text-[11px] text-[#D2DADB]">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => togglePerm(perm.name)}
                      className="h-3.5 w-3.5 accent-[#19C0BA]"
                    />
                    <span>Select</span>
                  </label>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[10px]">
                  <span className="cs-mono-meta rounded border border-[#193335] bg-[#0D1E20] px-1.5 py-0.5 uppercase text-[#37E5DB]">
                    {perm.category}
                  </span>
                  <span className="rounded border border-[#1B2D30] bg-[#081012] px-1.5 py-0.5 text-[#9A9E9F]">
                    {perm.approvalType}
                  </span>
                  <span className="rounded border border-[#3F2A14] bg-[#1F150A] px-1.5 py-0.5 text-[#FBBF24]">
                    Sensitivity: {perm.sensitivity}
                  </span>
                </div>

                <p className="text-[11.5px] leading-relaxed text-[#C5CDCE]">{perm.description}</p>

                <div className="rounded-lg border border-[#162527] bg-[#070E10] p-2.5 text-[11px]">
                  <p className="font-medium text-[#9AC8C9]">Legitimate Uses:</p>
                  <p className="mt-0.5 text-[#9A9E9F]">{perm.legitimateUses.join(' · ')}</p>
                  <p className="mt-2 font-medium text-[#FBBF24]">Security Considerations:</p>
                  <p className="mt-0.5 text-[#9A9E9F]">{perm.securityConsiderations.join(' ')}</p>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-[#142325] pt-2 text-[10.5px] text-[#7D8587]">
                <span>Reviewed {perm.reviewedAt}</span>
                <a
                  href={perm.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#37E5DB] hover:underline"
                >
                  <span>Android Docs</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
