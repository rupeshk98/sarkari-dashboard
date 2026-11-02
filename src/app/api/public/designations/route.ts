import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCorsHeaders, handleOptionsResponse } from "@/lib/cors";

export async function OPTIONS(req: Request) {
  return handleOptionsResponse(req);
}

export const dynamic = "force-dynamic";

const g = globalThis as any;
const CACHE_TTL = 86400000; // 24 hours

export const clearDesignationsCache = () => {
  const g = globalThis as any;
  g.__sarkari_designationsCache = null;
  g.__sarkari_designationsCacheTime = 0;
};

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const forceRefresh = searchParams.get("refresh") === "1" || searchParams.get("purge") === "1" || req.headers.get("cache-control")?.includes("no-cache");
    const now = Date.now();
    const fetchFreshData = async () => {
      try {
        const designations = await prisma.designation.findMany({
          where: { isActive: true },
          orderBy: { name: "asc" },
          select: {
            id: true,
            name: true,
            slug: true,
            jobCount: true,
          },
        });
        g.__sarkari_designationsCache = designations.map((desg: any) => ({
          id: desg.id,
          name: desg.name,
          slug: desg.slug,
          jobCount: desg.jobCount || 0,
        }));
        g.__sarkari_designationsCacheTime = Date.now();
      } catch {
        if (!g.__sarkari_designationsCache) g.__sarkari_designationsCache = [];
      }
    };

    if (!forceRefresh && g.__sarkari_designationsCache && now - (g.__sarkari_designationsCacheTime || 0) < CACHE_TTL) {
      return NextResponse.json(g.__sarkari_designationsCache, {
        headers: {
          ...getCorsHeaders(req),
          "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=86400",
        },
      });
    }

    if (forceRefresh || !g.__sarkari_designationsCache) {
      await fetchFreshData();
    } else {
      fetchFreshData(); // Refresh in background
    }

    return NextResponse.json(g.__sarkari_designationsCache || [], {
      headers: {
        ...getCorsHeaders(req),
        "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=86400",
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to fetch public designations" }, { status: 500 });
  }
};
