import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCorsHeaders, handleOptionsResponse } from "@/lib/cors";

export async function OPTIONS(req: Request) {
  return handleOptionsResponse(req);
}

export const dynamic = "force-dynamic";

const g = globalThis as any;
const NO_CACHE_HEADER = "no-store, no-cache, must-revalidate, max-age=0";

export async function GET(req: Request) {
  try {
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

    const freshOk = await fetchFreshData();

    if (!freshOk) {
      return NextResponse.json(
        { error: "States temporarily unavailable" },
        {
          status: 503,
          headers: {
            ...getCorsHeaders(req),
            "Cache-Control": NO_CACHE_HEADER,
          },
        }
      );
    }

    return NextResponse.json(g.__sarkari_statesCache || [], {
      headers: {
        ...getCorsHeaders(req),
        "Cache-Control": NO_CACHE_HEADER,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to fetch public states" },
      { status: 500 }
    );
  }
};
