/**
 * Centralized route cache registry so Next.js 16 App Router route.ts files
 * do not export non-HTTP helper functions (which fails Next.js typegen/build).
 */

type CacheEntry<T = any> = { data: T; timestamp: number };

const g = globalThis as any;
if (!g.__sarkari_routeCacheMaps) {
  g.__sarkari_routeCacheMaps = new Map<string, Map<string, any>>();
}
const routeCacheMaps: Map<string, Map<string, any>> = g.__sarkari_routeCacheMaps;

export const getRouteCache = <T = CacheEntry>(name: string): Map<string, T> => {
  let map = routeCacheMaps.get(name);
  if (!map) {
    map = new Map<string, T>();
    routeCacheMaps.set(name, map);
  }
  return map;
};

export const clearHomepageCache = () => {
  g.__sarkari_homepageCache = null;
  g.__sarkari_homepageCacheTime = 0;
};

export const clearPostCache = (slug?: string) => {
  if (g.__sarkari_postCache) {
    if (slug) g.__sarkari_postCache.delete(slug);
    else g.__sarkari_postCache.clear();
  }
  if (g.__sarkari_notFoundCache) {
    if (slug) g.__sarkari_notFoundCache.delete(slug);
    else g.__sarkari_notFoundCache.clear();
  }
};

export const clearCategoriesCache = () => {
  g.__sarkari_categoriesCache = null;
  g.__sarkari_categoriesCacheTime = 0;
};

export const clearStatesCache = () => {
  g.__sarkari_statesCache = null;
  g.__sarkari_statesCacheTime = 0;
};

export const clearEducationsCache = () => {
  g.__sarkari_educationsCache = null;
  g.__sarkari_educationsCacheTime = 0;
};

export const clearDesignationsCache = () => {
  g.__sarkari_designationsCache = null;
  g.__sarkari_designationsCacheTime = 0;
};

export const clearListingsCache = () => {
  if (g.__sarkari_listingsCache) {
    g.__sarkari_listingsCache.clear();
  }
};

export const clearStateListingsCache = (stateSlug?: string) => {
  if (!g.__sarkari_stateListingsCache) return;
  if (stateSlug) {
    const prefix = stateSlug.toLowerCase();
    for (const key of Array.from(g.__sarkari_stateListingsCache.keys() as string[])) {
      if (key.startsWith(prefix)) {
        g.__sarkari_stateListingsCache.delete(key);
      }
    }
  } else {
    g.__sarkari_stateListingsCache.clear();
  }
};

export const clearJobsApiCache = () => getRouteCache("jobs").clear();
export const clearAdmitCardsApiCache = () => getRouteCache("admit-cards").clear();
export const clearResultsApiCache = () => getRouteCache("results").clear();
export const clearAdmissionsApiCache = () => getRouteCache("admissions").clear();
export const clearAnswerKeysApiCache = () => getRouteCache("answer-keys").clear();
export const clearScholarshipsApiCache = () => getRouteCache("scholarships").clear();
export const clearSyllabusApiCache = () => getRouteCache("syllabus").clear();
export const clearUniversityUpdatesApiCache = () => getRouteCache("university-updates").clear();
export const clearYojanasApiCache = () => getRouteCache("yojanas").clear();

export const clearBlogsApiCache = (slug?: string) => {
  const cache = getRouteCache("blogs");
  if (slug) {
    cache.delete(`slug_${slug.toLowerCase()}`);
  } else {
    cache.clear();
  }
};

export const clearCategoriesAdminCache = () => getRouteCache("categories-admin").clear();
export const clearStatesAdminCache = () => getRouteCache("states-admin").clear();
export const clearStatsAdminCache = () => getRouteCache("stats-admin").clear();
export const clearEducationsAdminCache = () => getRouteCache("educations-admin").clear();
export const clearDesignationsAdminCache = () => getRouteCache("designations-admin").clear();
export const clearMediaApiCache = () => getRouteCache("media-api").clear();
export const clearContactMessagesCache = () => getRouteCache("contact-messages").clear();
