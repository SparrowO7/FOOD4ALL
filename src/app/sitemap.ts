import type { MetadataRoute } from 'next';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://food4all.tech';

// Only the routes a signed-out visitor can actually open. Donation and trace
// pages are left out: they are auth-gated or short-lived.
const ROUTES: Array<{ path: string; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']; priority: number }> = [
  { path: '/', changeFrequency: 'weekly', priority: 1 },
  { path: '/food-donation', changeFrequency: 'monthly', priority: 0.9 },
  { path: '/impact', changeFrequency: 'daily', priority: 0.8 },
  { path: '/donations', changeFrequency: 'hourly', priority: 0.7 },
  { path: '/passport-demo', changeFrequency: 'monthly', priority: 0.5 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return ROUTES.map(({ path, changeFrequency, priority }) => ({
    url: `${SITE_URL}${path}`,
    lastModified,
    changeFrequency,
    priority,
  }));
}
