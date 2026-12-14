'use client';

import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowUpRight, CheckCircle2, ShieldAlert, Wrench } from 'lucide-react';
import { RiskBadge } from '@/components/risk/risk-badge';
import type {
  AssistantAssessmentCard,
  AssistantCitation,
  AssistantToolCallRecord,
} from '@/services/assistant/assistant.service';
import { cn } from '@/lib/utils';

interface ToolResultCardProps {
  toolCalls?: AssistantToolCallRecord[];
  assessmentCards?: AssistantAssessmentCard[];
  citations?: AssistantCitation[];
  reducedMotion?: boolean;
}

export function ToolResultCard({
  toolCalls,
  assessmentCards,
  citations,
  reducedMotion = false,
}: ToolResultCardProps) {
  const hasContent =
    (toolCalls && toolCalls.length > 0) ||
    (assessmentCards && assessmentCards.length > 0) ||
    (citations && citations.length > 0);

  if (!hasContent) return null;

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.22 }}
      className="mt-2.5 space-y-2"
    >
      {toolCalls && toolCalls.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {toolCalls.map((tool) => (
            <span
              key={tool.id}
              title={tool.summary}
              className="inline-flex items-center gap-1 rounded-md border border-[#1B3134] bg-[#081315] px-2 py-0.5 text-[10px] text-[#9CC7C8]"
            >
              <Wrench className="h-2.5 w-2.5 text-[#19C0BA]" aria-hidden="true" />
              <span className="font-mono">{tool.toolName}</span>
              <CheckCircle2 className="h-2.5 w-2.5 text-[#37E5DB]" aria-hidden="true" />
            </span>
          ))}
        </div>
      )}

      {assessmentCards?.map((card) => {
        const barColor =
          card.riskLevel === 'critical' || card.riskLevel === 'high'
            ? 'from-[#F97316] to-[#EF4444]'
            : card.riskLevel === 'caution' || card.riskLevel === 'suspicious'
              ? 'from-[#EAB308] to-[#F97316]'
              : 'from-[#19C0BA] to-[#37E5DB]';

        return (
          <div
            key={card.scanId}
            className="rounded-lg border border-[#1C3639] bg-[#061012] p-3 shadow-inner"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
                <span className="text-[11.5px] font-medium text-[#FBFBFB]">
                  Threat Assessment Card
                </span>
                <span className="font-mono text-[10px] text-[#7D8587]">{card.scanId}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-semibold text-[#FBFBFB]">
                  {card.riskScore}/100
                </span>
                <RiskBadge level={card.riskLevel} />
              </div>
            </div>

            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#0D1A1D]">
              <div
                className={cn('h-full rounded-full bg-linear-to-r', barColor)}
                style={{ width: `${Math.max(5, Math.min(100, card.riskScore))}%` }}
              />
            </div>

            {card.categories.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {card.categories.slice(0, 4).map((cat) => (
                  <span
                    key={cat}
                    className="rounded border border-[#1B2C2F] bg-[#0A1517] px-1.5 py-0.5 text-[10px] text-[#B8C4C5]"
                  >
                    {cat}
                  </span>
                ))}
                <span className="rounded border border-[#1B2C2F] bg-[#0A1517] px-1.5 py-0.5 text-[10px] text-[#8A9496]">
                  {card.findingsCount} indicator{card.findingsCount === 1 ? '' : 's'}
                </span>
              </div>
            )}

            {card.defangedUrls.length > 0 && (
              <div className="mt-2 space-y-0.5">
                {card.defangedUrls.slice(0, 2).map((u) => (
                  <p key={u} className="truncate font-mono text-[10px] text-[#9A9E9F]">
                    {u}
                  </p>
                ))}
              </div>
            )}

            <div className="mt-2.5 flex items-center justify-between border-t border-[#142325] pt-2">
              <span className="text-[10px] text-[#8A9496]">
                Heuristic assessment (no external fetch)
              </span>
              <Link
                href={card.targetRoute}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#37E5DB] hover:underline"
              >
                <span>Open Scanner</span>
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </div>
        );
      })}

      {citations && citations.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="text-[10px] font-medium text-[#7D8587] uppercase">Sources:</span>
          {citations.map((cit) =>
            cit.href && cit.href.startsWith('/') ? (
              <Link
                key={cit.id}
                href={cit.href}
                className="inline-flex items-center gap-1 rounded-full border border-[#1A3134] bg-[#091517] px-2 py-0.5 text-[10px] text-[#37E5DB] hover:border-[#19C0BA]"
              >
                <span>{cit.label}</span>
                <ArrowUpRight className="h-2.5 w-2.5" aria-hidden="true" />
              </Link>
            ) : (
              <span
                key={cit.id}
                className="rounded-full border border-[#1A3134] bg-[#091517] px-2 py-0.5 text-[10px] text-[#9AC8C9]"
              >
                {cit.label}
              </span>
            ),
          )}
        </div>
      )}
    </motion.div>
  );
}
