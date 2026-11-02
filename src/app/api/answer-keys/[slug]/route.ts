import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * GET /api/answer-keys/[slug]
 * Returns a single Answer key record by its unique URL slug.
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

    const item = await prisma.answerKey.findUnique({
      where: { slug },
    });

    if (!item) {
      return NextResponse.json({ error: "Answer key not found" }, { status: 404 });
    }

    return NextResponse.json(item, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (error: any) {
    console.error("GET /api/answer-keys/[slug] error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch answer key" },
      { status: 500 }
    );
  }
};
