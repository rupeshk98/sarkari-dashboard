import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCorsHeaders } from "@/lib/cors";

export const dynamic = "force-dynamic";

/**
 * GET /api/jobs/[slug]
 * Returns a single JobPost record by its unique URL slug.
 */
export const GET = async (
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) => {
  try {
    const { slug } = await params;

    if (!slug) {
      return NextResponse.json({ error: "Slug is required" }, { status: 400 });
    }

    const job = await prisma.jobPost.findUnique({
      where: { slug },
    });

    if (!job) {
      return NextResponse.json({ error: "Job post not found" }, { status: 404 });
    }

    return NextResponse.json(job, {
      headers: {
        "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=86400",
        ...getCorsHeaders(req),
      },
    });
  } catch (error: any) {
    console.error("GET /api/jobs/[slug] error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch job post" },
      { status: 500 }
    );
  }
};
