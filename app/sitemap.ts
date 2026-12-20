import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

const SITE = 'https://salli-ala-nabi.vercel.app';
const BUILD_DATE = new Date();

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE}/`, lastModified: BUILD_DATE, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE}/download`, lastModified: BUILD_DATE, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${SITE}/privacy`, lastModified: BUILD_DATE, changeFrequency: 'yearly', priority: 0.3 },
  ];
}
