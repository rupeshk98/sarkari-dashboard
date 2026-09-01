import { clearHomepageCache } from "@/app/api/public/homepage/route";
import { clearPostCache } from "@/app/api/public/posts/[slug]/route";
import { clearCategoriesCache } from "@/app/api/public/categories/route";
import { clearStatesCache } from "@/app/api/public/states/route";
import { clearEducationsCache } from "@/app/api/public/educations/route";
import { clearDesignationsCache } from "@/app/api/public/designations/route";
import { clearListingsCache } from "@/app/api/public/listings/route";
import { clearStateListingsCache } from "@/app/api/public/state-listings/route";
import { clearSettingsCache } from "@/lib/settings-db";
import { clearJobsApiCache } from "@/app/api/jobs/route";
import { clearAdmitCardsApiCache } from "@/app/api/admit-cards/route";
import { clearResultsApiCache } from "@/app/api/results/route";
import { clearCategoriesAdminCache } from "@/app/api/categories/route";
import { clearStatesAdminCache } from "@/app/api/states/route";
import { clearStatsAdminCache } from "@/app/api/stats/route";
import { clearAdmissionsApiCache } from "@/app/api/admissions/route";
import { clearAnswerKeysApiCache } from "@/app/api/answer-keys/route";
import { clearBlogsApiCache } from "@/app/api/blogs/route";
import { clearDesignationsAdminCache } from "@/app/api/designations/route";
import { clearEducationsAdminCache } from "@/app/api/educations/route";
import { clearScholarshipsApiCache } from "@/app/api/scholarships/route";
import { clearSyllabusApiCache } from "@/app/api/syllabus/route";
import { clearUniversityUpdatesApiCache } from "@/app/api/university-updates/route";
import { clearYojanasApiCache } from "@/app/api/yojanas/route";
import { clearMediaApiCache } from "@/app/api/media/route";
import { clearContactMessagesCache } from "@/app/api/contact-messages/route";

// ── Granular Backend Cache Flushers ─────────────────────────────

export function flushJobBackendCaches(slug?: string) {
  try { clearHomepageCache(); } catch {}
  try { clearPostCache(slug); } catch {}
  try { clearListingsCache(); } catch {}
  try { clearStateListingsCache(); } catch {}
  try { clearJobsApiCache(); } catch {}
  try { clearStatsAdminCache(); } catch {}
}

export function flushAdmitCardBackendCaches(slug?: string) {
  try { clearHomepageCache(); } catch {}
  try { clearPostCache(slug); } catch {}
  try { clearListingsCache(); } catch {}
  try { clearStateListingsCache(); } catch {}
  try { clearAdmitCardsApiCache(); } catch {}
  try { clearStatsAdminCache(); } catch {}
}

export function flushResultBackendCaches(slug?: string) {
  try { clearHomepageCache(); } catch {}
  try { clearPostCache(slug); } catch {}
  try { clearListingsCache(); } catch {}
  try { clearStateListingsCache(); } catch {}
  try { clearResultsApiCache(); } catch {}
  try { clearStatsAdminCache(); } catch {}
}

export function flushAnswerKeyBackendCaches(slug?: string) {
  try { clearHomepageCache(); } catch {}
  try { clearPostCache(slug); } catch {}
  try { clearListingsCache(); } catch {}
  try { clearStateListingsCache(); } catch {}
  try { clearAnswerKeysApiCache(); } catch {}
  try { clearStatsAdminCache(); } catch {}
}

export function flushSyllabusBackendCaches(slug?: string) {
  try { clearHomepageCache(); } catch {}
  try { clearPostCache(slug); } catch {}
  try { clearListingsCache(); } catch {}
  try { clearStateListingsCache(); } catch {}
  try { clearSyllabusApiCache(); } catch {}
  try { clearStatsAdminCache(); } catch {}
}

export function flushAdmissionBackendCaches(slug?: string) {
  try { clearHomepageCache(); } catch {}
  try { clearPostCache(slug); } catch {}
  try { clearListingsCache(); } catch {}
  try { clearStateListingsCache(); } catch {}
  try { clearAdmissionsApiCache(); } catch {}
  try { clearStatsAdminCache(); } catch {}
}

export function flushYojanaBackendCaches(slug?: string) {
  try { clearHomepageCache(); } catch {}
  try { clearPostCache(slug); } catch {}
  try { clearListingsCache(); } catch {}
  try { clearStateListingsCache(); } catch {}
  try { clearYojanasApiCache(); } catch {}
  try { clearStatsAdminCache(); } catch {}
}

export function flushScholarshipBackendCaches(slug?: string) {
  try { clearHomepageCache(); } catch {}
  try { clearPostCache(slug); } catch {}
  try { clearListingsCache(); } catch {}
  try { clearStateListingsCache(); } catch {}
  try { clearScholarshipsApiCache(); } catch {}
  try { clearStatsAdminCache(); } catch {}
}

export function flushUniversityUpdateBackendCaches(slug?: string) {
  try { clearHomepageCache(); } catch {}
  try { clearPostCache(slug); } catch {}
  try { clearListingsCache(); } catch {}
  try { clearStateListingsCache(); } catch {}
  try { clearUniversityUpdatesApiCache(); } catch {}
  try { clearStatsAdminCache(); } catch {}
}

export function flushBlogBackendCaches(slug?: string) {
  try { clearHomepageCache(); } catch {}
  try { clearPostCache(slug); } catch {}
  try { clearBlogsApiCache(); } catch {}
  try { clearStatsAdminCache(); } catch {}
}

export function flushTaxonomyBackendCaches() {
  try { clearCategoriesCache(); } catch {}
  try { clearStatesCache(); } catch {}
  try { clearEducationsCache(); } catch {}
  try { clearDesignationsCache(); } catch {}
  try { clearStateListingsCache(); } catch {}
  try { clearCategoriesAdminCache(); } catch {}
  try { clearStatesAdminCache(); } catch {}
  try { clearEducationsAdminCache(); } catch {}
  try { clearDesignationsAdminCache(); } catch {}
}

export function flushAllBackendCaches() {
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
}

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

export async function revalidateFrontendResource(type: ResourceType, slug?: string): Promise<boolean> {
  const secret = process.env.REVALIDATE_SECRET || "sarkari_cache_secret_2026";

  const frontendUrl = process.env.FRONTEND_URL || process.env.NEXT_PUBLIC_FRONTEND_URL || "https://www.fastsarkarialert.com";
  const slugParam = slug ? `&slug=${encodeURIComponent(slug)}` : "";
  const targets = [
    `${frontendUrl.replace(/\/$/, "")}/api/revalidate?secret=${secret}&type=${type}${slugParam}`,
    `https://www.fastsarkarialert.com/api/revalidate?secret=${secret}&type=${type}${slugParam}`,
    `https://fastsarkarialert.com/api/revalidate?secret=${secret}&type=${type}${slugParam}`,
    `http://localhost:3000/api/revalidate?secret=${secret}&type=${type}${slugParam}`,
    `http://127.0.0.1:3000/api/revalidate?secret=${secret}&type=${type}${slugParam}`,
  ];

  const uniqueUrls = Array.from(new Set(targets));

  const promises = uniqueUrls.map(async (url) => {
    try {
      const res = await fetch(url, {
        method: "GET",
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data.success) return true;
      }
    } catch {}
    return false;
  });

  const results = await Promise.allSettled(promises);
  return results.some((r) => r.status === "fulfilled" && r.value === true);
}

export async function revalidateFrontendAll(): Promise<boolean> {
  return revalidateFrontendResource("all");
}
