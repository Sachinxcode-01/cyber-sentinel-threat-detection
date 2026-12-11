'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowRight, BarChart3, RefreshCw, ShieldAlert, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import gsap from 'gsap';
import { usePersonalAnalytics } from '../hooks/usePersonalAnalytics';

const RISK_COLORS: Record<string, string> = {
  critical: '#FCA5A5',
  high: '#F97316',
  suspicious: '#FDE68A',
  caution: '#86EFAC',
  low: '#6EE7B7',
};

const DATE_RANGES = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
  { value: 'all', label: 'All time' },
] as const;

export function PersonalAnalyticsWorkspace() {
  const { summary, loading, error, dateRange, setDateRange, refresh } = usePersonalAnalytics();
  const metricsRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Animate metrics entrance
  useEffect(() => {
    if (prefersReducedMotion || !metricsRef.current || !summary) return;
    const cards = metricsRef.current.querySelectorAll('[data-metric]');
    gsap.fromTo(
      cards,
      { opacity: 0, y: 12 },
      {
        opacity: 1,
        y: 0,
        duration: 0.35,
        stagger: { each: 0.07 },
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      },
    );
  }, [summary, prefersReducedMotion]);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-6">
      {/* Header */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="cs-title-page">Personal Threat Intelligence</h1>
          <p className="cs-subtitle-page mt-1">
            Analytics derived from your saved assessments. These metrics describe submitted assessments, not your complete cybersecurity posture.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex overflow-hidden rounded-lg border border-[#1C292B]">
            {DATE_RANGES.map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => setDateRange(r.value)}
                aria-pressed={dateRange === r.value}
                className={`px-2.5 py-1.5 text-[11.5px] font-medium transition-colors ${
                  dateRange === r.value
                    ? 'bg-[#132728] text-[#37E5DB]'
                    : 'bg-[#070E10] text-[#5A6468] hover:text-[#FBFBFB]'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            aria-label="Refresh analytics"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#1C292B] bg-[#070E10] text-[#9A9E9F] hover:text-[#FBFBFB] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-4 rounded-lg border border-[#4A1C20] bg-[#2B1215]/70 p-3 text-[12px] text-[#FCA5A5]">
          {error}
        </div>
      )}

      {/* Loading */}
      {loading && !summary && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg border border-[#1C292B] bg-[#0B1113]" />
          ))}
        </div>
      )}

      {/* Key metrics */}
      {summary && (
        <>
          <div ref={metricsRef} className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div data-metric className="cs-card p-4">
              <div className="mb-1 text-[11px] text-[#5A6468] uppercase tracking-wide">Total Assessments</div>
              <div className="text-[28px] font-bold text-[#FBFBFB]">{summary.totalScans}</div>
              <div className="mt-1 text-[11.5px] text-[#5A6468]">
                {summary.latestAssessmentAt
                  ? `Latest: ${new Date(summary.latestAssessmentAt).toLocaleDateString()}`
                  : 'No assessments yet'}
              </div>
            </div>

            <div data-metric className="cs-card p-4">
              <div className="mb-1 text-[11px] text-[#5A6468] uppercase tracking-wide">High Risk</div>
              <div className="text-[28px] font-bold text-[#F97316]">{summary.highRiskCount}</div>
              <div className="mt-1 text-[11.5px] text-[#5A6468]">
                Critical: <span className="text-[#FCA5A5]">{summary.criticalRiskCount}</span>
              </div>
            </div>

            <div data-metric className="cs-card p-4">
              <div className="mb-1 text-[11px] text-[#5A6468] uppercase tracking-wide">Avg. Heuristic Score</div>
              <div className={`text-[28px] font-bold ${
                summary.avgRiskScore === null ? 'text-[#5A6468]'
                : summary.avgRiskScore >= 70 ? 'text-[#FCA5A5]'
                : summary.avgRiskScore >= 40 ? 'text-[#FDE68A]'
                : 'text-[#6EE7B7]'
              }`}>
                {summary.avgRiskScore !== null ? summary.avgRiskScore : '—'}
                {summary.avgRiskScore !== null && <span className="text-[14px] text-[#5A6468]">/100</span>}
              </div>
              <div className="mt-1 text-[11px] text-[#5A6468]">Average of saved assessments only</div>
            </div>

            <div data-metric className="cs-card p-4">
              <div className="mb-1 text-[11px] text-[#5A6468] uppercase tracking-wide">Most Common Threat</div>
              <div className="mt-1 text-[13px] font-semibold text-[#FBFBFB] capitalize">
                {summary.mostCommonCategory ?? '—'}
              </div>
              <div className="mt-1 text-[11.5px] text-[#5A6468]">
                Bookmarked: {summary.bookmarkedCount}
              </div>
            </div>
          </div>

          {/* Charts row */}
          <div className="mb-6 grid gap-4 lg:grid-cols-2">
            {/* Activity chart */}
            <div className="cs-card p-4">
              <h2 className="mb-3 text-[13px] font-medium text-[#FBFBFB]">Assessment Activity</h2>
              {summary.scansByDay.length > 0 ? (
                <ResponsiveContainer width="100%" height={160}>
                  <AreaChart data={summary.scansByDay} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="activityGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#19C0BA" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#19C0BA" stopOpacity={0.03} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1C292B" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tick={{ fill: '#5A6468', fontSize: 10 }}
                      tickFormatter={(d: string) => d.slice(5)} // MM-DD
                      axisLine={false}
                      tickLine={false}
                      interval="preserveStartEnd"
                    />
                    <YAxis tick={{ fill: '#5A6468', fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{ background: '#0B1113', border: '1px solid #1C292B', borderRadius: 8, fontSize: 11 }}
                      labelStyle={{ color: '#FBFBFB' }}
                      itemStyle={{ color: '#37E5DB' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="count"
                      stroke="#19C0BA"
                      strokeWidth={1.5}
                      fill="url(#activityGradient)"
                      name="Assessments"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-40 items-center justify-center text-[12px] text-[#5A6468]">
                  Insufficient data for the selected period.
                </div>
              )}
            </div>

            {/* Risk distribution */}
            <div className="cs-card p-4">
              <h2 className="mb-3 text-[13px] font-medium text-[#FBFBFB]">Risk Distribution</h2>
              {summary.riskDistribution.length > 0 ? (
                <div className="flex items-center gap-6">
                  <ResponsiveContainer width={140} height={140}>
                    <PieChart>
                      <Pie
                        data={summary.riskDistribution}
                        dataKey="count"
                        nameKey="level"
                        cx="50%"
                        cy="50%"
                        innerRadius={42}
                        outerRadius={64}
                        strokeWidth={0}
                      >
                        {summary.riskDistribution.map((entry) => (
                          <Cell
                            key={entry.level}
                            fill={RISK_COLORS[entry.level] ?? '#5A6468'}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ background: '#0B1113', border: '1px solid #1C292B', borderRadius: 8, fontSize: 11 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex flex-col gap-1.5">
                    {summary.riskDistribution.map((entry) => (
                      <div key={entry.level} className="flex items-center gap-2 text-[11.5px]">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: RISK_COLORS[entry.level] ?? '#5A6468' }}
                        />
                        <span className="text-[#9A9E9F] capitalize">{entry.level}</span>
                        <span className="ml-auto font-medium text-[#FBFBFB]">{entry.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex h-40 items-center justify-center text-[12px] text-[#5A6468]">
                  No data for selected period.
                </div>
              )}
            </div>
          </div>

          {/* Category breakdown */}
          <div className="mb-6 cs-card p-4">
            <h2 className="mb-3 text-[13px] font-medium text-[#FBFBFB]">Threat Category Breakdown</h2>
            {summary.categoryDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height={140}>
                <BarChart
                  data={summary.categoryDistribution.slice(0, 8)}
                  margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
                  layout="vertical"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1C292B" horizontal={false} />
                  <XAxis type="number" tick={{ fill: '#5A6468', fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <YAxis
                    type="category"
                    dataKey="category"
                    tick={{ fill: '#9A9E9F', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    width={120}
                  />
                  <Tooltip
                    contentStyle={{ background: '#0B1113', border: '1px solid #1C292B', borderRadius: 8, fontSize: 11 }}
                    cursor={{ fill: '#1C292B' }}
                  />
                  <Bar dataKey="count" fill="#19C0BA" radius={[0, 4, 4, 0]} maxBarSize={16} name="Assessments" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-20 items-center justify-center text-[12px] text-[#5A6468]">
                No category data for selected period.
              </div>
            )}
          </div>

          {/* Disclaimer */}
          <p className="text-[11px] text-[#5A6468]">
            These analytics describe assessments you saved through CyberSentinel. They do not represent your complete cybersecurity posture, independent threat intelligence, or verified attack activity.
          </p>
        </>
      )}

      {/* Empty state */}
      {!loading && !error && summary?.totalScans === 0 && (
        <div className="cs-card flex flex-col items-center gap-4 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-[#1C292B] bg-[#0B1113]">
            <BarChart3 className="h-6 w-6 text-[#5A6468]" />
          </div>
          <div>
            <p className="text-[13.5px] font-medium text-[#E6EBEB]">No assessment data yet</p>
            <p className="mt-1 text-[12px] text-[#5A6468]">
              Analytics appear once you have saved assessments. Enable cloud history sync to get started.
            </p>
          </div>
          <Link
            href="/settings/privacy"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#132728] px-3.5 py-2 text-[12px] font-medium text-[#37E5DB] hover:bg-[#193537]"
          >
            <span>Privacy Settings</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}
