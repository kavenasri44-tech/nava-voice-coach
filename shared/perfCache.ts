// Edge-cache policy for the three public, read-only endpoints that were slow
// because every request re-ran schema setup plus D1 queries.
// Freshness contract: sitemap/RSS may lag a new episode by up to ~5 minutes
// at the edge (plus stale-while-revalidate); tracks lag at most ~1 minute.
export const PUBLIC_CACHE_POLICIES = {
  "/sitemap.xml": "public, max-age=300, s-maxage=300, stale-while-revalidate=600",
  "/api/radio/rss.xml": "public, max-age=300, s-maxage=300, stale-while-revalidate=600",
  "/api/radio/tracks": "public, max-age=60, s-maxage=60, stale-while-revalidate=120",
} as const;

export type PublicCachePath = keyof typeof PUBLIC_CACHE_POLICIES;

export function publicCacheControl(pathname: string): string | null {
  return (PUBLIC_CACHE_POLICIES as Record<string, string>)[pathname] ?? null;
}

export function isPublicCacheable(method: string, pathname: string): boolean {
  return method === "GET" && publicCacheControl(pathname) !== null;
}
