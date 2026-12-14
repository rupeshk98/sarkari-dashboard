import {
  clearHomepageCache,
  clearPostCache,
  clearCategoriesCache,
  clearStatesCache,
  clearEducationsCache,
  clearDesignationsCache,
  clearListingsCache,
  clearStateListingsCache,
  clearJobsApiCache,
  clearAdmitCardsApiCache,
  clearResultsApiCache,
  clearCategoriesAdminCache,
  clearStatesAdminCache,
  clearStatsAdminCache,
  clearAdmissionsApiCache,
  clearAnswerKeysApiCache,
  clearBlogsApiCache,
  clearDesignationsAdminCache,
  clearEducationsAdminCache,
  clearScholarshipsApiCache,
  clearSyllabusApiCache,
  clearUniversityUpdatesApiCache,
  clearYojanasApiCache,
  clearMediaApiCache,
  clearContactMessagesCache,
} from "@/lib/route-caches";
import { clearSettingsCache } from "@/lib/settings-db";

// ── Granular Backend Cache Flushers ─────────────────────────────

export const flushJobBackendCaches = (slug?: string) => {
  try { clearHomepageCache(); } catch {}
  try { clearPostCache(slug); } catch {}
  try { clearListingsCache(); } catch {}
  try { clearStateListingsCache(); } catch {}
  try { clearJobsApiCache(); } catch {}
  try { clearStatsAdminCache(); } catch {}
};

export const flushAdmitCardBackendCaches = (slug?: string) => {
  try { clearHomepageCache(); } catch {}
  try { clearPostCache(slug); } catch {}
  try { clearListingsCache(); } catch {}
  try { clearStateListingsCache(); } catch {}
  try { clearAdmitCardsApiCache(); } catch {}
  try { clearStatsAdminCache(); } catch {}
};

export const flushResultBackendCaches = (slug?: string) => {
  try { clearHomepageCache(); } catch {}
  try { clearPostCache(slug); } catch {}
  try { clearListingsCache(); } catch {}
  try { clearStateListingsCache(); } catch {}
  try { clearResultsApiCache(); } catch {}
  try { clearStatsAdminCache(); } catch {}
};

export const flushAnswerKeyBackendCaches = (slug?: string) => {
  try { clearHomepageCache(); } catch {}
  try { clearPostCache(slug); } catch {}
  try { clearListingsCache(); } catch {}
  try { clearStateListingsCache(); } catch {}
  try { clearAnswerKeysApiCache(); } catch {}
  try { clearStatsAdminCache(); } catch {}
};

export const flushSyllabusBackendCaches = (slug?: string) => {
  try { clearHomepageCache(); } catch {}
  try { clearPostCache(slug); } catch {}
  try { clearListingsCache(); } catch {}
  try { clearStateListingsCache(); } catch {}
  try { clearSyllabusApiCache(); } catch {}
  try { clearStatsAdminCache(); } catch {}
};

export const flushAdmissionBackendCaches = (slug?: string) => {
  try { clearHomepageCache(); } catch {}
  try { clearPostCache(slug); } catch {}
  try { clearListingsCache(); } catch {}
  try { clearStateListingsCache(); } catch {}
  try { clearAdmissionsApiCache(); } catch {}
  try { clearStatsAdminCache(); } catch {}
};

export const flushYojanaBackendCaches = (slug?: string) => {
  try { clearHomepageCache(); } catch {}
  try { clearPostCache(slug); } catch {}
  try { clearListingsCache(); } catch {}
  try { clearStateListingsCache(); } catch {}
  try { clearYojanasApiCache(); } catch {}
  try { clearStatsAdminCache(); } catch {}
};

export const flushScholarshipBackendCaches = (slug?: string) => {
  try { clearHomepageCache(); } catch {}
  try { clearPostCache(slug); } catch {}
  try { clearListingsCache(); } catch {}
  try { clearStateListingsCache(); } catch {}
  try { clearScholarshipsApiCache(); } catch {}
  try { clearStatsAdminCache(); } catch {}
};

export const flushUniversityUpdateBackendCaches = (slug?: string) => {
  try { clearHomepageCache(); } catch {}
  try { clearPostCache(slug); } catch {}
  try { clearListingsCache(); } catch {}
  try { clearStateListingsCache(); } catch {}
  try { clearUniversityUpdatesApiCache(); } catch {}
  try { clearStatsAdminCache(); } catch {}
};

export const flushBlogBackendCaches = (slug?: string) => {
  try { clearHomepageCache(); } catch {}
  try { clearPostCache(slug); } catch {}
  try { clearBlogsApiCache(); } catch {}
  try { clearStatsAdminCache(); } catch {}
};

export const flushTaxonomyBackendCaches = () => {
  try { clearCategoriesCache(); } catch {}
  try { clearStatesCache(); } catch {}
  try { clearEducationsCache(); } catch {}
  try { clearDesignationsCache(); } catch {}
  try { clearStateListingsCache(); } catch {}
  try { clearCategoriesAdminCache(); } catch {}
  try { clearStatesAdminCache(); } catch {}
  try { clearEducationsAdminCache(); } catch {}
  try { clearDesignationsAdminCache(); } catch {}
};

export const flushAllBackendCaches = () => {
  try { clearHomepageCache(); } catch {}
  try { clearPostCache(); } catch {}
  try { clearCategoriesCache(); } catch {}
  try { clearStatesCache(); } catch {}
  try { clearEducationsCache(); } catch {}
  try { clearDesignationsCache(); } catch {}
  try { clearListingsCache(); } catch {}
  try { clearStateListingsCache(); } catch {}
  try { clearSettingsCache(); } catch {}
  try { clearJobsApiCache(); } catch {}
  try { clearAdmitCardsApiCache(); } catch {}
  try { clearResultsApiCache(); } catch {}
  try { clearCategoriesAdminCache(); } catch {}
  try { clearStatesAdminCache(); } catch {}
  try { clearStatsAdminCache(); } catch {}
  try { clearAdmissionsApiCache(); } catch {}
  try { clearAnswerKeysApiCache(); } catch {}
  try { clearBlogsApiCache(); } catch {}
  try { clearDesignationsAdminCache(); } catch {}
  try { clearEducationsAdminCache(); } catch {}
  try { clearScholarshipsApiCache(); } catch {}
  try { clearSyllabusApiCache(); } catch {}
  try { clearUniversityUpdatesApiCache(); } catch {}
  try { clearYojanasApiCache(); } catch {}
  try { clearMediaApiCache(); } catch {}
  try { clearContactMessagesCache(); } catch {}
};

// ── Granular Frontend Cache Revalidation ────────────────────────

export type ResourceType =
  | "job"
  | "result"
  | "admit-card"
  | "answer-key"
  | "syllabus"
  | "admission"
  | "yojana"
  | "scholarship"
  | "university-update"
  | "blog"
  | "category"
  | "state"
  | "education"
  | "designation"
  | "settings"
  | "all";

export const revalidateFrontendResource = async (type: ResourceType, slug?: string): Promise<boolean> => {
  const secret = process.env.REVALIDATE_SECRET || "sarkari_cache_secret_2026";
  const isProd = process.env.NODE_ENV === "production";
  const prodDefaultUrl = "https://sarkari-frontend.jk429275.workers.dev";
  const devDefaultUrl = "http://localhost:3000";

  const candidateBases = [
    process.env.FRONTEND_URL,
    process.env.NEXT_PUBLIC_FRONTEND_URL,
    process.env.NEXT_PUBLIC_SITE_URL,
    isProd ? prodDefaultUrl : devDefaultUrl,
  ]
    .map((u) => (typeof u === "string" ? u.trim().replace(/\/$/, "") : ""))
    .filter((u) => {
      if (!u) return false;
      if (isProd && (u.includes("localhost") || u.includes("127.0.0.1"))) return false;
      return true;
    });

  if (!isProd) {
    candidateBases.push("http://localhost:3000", "http://127.0.0.1:3000");
  }

  const slugParam = slug ? `&slug=${encodeURIComponent(slug)}` : "";
  const uniqueUrls = Array.from(new Set(candidateBases)).map(
    (base) => `${base}/api/revalidate?secret=${encodeURIComponent(secret)}&type=${encodeURIComponent(type)}${slugParam}`
  );

  const promises = uniqueUrls.map(async (url) => {
    try {
      const res = await fetch(url, {
        method: "GET",
        cache: "no-store",
        headers: {
          "Accept": "application/json",
          "Cache-Control": "no-cache, no-store",
          "User-Agent": "SarkariDashboard-Revalidator/1.0",
        },
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data?.success) return true;
      } else {
        console.error(`[revalidateFrontendResource] HTTP ${res.status} for ${url}`);
      }
    } catch (err) {
      console.error(`[revalidateFrontendResource] Request failed for ${url}:`, err);
    }
    return false;
  });

  const results = await Promise.allSettled(promises);
  return results.some((r) => r.status === "fulfilled" && r.value === true);
};

export const revalidateFrontendAll = async (): Promise<boolean> => {
  return revalidateFrontendResource("all");
};
