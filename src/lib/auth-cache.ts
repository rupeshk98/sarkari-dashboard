import { auth } from "./auth";
import { headers } from "next/headers";

interface CachedSession {
  session: any;
  expiresAt: number;
}

// Global session cache to persist across hot reloads in dev mode
const globalSessionCache = globalThis as unknown as {
  sessionCache: Map<string, CachedSession>;
};

if (!globalSessionCache.sessionCache) {
  globalSessionCache.sessionCache = new Map<string, CachedSession>();
}

const sessionCache = globalSessionCache.sessionCache;
const CACHE_TTL = 10000; // 10 seconds TTL to group concurrent dashboard lookups
const MAX_CACHE_SIZE = 1000; // Cap to prevent memory exhaustion

/**
 * Prunes expired entries and evicts oldest entries if the size limit is exceeded.
 */
const pruneCache = (now: number) => {
  const expiredKeys: string[] = [];

  // Pass 1: Identify all expired keys
  for (const [key, cached] of sessionCache.entries()) {
    if (cached.expiresAt <= now) {
      expiredKeys.push(key);
    }
  }

  // Delete expired entries
  for (const key of expiredKeys) {
    sessionCache.delete(key);
  }

  // Pass 2: If still above MAX_CACHE_SIZE, evict the oldest entries to free up 20% capacity
  if (sessionCache.size >= MAX_CACHE_SIZE) {
    const keysIterator = sessionCache.keys();
    const targetSize = Math.floor(MAX_CACHE_SIZE * 0.8);
    const overflowKeys: string[] = [];

    while (sessionCache.size - overflowKeys.length > targetSize) {
      const nextKey = keysIterator.next();
      if (nextKey.done) break;
      overflowKeys.push(nextKey.value);
    }

    for (const key of overflowKeys) {
      sessionCache.delete(key);
    }
  }
};

/**
 * Retrieves the authenticated session, caching the result in-memory for 10 seconds.
 * This prevents concurrent API requests from spamming database lookups for session verification.
 */
export const getSessionCached = async () => {
  try {
    const headersList = await headers();
    const cookieHeader = headersList.get("cookie") || "";

    if (!cookieHeader) {
      return null;
    }

    const now = Date.now();

    // Check size and prune if threshold is met before looking up/inserting
    if (sessionCache.size >= MAX_CACHE_SIZE) {
      pruneCache(now);
    }

    const cached = sessionCache.get(cookieHeader);

    if (cached && cached.expiresAt > now) {
      return cached.session;
    }

    const session = await auth.api.getSession({
      headers: headersList,
    });

    sessionCache.set(cookieHeader, {
      session,
      expiresAt: now + CACHE_TTL,
    });

    return session;
  } catch (error) {
    console.error("Error in getSessionCached:", error);
    // Fallback to direct call on error
    try {
      const headersList = await headers();
      return await auth.api.getSession({
        headers: headersList,
      });
    } catch {
      return null;
    }
  }
};
