'use client';

import { useState } from 'react';
import { Cpu, Database, Lock, ShieldCheck } from 'lucide-react';
import { ENGINE_ARCHITECTURE_LAYERS } from '@/features/landing/content/landing-content';
import { cn } from '@/lib/utils';

const BADGE_COLORS: Record<string, string> = {
  'Deterministic Rules': 'border-[#1E3B3E] bg-[#0E2022] text-[#37E5DB]',
  'Contextual Heuristics': 'border-[#1F3A2F] bg-[#0D1F19] text-[#5EEAD4]',
  'Optional External Intel': 'border-[#3F3412] bg-[#211C0A] text-[#FDE047]',
  'Scoring & Output': 'border-[#1B3338] bg-[#0D1A1D] text-[#19C0BA]',
};

export function SecurityArchitectureDiagram() {
  const [selectedId, setSelectedId] = useState(ENGINE_ARCHITECTURE_LAYERS[0]!.id);
  const selected =
    ENGINE_ARCHITECTURE_LAYERS.find((n) => n.id === selectedId) ?? ENGINE_ARCHITECTURE_LAYERS[0]!;

  const topNode = ENGINE_ARCHITECTURE_LAYERS[0]!;
  const parallelEngines = ENGINE_ARCHITECTURE_LAYERS.slice(1, 4);
  const lowerNodes = ENGINE_ARCHITECTURE_LAYERS.slice(4);

  const renderNodeButton = (node: (typeof ENGINE_ARCHITECTURE_LAYERS)[number]) => {
    const active = node.id === selectedId;
    return (
      <button
        key={node.id}
        type="button"
        aria-pressed={active}
        onClick={() => setSelectedId(node.id)}
        className={cn(
          'w-full rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
          active
            ? 'border-[#19C0BA] bg-[#102426]'
            : 'border-[#1C292B] bg-[#0A1113] hover:border-[#244347]',
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="cs-mono-meta text-[10px] text-[#8A9496]">{node.layer}</span>
          <span
            className={cn(
              'rounded border px-1.5 py-0.5 text-[9.5px] font-medium',
              BADGE_COLORS[node.classification] ?? '',
            )}
          >
            {node.classification}
          </span>
        </div>
        <p className="mt-1 text-[13px] font-medium text-[#FBFBFB]">{node.title}</p>
      </button>
    );
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Architecture Diagram Flow */}
      <div className="space-y-2.5 lg:col-span-7">
        {renderNodeButton(topNode)}

        {/* Branch Connector */}
        <div className="flex justify-center" aria-hidden="true">
          <svg viewBox="0 0 320 28" className="h-7 w-full max-w-md">
            <path d="M160 0 V14 M48 14 H272 M48 14 V28 M160 14 V28 M272 14 V28" stroke="#19C0BA" strokeOpacity="0.55" strokeWidth="1.5" fill="none" />
          </svg>
        </div>

        {/* Parallel Specialized Engines */}
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
          {parallelEngines.map(renderNodeButton)}
        </div>

        {/* Converge Connector */}
        <div className="flex justify-center" aria-hidden="true">
          <svg viewBox="0 0 320 28" className="h-7 w-full max-w-md">
            <path d="M48 0 V14 M160 0 V14 M272 0 V14 M48 14 H272 M160 14 V28" stroke="#19C0BA" strokeOpacity="0.55" strokeWidth="1.5" fill="none" />
          </svg>
        </div>

        {/* Lower Aggregation & Scoring Stack */}
        <div className="space-y-2.5">
          {lowerNodes.map((node, idx) => (
            <div key={node.id} className="space-y-2.5">
              {renderNodeButton(node)}
              {idx < lowerNodes.length - 1 && (
                <div className="flex justify-center" aria-hidden="true">
                  <div className="h-3.5 w-px bg-[#1E3B3E]" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Expandable Node Technical Details */}
      <aside
        aria-label="Selected Engine Layer Specification"
        className="cs-card flex flex-col justify-between gap-4 p-5 lg:col-span-5"
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="cs-mono-meta text-[11px] text-[#19C0BA]">{selected.layer}</span>
            <span
              className={cn(
                'rounded border px-2 py-0.5 text-[10px] font-medium',
                BADGE_COLORS[selected.classification] ?? '',
              )}
            >
              {selected.classification}
            </span>
          </div>

          <h3 className="text-[17px] font-medium text-[#FBFBFB]">{selected.title}</h3>
          <p className="text-[13px] leading-relaxed text-[#B8C4C5]">{selected.summary}</p>

          <div className="space-y-2 border-t border-[#162426] pt-3">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#8A9496]">
              Verified Implementation Details
            </p>
            <ul className="space-y-2 text-[12px] text-[#C8D2D3]">
              {selected.technicalNotes.map((note) => (
                <li key={note} className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#19C0BA]" aria-hidden="true" />
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="space-y-2.5 border-t border-[#162426] pt-3">
          <p className="text-[10.5px] font-medium uppercase tracking-wider text-[#8A9496]">
            Core Capabilities
          </p>
          <div className="flex flex-wrap gap-1.5">
            {selected.sourceFiles.map((src) => (
              <span
                key={src}
                className="cs-mono-meta rounded border border-[#1C2E30] bg-[#070E10] px-2 py-1 text-[10.5px] text-[#37E5DB]"
              >
                {src}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1 text-[10.5px] text-[#8A9496]">
            <div className="flex items-center gap-1.5">
              <Cpu className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
              <span>Pure TS Rules</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
              <span>Zero Auto-Fetch</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
              <span>Opt-In Intel</span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
