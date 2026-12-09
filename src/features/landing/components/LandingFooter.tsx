'use client';

import Link from 'next/link';
import { PhoneCall } from 'lucide-react';
import { CyberSentinelLogo } from '@/components/branding/CyberSentinelLogo';
import { SITE_CONFIG } from '@/config/site';
import { useSupabaseAuth } from '@/providers/SupabaseAuthProvider';
import { useComplianceStore } from '@/stores/compliance-store';

export function LandingFooter() {
  const { user } = useSupabaseAuth();
  const reopenBanner = useComplianceStore((s) => s.reopenBanner);
  const currentYear = 2026;

  return (
    <footer
      aria-label="CyberSentinel Product Footer"
      className="border-t border-[#142225] bg-[#020506] px-4 pt-12 pb-10 text-[12px] text-[#9A9E9F] md:px-8"
    >
      <div className="mx-auto max-w-340">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-6">
          {/* Brand Column */}
          <div className="space-y-3 lg:col-span-2">
            <div className="flex items-center gap-2.5">
              <CyberSentinelLogo size={28} aria-hidden="true" />
              <div>
                <p className="text-[14px] font-medium text-[#FBFBFB]">{SITE_CONFIG.name}</p>
                <p className="cs-mono-meta text-[10px] tracking-wider text-[#19C0BA]">
                  {SITE_CONFIG.tagline}
                </p>
              </div>
            </div>
            <p className="max-w-sm text-[12px] leading-relaxed text-[#9A9E9F]">
              An independent Computer-Based Project (CBP) delivering explainable cybersecurity
              assessments, URL inspection, and digital-fraud awareness for everyday internet users.
            </p>
            <div className="inline-flex items-center gap-2 rounded-lg border border-[#3A2224] bg-[#160C0E] px-3 py-1.5 text-[11.5px] text-[#FCA5A5]">
              <PhoneCall className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                India Cyber Crime Helpline:{' '}
                <a href={`tel:${SITE_CONFIG.contact.emergencyHelpline}`} className="cs-mono-meta font-semibold text-[#FBFBFB] hover:underline">
                  {SITE_CONFIG.contact.emergencyHelpline}
                </a>
              </span>
            </div>
          </div>

          {/* Product */}
          <div>
            <h3 className="mb-3 text-[11.5px] font-medium uppercase tracking-wider text-[#E6EBEB]">
              Product
            </h3>
            <ul className="space-y-2">
              <li>
                <Link href="/dashboard" className="hover:text-[#37E5DB]">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link href="/scan" className="hover:text-[#37E5DB]">
                  Unified Scanner
                </Link>
              </li>
              <li>
                <Link href="/scan/phishing" className="hover:text-[#37E5DB]">
                  Phishing Detection
                </Link>
              </li>
              <li>
                <Link href="/scan/url" className="hover:text-[#37E5DB]">
                  URL Security
                </Link>
              </li>
              <li>
                <Link href="/scan/digital-arrest" className="hover:text-[#37E5DB]">
                  Digital Arrest Protection
                </Link>
              </li>
              <li>
                <Link href="/scan/application" className="hover:text-[#37E5DB]">
                  Application Risk Assessment
                </Link>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h3 className="mb-3 text-[11.5px] font-medium uppercase tracking-wider text-[#E6EBEB]">
              Resources
            </h3>
            <ul className="space-y-2">
              <li>
                <a href="#how-it-works" className="hover:text-[#37E5DB]">
                  How It Works
                </a>
              </li>
              <li>
                <Link href="/awareness" className="hover:text-[#37E5DB]">
                  Awareness Centre
                </Link>
              </li>
              <li>
                <a href="#methodology" className="hover:text-[#37E5DB]">
                  Methodology
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-[#37E5DB]">
                  FAQ
                </a>
              </li>
              <li>
                <Link href="/emergency" className="hover:text-[#37E5DB]">
                  Emergency Assistance
                </Link>
              </li>
            </ul>
          </div>

          {/* Account (Auth-aware) */}
          <div>
            <h3 className="mb-3 text-[11.5px] font-medium uppercase tracking-wider text-[#E6EBEB]">
              Account
            </h3>
            <ul className="space-y-2">
              {user ? (
                <>
                  <li>
                    <Link href="/profile" className="hover:text-[#37E5DB]">
                      Profile
                    </Link>
                  </li>
                  <li>
                    <Link href="/history" className="hover:text-[#37E5DB]">
                      Scan History
                    </Link>
                  </li>
                  <li>
                    <Link href="/settings" className="hover:text-[#37E5DB]">
                      Settings
                    </Link>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link href="/login" className="hover:text-[#37E5DB]">
                      Sign In
                    </Link>
                  </li>
                  <li>
                    <Link href="/register" className="hover:text-[#37E5DB]">
                      Create Account
                    </Link>
                  </li>
                  <li>
                    <Link href="/forgot-password" className="hover:text-[#37E5DB]">
                      Password Recovery
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          {/* Legal & Project */}
          <div>
            <h3 className="mb-3 text-[11.5px] font-medium uppercase tracking-wider text-[#E6EBEB]">
              Legal &amp; Project
            </h3>
            <ul className="space-y-2">
              <li>
                <Link href="/privacy" className="hover:text-[#37E5DB]">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#37E5DB]">
                  Terms of Use
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={reopenBanner}
                  className="text-left hover:text-[#37E5DB]"
                >
                  Cookie Preferences
                </button>
              </li>
              <li>
                <Link href="/legal/data-deletion" className="hover:text-[#37E5DB]">
                  Data Deletion Controls
                </Link>
              </li>
              <li>
                <a href="#about-project" className="hover:text-[#37E5DB]">
                  About CyberSentinel
                </a>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#37E5DB]">
                  Contact Desk
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal & Academic Disclaimer Bar */}
        <div className="mt-10 flex flex-col gap-3 border-t border-[#142225] pt-6 text-[11px] text-[#8A9496] lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <p>
              &copy; {currentYear} {SITE_CONFIG.name} ({SITE_CONFIG.repository}). Independent
              Academic Computer-Based Project (CBP) — Not an official government portal.
            </p>
            <p>
              Cybersecurity Assessment Disclaimer: Risk scores reflect deterministic heuristic
              indicators and optional consented threat-feed matches, not a guarantee of safety or
              statistical fraud probability.
            </p>
          </div>
          <p className="shrink-0">
            Operations UI inspired by{' '}
            <a
              href="https://dribbble.com/shots/27622883-Cyber-Defense-Dashboard-Design"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#9A9E9F] underline-offset-2 hover:text-[#37E5DB] hover:underline"
            >
              Juice Lab Cyber Defense Design
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
