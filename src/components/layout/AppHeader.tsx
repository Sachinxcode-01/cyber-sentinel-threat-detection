'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  Bell,
  Check,
  ChevronDown,
  LogIn,
  LogOut,
  Menu,
  Search,
  Shield,
  UserRound,
} from 'lucide-react';
import { CyberSentinelLogo } from '@/components/branding/CyberSentinelLogo';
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
import type {
  RegionFilter,
  ScanCategoryFilter,
  TimeRangeFilter,
} from '@/types/dashboard';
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
  const { user, signOut } = useSupabaseAuth();
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [searchError, setSearchError] = useState<string | null>(null);

  const userDisplayName =
    typeof user?.user_metadata?.full_name === 'string'
      ? user.user_metadata.full_name
      : typeof user?.user_metadata?.name === 'string'
        ? user.user_metadata.name
        : user?.email ?? 'Authenticated User';
  const userAvatarUrl =
    typeof user?.user_metadata?.avatar_url === 'string'
      ? user.user_metadata.avatar_url
      : typeof user?.user_metadata?.picture === 'string'
        ? user.user_metadata.picture
        : null;
  const authProvider =
    typeof user?.app_metadata?.provider === 'string' ? user.app_metadata.provider : 'email';

  const handleSignOut = async () => {
    await signOut();
    router.refresh();
  };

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
    <header className="sticky top-0 z-20 flex h-[60px] w-full items-center justify-between gap-2 border-b border-[#111B1D] bg-[#020607]/88 px-3 backdrop-blur-xs md:px-5 lg:px-6">
      {/* Left: Mobile trigger + Reference filter pill group */}
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-[#1C292B] bg-[#0B1113] text-[#9A9E9F] hover:text-[#FBFBFB] md:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2 md:hidden">
          <CyberSentinelLogo size={22} />
          <span className="text-[13px] font-medium text-[#FBFBFB]">CyberSentinel</span>
        </div>

        {/* Desktop filter pill bar mirroring reference header */}
        <div className="hidden flex-wrap items-center gap-2 lg:flex">
          {/* Workspace / Data Mode Selector */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Workspace and data mode"
                className="cs-pill-control flex h-[32px] items-center gap-1.5 px-2.5 text-[11.5px]"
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

          {/* Region Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Region filter"
                className="cs-pill-control flex h-[32px] items-center gap-1.5 px-2.5 text-[11.5px]"
              >
                <span className="text-[#8A9496]">Region:</span>
                <span className="font-medium text-[#ECEFEF]">{region}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#8A9496]" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel>Focus Region</DropdownMenuLabel>
              {REGIONS.map((item) => (
                <DropdownMenuItem key={item} onSelect={() => setRegion(item)}>
                  <span>{item}</span>
                  {region === item && <Check className="h-3.5 w-3.5 text-[#19C0BA]" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Time Range Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Time range filter"
                className="cs-pill-control flex h-[32px] items-center gap-1.5 px-2.5 text-[11.5px]"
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
                className="cs-pill-control flex h-[32px] items-center gap-1.5 px-2.5 text-[11.5px]"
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

      {/* Right: Mode Indicator + Search + Notifications + Guest */}
      <div className="flex items-center gap-2">
        {/* Live Session vs Illustrative Demo Mode Toggle */}
        <button
          type="button"
          onClick={() => setDataMode(dataMode === 'sample' ? 'live' : 'sample')}
          aria-label="Toggle between live session data and illustrative sample data"
          className={cn(
            'hidden h-[32px] items-center gap-1.5 rounded-[8px] border px-2.5 text-[11px] font-medium transition-colors sm:inline-flex',
            dataMode === 'sample'
              ? 'border-[#1E3B3E] bg-[#0B191B] text-[#19C0BA] hover:bg-[#102427]'
              : 'border-[#1C292B] bg-[#0B1113] text-[#E6EBEB] hover:text-[#37E5DB]',
          )}
        >
          <span
            className={cn(
              'h-1.5 w-1.5 rounded-full',
              dataMode === 'sample' ? 'bg-[#19C0BA]' : scans.length > 0 ? 'bg-[#37E5DB]' : 'bg-[#8A9496]',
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
            placeholder="Search by URL, text, ID..."
            aria-label="Search threats or jump to scanner"
            aria-invalid={Boolean(searchError)}
            aria-describedby={searchError ? 'header-search-error' : undefined}
            className={cn(
              'h-[32px] w-[170px] rounded-[8px] border bg-[#0A1113] pr-8 pl-3 text-[11.5px] text-[#FBFBFB] placeholder-[#8A9496] transition-colors focus:outline-none xl:w-[210px]',
              searchError ? 'border-[#EF4444]' : 'border-[#1A2628] focus:border-[#19C0BA]',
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
              className="cs-pill-control relative flex h-[32px] w-[32px] items-center justify-center text-[#9A9E9F] hover:text-[#FBFBFB]"
            >
              <Bell className="h-3.5 w-3.5" strokeWidth={1.7} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[275px] p-2.5">
            <DropdownMenuLabel className="px-0 pt-0">Session Alerts</DropdownMenuLabel>
            {scans.length === 0 ? (
              <p className="text-[11.5px] leading-relaxed text-[#9A9E9F]">
                No scans completed in this session yet. Submit suspicious text or URLs in the
                scanner to view live indicator alerts.
              </p>
            ) : (
              <div className="space-y-2">
                {scans.slice(0, 3).map((s) => (
                  <button
                    key={s.result.scanId}
                    type="button"
                    onClick={() => router.push('/scan')}
                    className="flex w-full items-center justify-between rounded-md border border-[#172628] bg-[#081012] px-2 py-1.5 text-left text-[11px] hover:border-[#19C0BA]"
                  >
                    <span className="truncate text-[#E6EBEB]">
                      {s.result.categories.join(', ')}
                    </span>
                    <span className="cs-mono-meta ml-2 shrink-0 text-[#37E5DB]">
                      {s.result.riskScore}/100
                    </span>
                  </button>
                ))}
              </div>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Account / Guest Profile Control */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={user ? `Account menu for ${userDisplayName}` : 'Guest access profile'}
              className="flex h-[32px] w-[32px] items-center justify-center overflow-hidden rounded-[8px] border border-[#1E3335] bg-[#0D1A1C] text-[#19C0BA] transition-colors hover:border-[#2B4E52]"
            >
              {userAvatarUrl ? (
                <Image
                  src={userAvatarUrl}
                  alt={userDisplayName}
                  width={32}
                  height={32}
                  unoptimized
                  className="h-full w-full object-cover"
                />
              ) : (
                <UserRound className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[245px] p-2.5">
            {user ? (
              <>
                <div className="flex items-center gap-2 pb-2">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-[6px] border border-[#1E3B3E] bg-[#102325] text-[#19C0BA]">
                    {userAvatarUrl ? (
                      <Image
                        src={userAvatarUrl}
                        alt={userDisplayName}
                        width={28}
                        height={28}
                        unoptimized
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Shield className="h-3.5 w-3.5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-medium text-[#FBFBFB]">
                      {userDisplayName}
                    </p>
                    <p className="truncate text-[10.5px] text-[#8A9496]">
                      Signed in via {authProvider === 'google' ? 'Google' : 'Email'}
                    </p>
                  </div>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => router.push('/history')}>
                  <span>Synced Scan History</span>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => router.push('/settings')}>
                  <span>Workspace Preferences</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void handleSignOut()}>
                  <span>Sign Out</span>
                  <LogOut className="h-3.5 w-3.5 text-[#9A9E9F]" />
                </DropdownMenuItem>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 pb-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#1E3B3E] bg-[#102325] text-[#19C0BA]">
                    <Shield className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <p className="text-[12px] font-medium text-[#FBFBFB]">Public Guest Mode</p>
                    <p className="text-[10.5px] text-[#8A9496]">No authentication required</p>
                  </div>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => router.push('/auth/login')}>
                  <span>Sign in with Google / Email</span>
                  <LogIn className="h-3.5 w-3.5 text-[#19C0BA]" />
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => router.push('/settings')}>
                  <span>Workspace Preferences</span>
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
