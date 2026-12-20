import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

const SITE = 'https://salli-ala-nabi.vercel.app';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE}/download`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${SITE}/privacy`, changeFrequency: 'yearly', priority: 0.3 },
  ];
}
