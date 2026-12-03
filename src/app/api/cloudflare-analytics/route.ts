import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionCached } from "@/lib/auth-cache";
import { getRouteCache } from "@/lib/route-caches";

export const dynamic = "force-dynamic";

const DEFAULT_ACCOUNT_ID = "b615c1676d6cd9b22c0d0ceba651e7f9";
const DEFAULT_SITE_TAG = "f84f77eb7f5f420f81d94ac843b0727a";
const DEFAULT_SITE_HOST = "sarkari-frontend.jk429275.workers.dev";
const FREE_DAILY_REQUEST_LIMIT = 100000;
const CACHE_TTL_MS = 60 * 1000; // 1 minute short cache for live analytics

type RangeKey = "24h" | "7d" | "30d";

const analyticsCache = getRouteCache<{ data: any; timestamp: number }>("cf-analytics");

const CF_ANALYTICS_QUERY = `
  query ($accountTag: string!, $siteTag: string!, $since: Time!, $until: Time!, $todayStart: Time!) {
    viewer {
      accounts(filter: { accountTag: $accountTag }) {
        rumByDate: rumPageloadEventsAdaptiveGroups(
          limit: 60
          filter: { datetime_geq: $since, datetime_leq: $until, siteTag: $siteTag }
          orderBy: [date_ASC]
        ) {
          count
          sum { visits }
          dimensions { date }
        }
        rumTopPaths: rumPageloadEventsAdaptiveGroups(
          limit: 12
          filter: { datetime_geq: $since, datetime_leq: $until, siteTag: $siteTag }
          orderBy: [count_DESC]
        ) {
          count
          sum { visits }
          dimensions { requestPath }
        }
        rumCountries: rumPageloadEventsAdaptiveGroups(
          limit: 10
          filter: { datetime_geq: $since, datetime_leq: $until, siteTag: $siteTag }
          orderBy: [count_DESC]
        ) {
          count
          sum { visits }
          dimensions { countryName }
        }
        rumDevices: rumPageloadEventsAdaptiveGroups(
          limit: 10
          filter: { datetime_geq: $since, datetime_leq: $until, siteTag: $siteTag }
          orderBy: [count_DESC]
        ) {
          count
          sum { visits }
          dimensions { deviceType }
        }
        workersToday: workersInvocationsAdaptive(
          limit: 20
          filter: { datetime_geq: $todayStart, datetime_leq: $until }
        ) {
          sum { requests subrequests errors }
          dimensions { scriptName }
        }
        workersRange: workersInvocationsAdaptive(
          limit: 200
          filter: { datetime_geq: $since, datetime_leq: $until }
          orderBy: [date_ASC]
        ) {
          sum { requests subrequests errors }
          dimensions { date scriptName }
        }
      }
    }
  }
`;

function parseRange(raw: string | null): { range: RangeKey; hours: number } {
  if (raw === "24h") return { range: "24h", hours: 24 };
  if (raw === "30d") return { range: "30d", hours: 30 * 24 };
  return { range: "7d", hours: 7 * 24 };
}

async function loadPortalViewsSummary() {
  const [jobAgg, admitAgg, resultAgg, blogAgg, topJobs, topAdmitCards, topResults, topBlogs] =
    await Promise.all([
      prisma.jobPost.aggregate({ _sum: { views: true }, _count: { id: true } }),
      prisma.admitCard.aggregate({ _sum: { views: true }, _count: { id: true } }),
      prisma.result.aggregate({ _sum: { views: true }, _count: { id: true } }),
      prisma.blogPost.aggregate({ _sum: { views: true }, _count: { id: true } }),
      prisma.jobPost.findMany({
        select: { id: true, title: true, slug: true, views: true, createdAt: true },
        orderBy: { views: "desc" },
        take: 4,
      }),
      prisma.admitCard.findMany({
        select: { id: true, title: true, slug: true, views: true, createdAt: true },
        orderBy: { views: "desc" },
        take: 4,
      }),
      prisma.result.findMany({
        select: { id: true, title: true, slug: true, views: true, createdAt: true },
        orderBy: { views: "desc" },
        take: 4,
      }),
      prisma.blogPost.findMany({
        select: { id: true, title: true, slug: true, views: true, createdAt: true },
        orderBy: { views: "desc" },
        take: 3,
      }),
    ]);

  const totalViews =
    (jobAgg._sum.views || 0) +
    (admitAgg._sum.views || 0) +
    (resultAgg._sum.views || 0) +
    (blogAgg._sum.views || 0);

  const topContent = [
    ...topJobs.map((item) => ({ ...item, id: String(item.id), type: "Job" })),
    ...topAdmitCards.map((item) => ({ ...item, id: String(item.id), type: "Admit Card" })),
    ...topResults.map((item) => ({ ...item, id: String(item.id), type: "Result" })),
    ...topBlogs.map((item) => ({ ...item, id: String(item.id), type: "Blog" })),
  ]
    .sort((a, b) => (b.views || 0) - (a.views || 0))
    .slice(0, 8);

  return {
    totalViews,
    breakdown: {
      jobs: jobAgg._sum.views || 0,
      admitCards: admitAgg._sum.views || 0,
      results: resultAgg._sum.views || 0,
      blogs: blogAgg._sum.views || 0,
    },
    topContent,
  };
}

export const GET = async (req: Request) => {
  try {
    const session = await getSessionCached();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url || "http://localhost:3001/api/cloudflare-analytics");
    const { range, hours } = parseRange(searchParams.get("range"));
    const forceRefresh = searchParams.get("refresh") === "1";

    const cacheKey = `cf_${range}`;
    const nowMs = Date.now();
    if (!forceRefresh && analyticsCache.has(cacheKey)) {
      const cached = analyticsCache.get(cacheKey)!;
      if (nowMs - cached.timestamp < CACHE_TTL_MS) {
        return NextResponse.json(cached.data, {
          headers: { "Cache-Control": "private, max-age=60" },
        });
      }
    }

    const accountId = (process.env.CLOUDFLARE_ACCOUNT_ID || DEFAULT_ACCOUNT_ID).trim();
    const siteTag = (process.env.CLOUDFLARE_WEB_ANALYTICS_SITE_TAG || DEFAULT_SITE_TAG).trim();
    const apiToken = (process.env.CLOUDFLARE_API_TOKEN || "").trim();

    const portalPromise = loadPortalViewsSummary();

    if (!apiToken) {
      const portal = await portalPromise;
      return NextResponse.json(
        {
          configured: false,
          range,
          accountId,
          siteTag,
          siteHost: DEFAULT_SITE_HOST,
          rum: null,
          workers: null,
          portal,
          error: null,
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const now = new Date();
    const since = new Date(now.getTime() - hours * 60 * 60 * 1000).toISOString();
    const until = now.toISOString();
    const todayStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
    ).toISOString();

    const [portal, cfRes] = await Promise.all([
      portalPromise,
      fetch("https://api.cloudflare.com/client/v4/graphql", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiToken}`,
        },
        body: JSON.stringify({
          query: CF_ANALYTICS_QUERY,
          variables: {
            accountTag: accountId,
            siteTag,
            since,
            until,
            todayStart,
          },
        }),
        signal: AbortSignal.timeout(8000),
      }),
    ]);

    if (!cfRes.ok) {
      const errText = await cfRes.text().catch(() => "");
      return NextResponse.json(
        {
          configured: true,
          range,
          accountId,
          siteTag,
          siteHost: DEFAULT_SITE_HOST,
          rum: null,
          workers: null,
          portal,
          error: `Cloudflare GraphQL API returned HTTP ${cfRes.status}${errText ? `: ${errText.slice(0, 180)}` : ""}`,
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const gql = (await cfRes.json()) as any;
    if (Array.isArray(gql?.errors) && gql.errors.length > 0) {
      return NextResponse.json(
        {
          configured: true,
          range,
          accountId,
          siteTag,
          siteHost: DEFAULT_SITE_HOST,
          rum: null,
          workers: null,
          portal,
          error: gql.errors.map((e: any) => e.message).join("; "),
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const accountData = gql?.data?.viewer?.accounts?.[0] || {};

    // Format Web Analytics (RUM)
    const rumByDateRaw = Array.isArray(accountData.rumByDate) ? accountData.rumByDate : [];
    const rumDailyMap = new Map<string, { date: string; pageViews: number; visits: number }>();
    let totalPageViews = 0;
    let totalVisits = 0;

    for (const row of rumByDateRaw) {
      const date = row?.dimensions?.date || "";
      const pageViews = Number(row?.count || 0);
      const visits = Number(row?.sum?.visits || 0);
      totalPageViews += pageViews;
      totalVisits += visits;
      if (date) {
        const existing = rumDailyMap.get(date) || { date, pageViews: 0, visits: 0 };
        existing.pageViews += pageViews;
        existing.visits += visits;
        rumDailyMap.set(date, existing);
      }
    }

    const topPaths = (Array.isArray(accountData.rumTopPaths) ? accountData.rumTopPaths : []).map(
      (row: any) => ({
        path: row?.dimensions?.requestPath || "/",
        pageViews: Number(row?.count || 0),
        visits: Number(row?.sum?.visits || 0),
      })
    );

    const topCountries = (Array.isArray(accountData.rumCountries) ? accountData.rumCountries : []).map(
      (row: any) => ({
        country: row?.dimensions?.countryName || "Unknown",
        pageViews: Number(row?.count || 0),
        visits: Number(row?.sum?.visits || 0),
      })
    );

    const devices = (Array.isArray(accountData.rumDevices) ? accountData.rumDevices : []).map(
      (row: any) => ({
        device: row?.dimensions?.deviceType || "Unknown",
        pageViews: Number(row?.count || 0),
        visits: Number(row?.sum?.visits || 0),
      })
    );

    // Format Workers Usage
    const workersTodayRaw = Array.isArray(accountData.workersToday) ? accountData.workersToday : [];
    let todayTotal = 0;
    let todayFrontend = 0;
    let todayDashboard = 0;
    let todayErrors = 0;

    for (const row of workersTodayRaw) {
      const script = row?.dimensions?.scriptName || "";
      const reqs = Number(row?.sum?.requests || 0);
      const errs = Number(row?.sum?.errors || 0);
      todayTotal += reqs;
      todayErrors += errs;
      if (script === "sarkari-frontend") todayFrontend += reqs;
      if (script === "sarkari-dashboard") todayDashboard += reqs;
    }

    const workersRangeRaw = Array.isArray(accountData.workersRange) ? accountData.workersRange : [];
    const workersDailyMap = new Map<
      string,
      { date: string; frontend: number; dashboard: number; total: number; errors: number }
    >();
    let rangeFrontend = 0;
    let rangeDashboard = 0;
    let rangeErrors = 0;
    let rangeSubrequests = 0;

    for (const row of workersRangeRaw) {
      const date = row?.dimensions?.date || "";
      const script = row?.dimensions?.scriptName || "";
      const reqs = Number(row?.sum?.requests || 0);
      const errs = Number(row?.sum?.errors || 0);
      const subs = Number(row?.sum?.subrequests || 0);

      rangeErrors += errs;
      rangeSubrequests += subs;
      if (script === "sarkari-frontend") rangeFrontend += reqs;
      if (script === "sarkari-dashboard") rangeDashboard += reqs;

      if (date) {
        const entry = workersDailyMap.get(date) || {
          date,
          frontend: 0,
          dashboard: 0,
          total: 0,
          errors: 0,
        };
        if (script === "sarkari-frontend") entry.frontend += reqs;
        if (script === "sarkari-dashboard") entry.dashboard += reqs;
        entry.total += reqs;
        entry.errors += errs;
        workersDailyMap.set(date, entry);
      }
    }

    const payload = {
      configured: true,
      range,
      accountId,
      siteTag,
      siteHost: DEFAULT_SITE_HOST,
      rum: {
        totalPageViews,
        totalVisits,
        daily: Array.from(rumDailyMap.values()),
        topPaths,
        topCountries,
        devices,
      },
      workers: {
        today: {
          totalRequests: todayTotal,
          freeDailyLimit: FREE_DAILY_REQUEST_LIMIT,
          frontendRequests: todayFrontend,
          dashboardRequests: todayDashboard,
          errors: todayErrors,
        },
        rangeTotals: {
          frontendRequests: rangeFrontend,
          dashboardRequests: rangeDashboard,
          totalErrors: rangeErrors,
          totalSubrequests: rangeSubrequests,
        },
        daily: Array.from(workersDailyMap.values()),
      },
      portal,
      error: null,
    };

    analyticsCache.set(cacheKey, { data: payload, timestamp: nowMs });

    return NextResponse.json(payload, {
      headers: { "Cache-Control": "private, max-age=60" },
    });
  } catch (error: any) {
    console.error("[cloudflare-analytics] Failed:", error?.message || error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch Cloudflare Analytics" },
      { status: 500 }
    );
  }
};
