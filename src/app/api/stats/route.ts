import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getRouteCache } from "@/lib/route-caches";
import { authorizeContentAction } from "@/lib/auth-guard";

export const dynamic = "force-dynamic";

const statsAdminCache = getRouteCache<{ data: any; timestamp: number }>("stats-admin");
const CACHE_TTL = 86400000; // 24 hours

export const GET = async (req: Request) => {
  try {
    const authResult = await authorizeContentAction();
    if (authResult instanceof NextResponse) return authResult;

    const url = req?.url || "http://localhost:3001/api/stats";
    const { searchParams } = new URL(url);
    const cacheKey = url;
    const cacheNow = Date.now();
    const forceRefresh = searchParams.get("refresh") === "1" || searchParams.get("purge") === "1";
    if (!forceRefresh && statsAdminCache.has(cacheKey)) {
      const cached = statsAdminCache.get(cacheKey)!;
      if (cacheNow - cached.timestamp < CACHE_TTL) {
        return NextResponse.json(cached.data, {
          headers: {
            "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400",
          },
        });
      }
    }
    const [
      totalJobs,
      totalAdmitCards,
      totalResults,
      totalSyllabus,
      totalAnswerKeys,
      recentActivity,
      categoryCounts,
      stateCounts,
    ] = await Promise.all([
      prisma.jobPost.count(),
      prisma.admitCard.count(),
      prisma.result.count(),
      prisma.syllabus.count(),
      prisma.answerKey.count(),
      prisma.activityLog.findMany({
        orderBy: { performedAt: "desc" },
        take: 6,
      }),
      prisma.jobPost.groupBy({
        by: ["category"],
        _count: { id: true },
      }),
      prisma.jobPost.groupBy({
        by: ["state"],
        _count: { id: true },
        orderBy: {
          _count: {
            id: "desc",
          },
        },
        take: 6,
      }),
    ]);

    // Format category stats for Recharts PieChart
    const categoryStats = categoryCounts.map((item) => ({
      name: item.category || "General",
      value: item._count.id,
    }));

    // Format state stats for Recharts BarChart
    const stateStats = stateCounts.map((item) => ({
      name: item.state || "General",
      jobs: item._count.id,
    }));

    // Calculate monthly stats for the last 6 months (engagement overview AreaChart) concurrently
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const now = new Date();

    const monthPromises = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const startOfMonth = new Date(d.getFullYear(), d.getMonth(), 1);
      const endOfMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);

      monthPromises.push(
        prisma.jobPost.count({
          where: {
            createdAt: { gte: startOfMonth, lte: endOfMonth },
          },
        }).then((jobsCount) => ({
          name: months[d.getMonth()],
          jobs: jobsCount,
          users: 0,
        }))
      );
    }

    const monthlyStats = await Promise.all(monthPromises);

    const responsePayload = {
      totalJobs,
      totalAdmitCards,
      totalResults,
      totalSyllabus,
      totalAnswerKeys,
      totalSubscribers: 0,
      recentActivity,
      categoryStats,
      stateStats,
      monthlyStats,
    };

    statsAdminCache.set(cacheKey, { data: responsePayload, timestamp: Date.now() });

    return NextResponse.json(responsePayload, {
      headers: {
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400",
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch dashboard stats" },
      { status: 500 }
    );
  }
}
