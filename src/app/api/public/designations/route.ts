import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCorsHeaders, handleOptionsResponse } from "@/lib/cors";

export async function OPTIONS(req: Request) {
  return handleOptionsResponse(req);
}

export const dynamic = "force-dynamic";

let cachedData: any = null;
let cacheTime = 0;
// 3 second
const CACHE_TTL = 3 * 1000;

export const GET = async (req: Request) => {
  try {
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
        cachedData = designations.map((desg: any) => ({
          id: desg.id,
          name: desg.name,
          slug: desg.slug,
          jobCount: desg.jobCount || 0,
        }));
        cacheTime = Date.now();
      } catch {
        if (!cachedData) cachedData = [];
      }
    };

    if (cachedData && now - cacheTime < CACHE_TTL) {
      return NextResponse.json(cachedData, {
        headers: {
          ...getCorsHeaders(req),
          "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
        },
      });
    }

    if (!cachedData) {
      await Promise.race([
        fetchFreshData(),
        new Promise((resolve) => setTimeout(resolve, 1200)),
      ]);
    } else {
      fetchFreshData(); // Refresh in background
    }

    return NextResponse.json(cachedData || [], {
      headers: {
        ...getCorsHeaders(req),
        "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to fetch public designations" }, { status: 500 });
  }
};
