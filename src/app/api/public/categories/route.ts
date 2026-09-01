import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

let cachedData: any = null;
let cacheTime = 0;
const CACHE_TTL = 30000; // 30 seconds

export const GET = async (_req: Request) => {
  try {
    const now = Date.now();
    if (cachedData && now - cacheTime < CACHE_TTL) {
      return NextResponse.json(cachedData, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
        },
      });
    }

    let categories: any[] = [];
    try {
      categories = await prisma.category.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
      });
    } catch (e) {
      try {
        categories = await prisma.category.findMany({
          orderBy: { name: "asc" },
        });
      } catch (e2) {
        categories = [];
      }
    }

    let jobCounts: any[] = [];
    try {
      jobCounts = await (prisma.jobPost as any).groupBy({
        by: ["category"],
        _count: { id: true },
      });
    } catch (e) {
      jobCounts = [];
    }

    const countsMap = new Map<string, number>();
    jobCounts.forEach((item) => {
      if (item.category) {
        countsMap.set(item.category.toLowerCase(), item._count.id);
      }
    });

    const result = categories.map((cat) => {
      const count =
        countsMap.get(cat.name.toLowerCase()) ||
        countsMap.get(cat.slug.toLowerCase()) ||
        0;
      return {
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description || "",
        icon: cat.icon || "Briefcase",
        jobCount: count,
      };
    });

    cachedData = result;
    cacheTime = now;

    return NextResponse.json(result, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to fetch public categories" },
      { status: 500 }
    );
  }
};
