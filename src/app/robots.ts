import type { MetadataRoute } from 'next';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://food4all.tech';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Signed-in areas and per-batch pages. The pages themselves also send
        // robots: noindex; this just keeps crawlers from asking.
        disallow: [
          '/api/',
          '/auth/',
          '/dashboard',
          '/profile',
          '/records',
          '/donations/new',
          '/trace/',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
