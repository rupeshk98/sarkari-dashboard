import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCorsHeaders, handleOptionsResponse } from "@/lib/cors";

export async function OPTIONS(req: Request) {
  return handleOptionsResponse(req);
}

export const dynamic = "force-dynamic";

const g = globalThis as any;
const CACHE_TTL = 86400000; // 24 hours

export function clearEducationsCache() {
  const g = globalThis as any;
  g.__sarkari_educationsCache = null;
  g.__sarkari_educationsCacheTime = 0;
}

export const GET = async (req: Request) => {
  try {
    const { searchParams } = new URL(req.url);
    const forceRefresh = searchParams.get("refresh") === "1" || searchParams.get("purge") === "1" || req.headers.get("cache-control")?.includes("no-cache");
    const now = Date.now();
    const fetchFreshData = async () => {
      try {
        const educations = await prisma.education.findMany({
          where: { isActive: true },
          orderBy: { name: "asc" },
          select: {
            id: true,
            name: true,
            slug: true,
            jobCount: true,
          },
        });
        g.__sarkari_educationsCache = educations.map((edu: any) => ({
          id: edu.id,
          name: edu.name,
          slug: edu.slug,
          jobCount: edu.jobCount || 0,
        }));
        g.__sarkari_educationsCacheTime = Date.now();
      } catch {
        if (!g.__sarkari_educationsCache) g.__sarkari_educationsCache = [];
      }
    };

    if (!forceRefresh && g.__sarkari_educationsCache && now - (g.__sarkari_educationsCacheTime || 0) < CACHE_TTL) {
      return NextResponse.json(g.__sarkari_educationsCache, {
        headers: {
          ...getCorsHeaders(req),
          "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=86400",
        },
      });
    }

    if (forceRefresh || !g.__sarkari_educationsCache) {
      await fetchFreshData();
    } else {
      fetchFreshData(); // Refresh in background
    }

    return NextResponse.json(g.__sarkari_educationsCache || [], {
      headers: {
        ...getCorsHeaders(req),
        "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=86400",
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to fetch public educations" }, { status: 500 });
  }
};
