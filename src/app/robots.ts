import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/shop', '/services', '/academy', '/buzzing-safari', '/about', '/partners', '/contact'],
        disallow: ['/ops/', '/farm-hand/', '/account/', '/partner/', '/api/', '/auth/', '/login', '/signup'],
      },
    ],
    sitemap: 'https://kisahomi.com/sitemap.xml',
    host: 'https://kisahomi.com',
  };
}
