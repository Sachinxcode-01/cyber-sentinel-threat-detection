import type { MetadataRoute } from 'next';
import { SITE_CONFIG } from '@/config/site';
import { LEGAL_DOCUMENTS } from '@/data/legal-compliance';

const STATIC_PUBLIC_ROUTES: Array<{
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
  priority: number;
}> = [
  { path: '/dashboard', changeFrequency: 'daily', priority: 1.0 },
  { path: '/scan', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/scan/url', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/scan/phishing', changeFrequency: 'weekly', priority: 0.85 },
  { path: '/scan/digital-arrest', changeFrequency: 'weekly', priority: 0.85 },
  { path: '/scan/application', changeFrequency: 'weekly', priority: 0.85 },
  { path: '/intelligence', changeFrequency: 'daily', priority: 0.8 },
  { path: '/awareness', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/emergency', changeFrequency: 'monthly', priority: 0.85 },
  { path: '/analytics', changeFrequency: 'weekly', priority: 0.6 },
  { path: '/assistant', changeFrequency: 'monthly', priority: 0.6 },
  { path: '/history', changeFrequency: 'monthly', priority: 0.5 },
  { path: '/settings', changeFrequency: 'monthly', priority: 0.4 },
  { path: '/contact', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/privacy', changeFrequency: 'monthly', priority: 0.5 },
  { path: '/terms', changeFrequency: 'monthly', priority: 0.5 },
  { path: '/legal', changeFrequency: 'monthly', priority: 0.6 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const legalRoutes = LEGAL_DOCUMENTS.map((doc) => ({
    path: `/legal/${doc.slug}`,
    changeFrequency: 'monthly' as const,
    priority: 0.45,
  }));

  return [...STATIC_PUBLIC_ROUTES, ...legalRoutes].map((route) => ({
    url: `${SITE_CONFIG.url}${route.path}`,
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
