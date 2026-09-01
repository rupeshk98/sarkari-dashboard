import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const GET = async () => {
  try {
    const [
      totalJobs,
      totalAdmitCards,
      totalResults,
      totalSyllabus,
      totalAnswerKeys,
      totalSubscribers,
      recentActivity,
      categoryCounts,
      stateCounts,
    ] = await Promise.all([
      prisma.jobPost.count(),
      prisma.admitCard.count(),
      prisma.result.count(),
      prisma.syllabus.count(),
      prisma.answerKey.count(),
      prisma.subscriber.count(),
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
        Promise.all([
          prisma.jobPost.count({
            where: {
              createdAt: { gte: startOfMonth, lte: endOfMonth },
            },
          }),
          prisma.subscriber.count({
            where: {
              subscribedAt: { gte: startOfMonth, lte: endOfMonth },
            },
          }),
        ]).then(([jobsCount, subscribersCount]) => ({
          name: months[d.getMonth()],
          jobs: jobsCount,
          users: subscribersCount,
        }))
      );
    }

    const monthlyStats = await Promise.all(monthPromises);

    return NextResponse.json({
      totalJobs,
      totalAdmitCards,
      totalResults,
      totalSyllabus,
      totalAnswerKeys,
      totalSubscribers,
      recentActivity,
      categoryStats,
      stateStats,
      monthlyStats,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch dashboard stats" },
      { status: 500 }
    );
  }
}
