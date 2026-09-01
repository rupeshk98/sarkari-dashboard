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

    let states: any[] = [];
    try {
      states = await prisma.state.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
      });
    } catch (e) {
      try {
        states = await prisma.state.findMany({
          orderBy: { name: "asc" },
        });
      } catch (e2) {
        states = [];
      }
    }

    let jobCounts: any[] = [];
    try {
      jobCounts = await (prisma.jobPost as any).groupBy({
        by: ["state"],
        _count: { id: true },
      });
    } catch (e) {
      jobCounts = [];
    }

    const countsMap = new Map<string, number>();
    jobCounts.forEach((item) => {
      if (item.state) {
        countsMap.set(item.state.toLowerCase(), item._count.id);
      }
    });

    const result = states.map((st) => {
      const count =
        countsMap.get(st.name.toLowerCase()) ||
        countsMap.get(st.slug.toLowerCase()) ||
        0;
      return {
        id: st.id,
        name: st.name,
        slug: st.slug,
        code: st.code,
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
      { error: error?.message || "Failed to fetch public states" },
      { status: 500 }
    );
  }
};
