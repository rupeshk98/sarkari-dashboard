import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authorizeContentAction } from "@/lib/auth-guard";

export const dynamic = "force-dynamic";

/**
 * GET /api/university-updates/[slug]
 * Returns a single University update record by its unique URL slug (authenticated staff only).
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

    const item = await prisma.universityUpdate.findUnique({
      where: { slug },
    });

    if (!item) {
      return NextResponse.json({ error: "University update not found" }, { status: 404 });
    }

    return NextResponse.json(item, {
      headers: {
        "Cache-Control": "private, no-store, max-age=0, must-revalidate",
      },
    });
  } catch (error: any) {
    console.error("GET /api/university-updates/[slug] error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch university update" },
      { status: 500 }
    );
  }
};
