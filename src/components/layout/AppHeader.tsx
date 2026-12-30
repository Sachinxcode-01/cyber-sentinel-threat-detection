'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, Check, ChevronDown, Command, Menu, Search, SlidersHorizontal } from 'lucide-react';
import { CyberSentinelLogo } from '@/components/branding/CyberSentinelLogo';
import { AccountMenu } from '@/components/navigation/account-menu';
import { GuestActions } from '@/components/navigation/guest-actions';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SCANNER_MAX_LENGTH, SCANNER_MIN_LENGTH } from '@/core/security/input-validation';
import { useSupabaseAuth } from '@/providers/SupabaseAuthProvider';
import { useSessionScanStore } from '@/stores/session-scan.store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import type { RegionFilter, ScanCategoryFilter, TimeRangeFilter } from '@/types/dashboard';
import { cn } from '@/lib/utils';

const REGIONS: RegionFilter[] = ['Global', 'Asia Pacific', 'India', 'North America', 'Europe'];
const TIME_RANGES: TimeRangeFilter[] = ['Last 24 Hours', 'Last 7 Days', 'Last 30 Days'];
const CATEGORIES: ScanCategoryFilter[] = [
  'All Categories',
  'Phishing',
  'Deceptive URLs',
  'Digital Arrest',
  'Malicious Apps',
];

interface AppHeaderProps {
  onOpenMobileNav: () => void;
}

export function AppHeader({ onOpenMobileNav }: AppHeaderProps) {
  const router = useRouter();
  const {
    dataMode,
    setDataMode,
    region,
    setRegion,
    timeRange,
    setTimeRange,
    category,
    setCategory,
    searchQuery,
    setSearchQuery,
  } = useWorkspaceStore();

  const scans = useSessionScanStore((s) => s.scans);
  const selectScan = useSessionScanStore((s) => s.selectScan);
  const { user, isLoading: authLoading, signOut } = useSupabaseAuth();
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [searchError, setSearchError] = useState<string | null>(null);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = localSearch.trim();
    if (trimmed.length < SCANNER_MIN_LENGTH) {
      setSearchError(`Enter at least ${SCANNER_MIN_LENGTH} characters.`);
      return;
    }
    if (trimmed.length > SCANNER_MAX_LENGTH) {
      setSearchError(`Input cannot exceed ${SCANNER_MAX_LENGTH} characters.`);
      return;
    }
    setSearchError(null);
    setSearchQuery(trimmed);
    router.push('/scan');
  };

  return (
    <header className="sticky top-0 z-20 flex h-15 w-full items-center justify-between gap-2 border-b border-[#111B1D] bg-[#020607]/88 px-3 backdrop-blur-xs md:px-5 lg:px-6">
      {/* Left: Mobile trigger + Reference filter pill group */}
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#1C292B] bg-[#0B1113] text-[#9A9E9F] hover:text-[#FBFBFB] md:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2 md:hidden">
          <CyberSentinelLogo size={22} />
          <span className="text-[13px] font-medium text-[#FBFBFB]">CyberSentinel</span>
        </div>

        {/* Desktop filter pill bar mirroring reference header (shown from xl to prevent 1024px wrap) */}
        <div className="hidden flex-nowrap items-center gap-1.5 xl:flex">
          {/* Workspace / Data Mode Selector */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Workspace and data mode"
                className="cs-pill-control flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap px-2 text-[11px]"
              >
                <span className="text-[#8A9496]">Workspace:</span>
                <span className="font-medium text-[#ECEFEF]">CyberSentinel</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#8A9496]" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel>Dashboard Data Mode</DropdownMenuLabel>
              <DropdownMenuItem onSelect={() => setDataMode('live')}>
                <span>Live Session (In-Memory)</span>
                {dataMode !== 'sample' && <Check className="h-3.5 w-3.5 text-[#19C0BA]" />}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setDataMode('sample')}>
                <span>Sample Data (Demo Mode)</span>
                {dataMode === 'sample' && <Check className="h-3.5 w-3.5 text-[#19C0BA]" />}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled>
                <span>Session resets on page refresh</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Region Filter (Sample Mode only — local scans never infer attacker geography) */}
          {dataMode === 'sample' ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Sample region filter"
                  className="cs-pill-control flex h-8 items-center gap-1.5 px-2.5 text-[11.5px]"
                >
                  <span className="text-[#8A9496]">Sample Region:</span>
                  <span className="font-medium text-[#ECEFEF]">{region}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-[#8A9496]" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuLabel>Illustrative Sample Scaling</DropdownMenuLabel>
                {REGIONS.map((item) => (
                  <DropdownMenuItem key={item} onSelect={() => setRegion(item)}>
                    <span>{item}</span>
                    {region === item && <Check className="h-3.5 w-3.5 text-[#19C0BA]" />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <span
              title="Local session assessments do not infer or filter by attacker geography"
              className="hidden h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#182628] bg-[#081012] px-2 text-[11px] text-[#8A9496] 2xl:inline-flex"
            >
              <span>Scope:</span>
              <span className="font-medium text-[#C5CDCE]">Local Session</span>
            </span>
          )}

          {/* Time Range Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Time range filter"
                className="cs-pill-control flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap px-2 text-[11px]"
              >
                <span className="text-[#8A9496]">Time Range:</span>
                <span className="font-medium text-[#ECEFEF]">{timeRange}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#8A9496]" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel>Display Window</DropdownMenuLabel>
              {TIME_RANGES.map((item) => (
                <DropdownMenuItem key={item} onSelect={() => setTimeRange(item)}>
                  <span>{item}</span>
                  {timeRange === item && <Check className="h-3.5 w-3.5 text-[#19C0BA]" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Threat Category Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Threat category filter"
                className="cs-pill-control flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap px-2 text-[11px]"
              >
                <span className="text-[#8A9496]">Threat:</span>
                <span className="font-medium text-[#ECEFEF]">{category}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#8A9496]" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel>Scam & Threat Category</DropdownMenuLabel>
              {CATEGORIES.map((item) => (
                <DropdownMenuItem key={item} onSelect={() => setCategory(item)}>
                  <span>{item}</span>
                  {category === item && <Check className="h-3.5 w-3.5 text-[#19C0BA]" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Right: Mode Indicator + Mobile Filters + Search + Notifications + Guest */}
      <div className="flex shrink-0 items-center gap-1.5">
        {/* Compact Filter & Mode Menu for Mobile/Tablet/Small Laptop (< xl) */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Workspace filters and mode"
              title="Workspace filters and mode"
              className="cs-pill-control flex h-8 w-8 items-center justify-center text-[#E6EBEB] xl:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel>Data Mode</DropdownMenuLabel>
            <DropdownMenuItem onSelect={() => setDataMode('live')}>
              <span>Live Session (In-Memory)</span>
              {dataMode !== 'sample' && <Check className="h-3.5 w-3.5 text-[#19C0BA]" />}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setDataMode('sample')}>
              <span>Sample Data (Demo Mode)</span>
              {dataMode === 'sample' && <Check className="h-3.5 w-3.5 text-[#19C0BA]" />}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Time Range</DropdownMenuLabel>
            {TIME_RANGES.map((item) => (
              <DropdownMenuItem key={`mob-tr-${item}`} onSelect={() => setTimeRange(item)}>
                <span>{item}</span>
                {timeRange === item && <Check className="h-3.5 w-3.5 text-[#19C0BA]" />}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Category</DropdownMenuLabel>
            {CATEGORIES.map((item) => (
              <DropdownMenuItem key={`mob-cat-${item}`} onSelect={() => setCategory(item)}>
                <span>{item}</span>
                {category === item && <Check className="h-3.5 w-3.5 text-[#19C0BA]" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Live Session vs Illustrative Demo Mode Toggle */}
        <button
          type="button"
          onClick={() => setDataMode(dataMode === 'sample' ? 'live' : 'sample')}
          aria-label="Toggle between live session data and illustrative sample data"
          className={cn(
            'hidden h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 text-[11px] font-medium transition-colors sm:inline-flex',
            dataMode === 'sample'
              ? 'border-[#1E3B3E] bg-[#0B191B] text-[#19C0BA] hover:bg-[#102427]'
              : 'border-[#1C292B] bg-[#0B1113] text-[#E6EBEB] hover:text-[#37E5DB]',
          )}
        >
          <span
            className={cn(
              'h-1.5 w-1.5 rounded-full',
              dataMode === 'sample'
                ? 'bg-[#19C0BA]'
                : scans.length > 0
                  ? 'bg-[#37E5DB]'
                  : 'bg-[#8A9496]',
            )}
          />
          <span>
            {dataMode === 'sample'
              ? 'Sample Data'
              : scans.length > 0
                ? `Live (${scans.length})`
                : 'Live Session'}
          </span>
        </button>

        {/* Command Palette Quick Jump */}
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('cs:open-command-palette'))}
          aria-label="Open command palette"
          title="Quick jump (Ctrl+K)"
          className="cs-pill-control hidden h-8 shrink-0 items-center gap-1.5 whitespace-nowrap px-2 text-[11px] text-[#9A9E9F] hover:text-[#37E5DB] md:inline-flex"
        >
          <Command className="h-3 w-3 text-[#19C0BA]" aria-hidden="true" />
          <span className="cs-mono-meta text-[10px]">Ctrl+K</span>
        </button>

        {/* Search Field */}
        <form onSubmit={handleSearchSubmit} noValidate className="relative hidden sm:block">
          <input
            type="search"
            maxLength={SCANNER_MAX_LENGTH}
            value={localSearch}
            onChange={(e) => {
              setLocalSearch(e.target.value);
              if (searchError) setSearchError(null);
            }}
            placeholder="Search URL, text, ID..."
            aria-label="Search threats or jump to scanner"
            aria-invalid={Boolean(searchError)}
            aria-describedby={searchError ? 'header-search-error' : undefined}
            className={cn(
              'cs-header-search h-8 w-36 rounded-lg border bg-[#0A1113] pr-8 pl-2.5 text-[11px] text-[#FBFBFB] transition-colors focus:outline-none xl:w-44',
              searchError && 'cs-input-error',
            )}
          />
          <button
            type="submit"
            aria-label="Submit search"
            className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#8A9496] hover:text-[#19C0BA]"
          >
            <Search className="h-3.5 w-3.5" />
          </button>
          {searchError && (
            <p
              id="header-search-error"
              role="alert"
              className="absolute top-full right-0 mt-1 rounded border border-[#4A1C20] bg-[#1D0D0F] px-2 py-0.5 text-[10.5px] whitespace-nowrap text-[#FCA5A5] shadow-md"
            >
              {searchError}
            </p>
          )}
        </form>

        {/* Notifications (Phase 01 status popover) */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Notifications"
              className="cs-pill-control relative flex h-8 w-8 items-center justify-center text-[#9A9E9F] hover:text-[#FBFBFB]"
            >
              <Bell className="h-3.5 w-3.5" strokeWidth={1.7} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-68.75 p-2.5">
            <DropdownMenuLabel className="px-0 pt-0">Session Alerts</DropdownMenuLabel>
            {scans.length === 0 ? (
              <p className="text-[11.5px] leading-relaxed text-[#9A9E9F]">
                No scans completed in this session yet. Submit suspicious text or URLs in the
                scanner to view live indicator alerts.
              </p>
            ) : (
              <div className="space-y-2">
                {scans.slice(0, 3).map((s) => {
                  const r = s.result;
                  const targetHref = r.categories.includes('digital-arrest')
                    ? '/scan/digital-arrest'
                    : r.inputType === 'apk'
                      ? '/scan/application'
                      : r.channel === 'email'
                        ? '/scan/email'
                        : r.channel === 'sms'
                          ? '/scan/sms'
                          : r.channel === 'whatsapp'
                            ? '/scan/whatsapp'
                            : r.inputType === 'url'
                              ? '/scan/url'
                              : '/scan';
                  return (
                    <button
                      key={r.scanId}
                      type="button"
                      onClick={() => {
                        selectScan(r.scanId);
                        router.push(targetHref);
                      }}
                      className="flex w-full items-center justify-between rounded-md border border-[#172628] bg-[#081012] px-2 py-1.5 text-left text-[11px] hover:border-[#19C0BA]"
                    >
                      <span className="truncate text-[#E6EBEB]">{r.categories.join(', ')}</span>
                      <span className="cs-mono-meta ml-2 shrink-0 text-[#37E5DB]">
                        {r.riskScore}/100
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Account / Guest Profile Control */}
        {authLoading ? (
          <div
            aria-hidden="true"
            className="h-8 w-20.5 animate-pulse rounded-lg border border-[#1C292B] bg-[#0B1113]"
          />
        ) : user ? (
          <AccountMenu user={user} onClientSignOut={signOut} />
        ) : (
          <GuestActions />
        )}
      </div>
    </header>
  );
}
