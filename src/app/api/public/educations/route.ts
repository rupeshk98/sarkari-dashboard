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

    let educations: any[] = [];
    try {
      educations = await prisma.education.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
      });
    } catch (e) {
      try {
        educations = await prisma.education.findMany({
          orderBy: { name: "asc" },
        });
      } catch (e2) {
        educations = [];
      }
    }

    let jobCounts: any[] = [];
    try {
      jobCounts = await (prisma.jobPost as any).groupBy({
        by: ["education"],
        _count: {
          id: true,
        },
      });
    } catch (e) {
      jobCounts = [];
    }

    const countsMap = new Map<string, number>();
    jobCounts.forEach((item) => {
      if (item.education) {
        const edus = item.education.split(",").map((e: string) => e.trim().toLowerCase());
        edus.forEach((edu: string) => {
          if (edu) {
            countsMap.set(edu, (countsMap.get(edu) || 0) + item._count.id);
          }
        });
      }
    });

    const educationsWithCounts = educations.map((edu) => {
      const count =
        countsMap.get(edu.name.toLowerCase()) ||
        countsMap.get(edu.slug.toLowerCase()) ||
        0;
      return {
        id: edu.id,
        name: edu.name,
        slug: edu.slug,
        jobCount: count,
      };
    });

    cachedData = educationsWithCounts;
    cacheTime = now;

    return NextResponse.json(educationsWithCounts, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to fetch public educations" }, { status: 500 });
  }
};
