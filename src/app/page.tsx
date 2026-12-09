import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { SITE_CONFIG } from '@/config/site';
import { getCurrentUser } from '@/core/auth/get-current-user';
import { LandingPage } from '@/features/landing/components/LandingPage';
import { FAQ_ITEMS } from '@/features/landing/content/faq';

const OAUTH_FORWARD_PARAMS = ['code', 'error', 'error_description', 'next'] as const;

const LANDING_TITLE = 'CyberSentinel — Cybersecurity Awareness & Intelligent Threat Detection';
const LANDING_DESCRIPTION =
  "Analyse suspicious messages, phishing attempts, deceptive URLs, digital arrest scams and application-related risks with CyberSentinel's explainable cybersecurity assessment platform.";

export const metadata: Metadata = {
  title: {
    absolute: LANDING_TITLE,
  },
  description: LANDING_DESCRIPTION,
  keywords: [
    'cybersecurity awareness platform',
    'phishing detection',
    'suspicious link checker',
    'digital arrest scam detection',
    'online scam awareness',
    'URL security analysis',
    'email security scanner',
    'SMS fraud detection',
    'application risk assessment',
    'cybersecurity risk assessment',
  ],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    url: SITE_CONFIG.url,
    siteName: SITE_CONFIG.name,
    title: LANDING_TITLE,
    description: LANDING_DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    title: LANDING_TITLE,
    description: LANDING_DESCRIPTION,
  },
};

function buildLandingStructuredData() {
  const baseUrl = SITE_CONFIG.url;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${baseUrl}/#website`,
        url: baseUrl,
        name: SITE_CONFIG.name,
        description: LANDING_DESCRIPTION,
      },
      {
        '@type': 'Organization',
        '@id': `${baseUrl}/#organization`,
        name: SITE_CONFIG.name,
        url: baseUrl,
        email: SITE_CONFIG.contact.supportEmail,
      },
      {
        '@type': 'WebApplication',
        '@id': `${baseUrl}/#webapp`,
        name: SITE_CONFIG.name,
        url: baseUrl,
        applicationCategory: 'SecurityApplication',
        operatingSystem: 'Web Browser',
        description: LANDING_DESCRIPTION,
        featureList: [
          'Phishing and credential solicitation detection',
          'Zero-fetch deceptive URL structural and Unicode homograph analysis',
          'Digital arrest authority impersonation detection',
          'Email header and reported authentication inspection',
          'SMS and messaging fraud assessment',
          'Application sideloading and permission risk indicators',
        ],
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: baseUrl,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Operations Dashboard',
            item: `${baseUrl}/dashboard`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: 'Unified Scanner',
            item: `${baseUrl}/scan`,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: FAQ_ITEMS.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
    ],
  };
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const hasOAuthParams =
    typeof params.code === 'string' ||
    typeof params.error === 'string' ||
    typeof params.error_description === 'string';

  if (hasOAuthParams) {
    const forward = new URLSearchParams();
    for (const key of OAUTH_FORWARD_PARAMS) {
      const value = params[key];
      if (typeof value === 'string' && value.length > 0) {
        forward.set(key, value);
      }
    }
    redirect(`/auth/callback?${forward.toString()}`);
  }

  const initialUser = await getCurrentUser().catch(() => null);
  const structuredData = JSON.stringify(buildLandingStructuredData()).replace(/</g, '\\u003c');

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: structuredData }}
      />
      <LandingPage initialUser={initialUser} />
    </>
  );
}
