'use client';

import { Fragment, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { BarChart3, Check, Copy, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ChartDatum {
  label: string;
  value: number;
}

const ALLOWED_EXTERNAL_HOSTS = new Set([
  'cybercrime.gov.in',
  'www.cybercrime.gov.in',
  'www.cert-in.org.in',
  'cert-in.org.in',
  'sancharsaathi.gov.in',
  'www.sancharsaathi.gov.in',
]);

function isSafeInternalHref(href: string): boolean {
  return href.startsWith('/') && !href.startsWith('//');
}

function isAllowedOfficialHref(href: string): boolean {
  try {
    const parsed = new URL(href);
    return parsed.protocol === 'https:' && ALLOWED_EXTERNAL_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function renderInlineNodes(text: string, keyPrefix: string): ReactNode[] {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g);
  return tokens.map((token, idx) => {
    const k = `${keyPrefix}-${idx}`;
    if (!token) return null;

    if (token.startsWith('`') && token.endsWith('`') && token.length >= 2) {
      return (
        <code
          key={k}
          className="rounded border border-[#1B2F32] bg-[#061012] px-1.5 py-0.5 font-mono text-[11px] text-[#37E5DB]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }

    if (token.startsWith('**') && token.endsWith('**') && token.length >= 4) {
      return (
        <strong key={k} className="font-semibold text-[#FBFBFB]">
          {token.slice(2, -2)}
        </strong>
      );
    }

    if (token.startsWith('*') && token.endsWith('*') && token.length >= 2) {
      return (
        <em key={k} className="italic text-[#D8E2E3]">
          {token.slice(1, -1)}
        </em>
      );
    }

    const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const label = linkMatch[1] ?? '';
      const href = (linkMatch[2] ?? '').trim();
      if (isSafeInternalHref(href)) {
        return (
          <Link key={k} href={href} className="font-medium text-[#37E5DB] underline-offset-2 hover:underline">
            {label}
          </Link>
        );
      }
      if (isAllowedOfficialHref(href)) {
        return (
          <a
            key={k}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 font-medium text-[#37E5DB] underline-offset-2 hover:underline"
          >
            <span>{label}</span>
            <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
          </a>
        );
      }
      return (
        <span key={k} className="font-mono text-[11px] text-[#9AC8C9]">
          {label} ({href})
        </span>
      );
    }

    // Highlight internal routes like /scan/url inline safely
    const routeParts = token.split(/(\/(?:scan(?:\/[a-z-]+)?|dashboard|emergency|awareness|intelligence|analytics|history|assistant|settings(?:\/[a-z-]+)?))/g);
    if (routeParts.length > 1) {
      return (
        <Fragment key={k}>
          {routeParts.map((part, pIdx) =>
            part.startsWith('/') ? (
              <Link
                key={`${k}-r-${pIdx}`}
                href={part}
                className="font-mono text-[11.5px] text-[#37E5DB] underline-offset-2 hover:underline"
              >
                {part}
              </Link>
            ) : (
              part
            ),
          )}
        </Fragment>
      );
    }

    return token;
  });
}

function parseChartItems(code: string): ChartDatum[] | null {
  try {
    const parsed = JSON.parse(code) as unknown;
    if (
      Array.isArray(parsed) &&
      parsed.every(
        (item) =>
          item &&
          typeof item === 'object' &&
          typeof (item as ChartDatum).label === 'string' &&
          typeof (item as ChartDatum).value === 'number',
      )
    ) {
      return (parsed as ChartDatum[]).slice(0, 8);
    }
  } catch {
    return null;
  }
  return null;
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const chartItems = language.toLowerCase() === 'chart' ? parseChartItems(code) : null;
  if (chartItems) {
    const maxVal = Math.max(1, ...chartItems.map((i) => Math.abs(i.value)));
    return (
      <div className="my-2 rounded-lg border border-[#1A2F32] bg-[#060E10] p-3">
        <div className="mb-2 flex items-center gap-1.5 text-[10.5px] font-medium text-[#37E5DB]">
          <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Telemetry Breakdown</span>
        </div>
        <div className="space-y-2">
          {chartItems.map((item) => {
            const pct = Math.min(100, Math.max(4, Math.round((Math.abs(item.value) / maxVal) * 100)));
            return (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-[#C5CDCE]">
                  <span>{item.label}</span>
                  <span className="font-mono text-[#37E5DB]">{item.value}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0D1A1D]">
                  <div
                    className="h-full rounded-full bg-linear-to-r from-[#19C0BA] to-[#37E5DB]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="my-2 overflow-hidden rounded-lg border border-[#1B2C2F] bg-[#050B0D]">
      <div className="flex items-center justify-between border-b border-[#142326] bg-[#091316] px-2.5 py-1 text-[10px] text-[#8A9496]">
        <span className="font-mono uppercase">{language || 'text'}</span>
        <button
          type="button"
          onClick={() => {
            if (typeof navigator !== 'undefined' && navigator.clipboard) {
              void navigator.clipboard.writeText(code);
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            }
          }}
          className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[10px] text-[#9A9E9F] hover:text-[#37E5DB]"
        >
          {copied ? <Check className="h-3 w-3 text-[#37E5DB]" /> : <Copy className="h-3 w-3" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-2.5 font-mono text-[11px] leading-relaxed text-[#D7E4E5]">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function parseTableCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|')) return false;
  const cells = parseTableCells(trimmed);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

export function MarkdownMessage({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? '';
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !(lines[i] ?? '').trim().startsWith('```')) {
        codeLines.push(lines[i] ?? '');
        i += 1;
      }
      i += 1;
      blocks.push(<CodeBlock key={`code-${i}`} language={lang} code={codeLines.join('\n')} />);
      continue;
    }

    // Markdown table
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1] ?? '')) {
      const headers = parseTableCells(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && (lines[i] ?? '').trim().includes('|')) {
        rows.push(parseTableCells(lines[i] ?? ''));
        i += 1;
      }
      blocks.push(
        <div key={`tbl-${i}`} className="my-2 overflow-x-auto rounded-lg border border-[#1B2C2F]">
          <table className="w-full border-collapse text-left text-[11.5px]">
            <thead className="bg-[#0A1416] text-[#37E5DB]">
              <tr>
                {headers.map((h, hIdx) => (
                  <th key={hIdx} className="border-b border-[#182A2D] px-2.5 py-1.5 font-medium">
                    {renderInlineNodes(h, `th-${i}-${hIdx}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#142224] bg-[#060D0F] text-[#D2DADB]">
              {rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {headers.map((_, cIdx) => (
                    <td key={cIdx} className="px-2.5 py-1.5 align-top">
                      {renderInlineNodes(row[cIdx] ?? '', `td-${i}-${rIdx}-${cIdx}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1]?.length ?? 3;
      const text = headingMatch[2] ?? '';
      const headingClass =
        level <= 2
          ? 'mt-2 mb-1 text-[13.5px] font-semibold text-[#FBFBFB]'
          : 'mt-1.5 mb-1 text-[12.5px] font-semibold text-[#37E5DB]';
      blocks.push(
        <p key={`h-${i}`} className={headingClass}>
          {renderInlineNodes(text, `h-${i}`)}
        </p>,
      );
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && (lines[i] ?? '').trim().startsWith('> ')) {
        quoteLines.push((lines[i] ?? '').trim().slice(2));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`bq-${i}`}
          className="my-1.5 border-l-2 border-[#19C0BA] bg-[#081315] py-1 pl-3 text-[12px] text-[#B8C4C5]"
        >
          {renderInlineNodes(quoteLines.join(' '), `bq-${i}`)}
        </blockquote>,
      );
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test((lines[i] ?? '').trim())) {
        items.push((lines[i] ?? '').trim().replace(/^[-*]\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="my-1.5 list-disc space-y-1 pl-4 text-[12.5px] leading-relaxed">
          {items.map((item, idx) => (
            <li key={idx} className="marker:text-[#19C0BA]">
              {renderInlineNodes(item, `ul-${i}-${idx}`)}
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test((lines[i] ?? '').trim())) {
        items.push((lines[i] ?? '').trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="my-1.5 list-decimal space-y-1 pl-4 text-[12.5px] leading-relaxed">
          {items.map((item, idx) => (
            <li key={idx} className="marker:text-[#19C0BA]">
              {renderInlineNodes(item, `ol-${i}-${idx}`)}
            </li>
          ))}
        </ol>,
      );
      continue;
    }

    // Paragraph
    const paraLines: string[] = [trimmed];
    i += 1;
    while (
      i < lines.length &&
      (lines[i] ?? '').trim() &&
      !(lines[i] ?? '').trim().startsWith('```') &&
      !(lines[i] ?? '').trim().startsWith('#') &&
      !/^[-*]\s+/.test((lines[i] ?? '').trim()) &&
      !/^\d+\.\s+/.test((lines[i] ?? '').trim()) &&
      !(lines[i] ?? '').trim().startsWith('> ')
    ) {
      paraLines.push((lines[i] ?? '').trim());
      i += 1;
    }

    blocks.push(
      <p key={`p-${i}`} className="text-[12.5px] leading-relaxed">
        {renderInlineNodes(paraLines.join(' '), `p-${i}`)}
      </p>,
    );
  }

  return <div className={cn('space-y-1.5 wrap-break-word', className)}>{blocks}</div>;
}
