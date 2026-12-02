import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authorizeContentAction } from "@/lib/auth-guard";

export const dynamic = "force-dynamic";

/**
 * GET /api/scholarships/[slug]
 * Returns a single Scholarship post record by its unique URL slug (authenticated staff only).
 */
export const GET = async (
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) => {
  try {
    const authCheck = await authorizeContentAction();
    if (authCheck instanceof NextResponse) return authCheck;

    const { slug } = await params;

    if (!slug) {
      return NextResponse.json({ error: "Slug is required" }, { status: 400 });
    }

    const item = await prisma.scholarship.findUnique({
      where: { slug },
    });

    if (!item) {
      return NextResponse.json({ error: "Scholarship post not found" }, { status: 404 });
    }

    return NextResponse.json(item, {
      headers: {
        "Cache-Control": "private, no-store, max-age=0, must-revalidate",
      },
    });
  } catch (error: any) {
    console.error("GET /api/scholarships/[slug] error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch scholarship post" },
      { status: 500 }
    );
  }
};
