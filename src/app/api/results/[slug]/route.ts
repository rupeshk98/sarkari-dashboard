import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * GET /api/results/[slug]
 * Returns a single Result record by its unique URL slug.
 */
export const GET = async (
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) => {
  try {
    const { slug } = await params;

    if (!slug) {
      return NextResponse.json({ error: "Slug is required" }, { status: 400 });
    }

    const item = await prisma.result.findUnique({
      where: { slug },
    });

    if (!item) {
      return NextResponse.json({ error: "Result not found" }, { status: 404 });
    }

    return NextResponse.json(item, {
      headers: {
        "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=86400",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (error: any) {
    console.error("GET /api/results/[slug] error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch result" },
      { status: 500 }
    );
  }
};
