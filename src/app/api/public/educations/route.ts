import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCorsHeaders, handleOptionsResponse } from "@/lib/cors";

export async function OPTIONS(req: Request) {
  return handleOptionsResponse(req);
}

export const dynamic = "force-dynamic";

let cachedData: any = null;
let cacheTime = 0;
const CACHE_TTL = 300000; // 5 minutes

export const GET = async (req: Request) => {
  try {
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
        cachedData = educations.map((edu: any) => ({
          id: edu.id,
          name: edu.name,
          slug: edu.slug,
          jobCount: edu.jobCount || 0,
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
    return NextResponse.json({ error: error.message || "Failed to fetch public educations" }, { status: 500 });
  }
};
