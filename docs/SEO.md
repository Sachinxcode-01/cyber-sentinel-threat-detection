# Landing Page SEO, AEO & Structured Data (Phase 06.2)

## Metadata Configuration (`src/app/page.tsx`)

- **Title:** `CyberSentinel — Cybersecurity Awareness & Intelligent Threat Detection`
- **Description:** `Analyse suspicious messages, phishing attempts, deceptive URLs, digital arrest scams and application-related risks with CyberSentinel's explainable cybersecurity assessment platform.`
- **Canonical URL:** `/` (resolved against `SITE_CONFIG.url` via `metadataBase` in `src/app/layout.tsx`)
- **Open Graph & Twitter:** Configured with matching title, description, and existing social preview image routes (`opengraph-image.png`, `twitter-image.png`).

## Crawling & Sitemap

- `src/app/sitemap.ts` includes `/` (`priority: 1.0`, `changeFrequency: 'weekly'`) alongside `/dashboard`, `/scan/*`, `/awareness`, `/emergency`, `/intelligence`, `/legal/*`, `/privacy`, `/terms`, and `/contact`.
- `src/app/robots.ts` allows public routes and disallows `/api/`, `/thank-you`, `/profile`, `/history`, `/settings`, and `/auth/`.

## Schema.org Structured Data (`application/ld+json`)

Rendered in `src/app/page.tsx` using HTML-safe JSON serialization (`<` escaped as `\u003c`), matching visible landing content:

- `WebSite` (`CyberSentinel`)
- `Organization` (`CyberSentinel`, support email from `SITE_CONFIG.contact.supportEmail`)
- `WebApplication` (`SecurityApplication`, `Web Browser`, verified `featureList`)
- `BreadcrumbList` (`Home` -> `Operations Dashboard` -> `Unified Scanner`)
- `FAQPage` (generated directly from `FAQ_ITEMS` in `src/features/landing/content/faq.ts` with zero fabricated ratings, reviews, or pricing)
