"use client";

import React from "react";

// Global cache map to persist across component remounts
const cache = new Map<string, { data: any; timestamp: number }>();

// TTL configuration: 10 minutes (caching is cleared automatically on mutations)
const CACHE_TTL = 10 * 60 * 1000;

// Override window.fetch IMMEDIATELY in module scope when the file is imported.
// Use Symbol.for to ensure we only override window.fetch once, even during dev hot-reloads.
if (typeof window !== "undefined" && !(window as any)[Symbol.for("fetch-cached")]) {
  const originalFetch = window.fetch;
  (window as any)[Symbol.for("original-fetch")] = originalFetch;
  (window as any)[Symbol.for("fetch-cached")] = true;

  window.fetch = async function (input: RequestInfo | URL, init?: RequestInit) {
    const url = typeof input === "string" ? input : (input instanceof URL ? input.href : input.url);
    
    // Determine request method
    let method = "GET";
    if (typeof input === "object" && !(input instanceof URL)) {
      method = (input as Request).method || "GET";
    }
    if (init && init.method) {
      method = init.method;
    }

    // Match local API requests (e.g., /api/jobs) and ignore auth routes, session checks, and debug tools
    const isLocalApi = (url.startsWith("/api/") || url.includes("/api/")) && 
                       !url.includes("/api/auth") && 
                       !url.includes("/api/users/sessions") &&
                       !url.includes("/api/debug-totp");

    // Bypass caching if it's not a local API request
    if (!isLocalApi) {
      return originalFetch.call(window, input, init);
    }

    const urlObj = new URL(url, window.location.origin);
    const pathname = urlObj.pathname;
    const cacheKey = urlObj.pathname + urlObj.search;

    // Invalidation logic for mutations (POST, PUT, PATCH, DELETE)
    if (method.toUpperCase() !== "GET") {
      // Clear cached items related to this API route
      for (const key of cache.keys()) {
        const cachedUrlObj = new URL(key, window.location.origin);
        const cachedPath = cachedUrlObj.pathname;

        // If the mutated pathname starts with the cached path, or vice versa, invalidate it
        // Example: PATCH /api/jobs/edit should invalidate /api/jobs
        if (pathname.startsWith(cachedPath) || cachedPath.startsWith(pathname)) {
          cache.delete(key);
        }
      }

      // Also invalidate dashboard stats since they depend on resource counts
      for (const key of cache.keys()) {
        const cachedUrlObj = new URL(key, window.location.origin);
        if (cachedUrlObj.pathname.startsWith("/api/stats")) {
          cache.delete(key);
        }
      }

      // Proceed with mutating request normally
      return originalFetch.call(window, input, init);
    }

    // GET Request: Check cache
    const cached = cache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      // Return cloned response from cache so the body can be read multiple times
      return new Response(JSON.stringify(cached.data), {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "X-Cache": "HIT",
        },
      });
    }

    // Fetch fresh data
    try {
      const response = await originalFetch.call(window, input, init);
      
      // Cache successful JSON responses
      if (response.ok) {
        const clone = response.clone();
        try {
          const data = await clone.json();
          cache.set(cacheKey, { data, timestamp: Date.now() });
        } catch (err) {
          // Response might not be JSON, skip caching
        }
      }

      return response;
    } catch (error) {
      // Fallback to expired cache if offline or network error occurs
      if (cached) {
        console.warn("Network fetch failed. Serving expired stale cache for:", cacheKey);
        return new Response(JSON.stringify(cached.data), {
          status: 200,
          headers: {
            "Content-Type": "application/json",
            "X-Cache": "STALE",
          },
        });
      }
      throw error;
    }
  };
}

export const FetchCacheProvider = ({ children }: { children: React.ReactNode }) => {
  return <>{children}</>;
};
