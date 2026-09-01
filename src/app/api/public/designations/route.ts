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

    let designations: any[] = [];
    try {
      designations = await prisma.designation.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
      });
    } catch (e) {
      try {
        designations = await prisma.designation.findMany({
          orderBy: { name: "asc" },
        });
      } catch (e2) {
        designations = [];
      }
    }

    let jobCounts: any[] = [];
    try {
      jobCounts = await (prisma.jobPost as any).groupBy({
        by: ["designation"],
        _count: {
          id: true,
        },
      });
    } catch (e) {
      jobCounts = [];
    }

    const countsMap = new Map<string, number>();
    jobCounts.forEach((item: any) => {
      if (item.designation) {
        const desgs = item.designation.split(",").map((d: string) => d.trim().toLowerCase());
        desgs.forEach((desg: string) => {
          if (desg) {
            countsMap.set(desg, (countsMap.get(desg) || 0) + item._count.id);
          }
        });
      }
    });

    const designationsWithCounts = designations.map((desg: any) => {
      const count =
        countsMap.get(desg.name.toLowerCase()) ||
        countsMap.get(desg.slug.toLowerCase()) ||
        0;
      return {
        id: desg.id,
        name: desg.name,
        slug: desg.slug,
        jobCount: count,
      };
    });

    cachedData = designationsWithCounts;
    cacheTime = now;

    return NextResponse.json(designationsWithCounts, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to fetch public designations" }, { status: 500 });
  }
};
