import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCorsHeaders, handleOptionsResponse } from "@/lib/cors";

export async function OPTIONS(req: Request) {
  return handleOptionsResponse(req);
}

export const dynamic = "force-dynamic";

const g = globalThis as any;
const CACHE_TTL = 86400000; // 24 hours

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const forceRefresh = searchParams.get("refresh") === "1" || searchParams.get("purge") === "1" || req.headers.get("cache-control")?.includes("no-cache");
    const now = Date.now();
    const fetchFreshData = async (): Promise<boolean> => {
      try {
        const states = await prisma.state.findMany({
          where: { isActive: true },
          orderBy: { name: "asc" },
          select: {
            id: true,
            name: true,
            slug: true,
            code: true,
            jobCount: true,
          },
        });
        g.__sarkari_statesCache = states.map((st: any) => ({
          id: st.id,
          name: st.name,
          slug: st.slug,
          code: st.code,
          jobCount: st.jobCount || 0,
        }));
        g.__sarkari_statesCacheTime = Date.now();
        return true;
      } catch (err) {
        console.error("GET /api/public/states DB error:", err);
        return false;
      }
    };

    if (!forceRefresh && g.__sarkari_statesCache && now - (g.__sarkari_statesCacheTime || 0) < CACHE_TTL) {
      return NextResponse.json(g.__sarkari_statesCache, {
        headers: {
          ...getCorsHeaders(req),
          "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=86400",
        },
      });
    }

    let freshOk = true;
    if (forceRefresh || !g.__sarkari_statesCache) {
      freshOk = await fetchFreshData();
    } else {
      fetchFreshData(); // Refresh in background
    }

    if (!freshOk && !g.__sarkari_statesCache) {
      return NextResponse.json(
        { error: "States temporarily unavailable" },
        {
          status: 503,
          headers: {
            ...getCorsHeaders(req),
            "Cache-Control": "no-store, max-age=0",
          },
        }
      );
    }

    return NextResponse.json(g.__sarkari_statesCache || [], {
      headers: {
        ...getCorsHeaders(req),
        "Cache-Control": freshOk
          ? "public, max-age=86400, s-maxage=86400, stale-while-revalidate=86400"
          : "public, max-age=60, s-maxage=60",
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to fetch public states" },
      { status: 500 }
    );
  }
};
