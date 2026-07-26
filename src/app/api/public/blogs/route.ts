import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get("slug");
    const currentDate = new Date(Date.now() + 10 * 60 * 1000); // 10 min clock skew buffer

    const publicWhere: any = {
      isDraft: false,
      OR: [
        { publishedAt: null },
        { publishedAt: { lte: currentDate } },
      ],
    };

    if (slug) {
      const blog = await prisma.blogPost.findFirst({
        where: {
          slug,
          ...publicWhere,
        },
      });
      if (!blog) {
        return NextResponse.json({ error: "Blog post not found" }, { status: 404 });
      }
      return NextResponse.json(blog, {
        headers: {
          "Cache-Control": "public, max-age=60, s-maxage=120, stale-while-revalidate=300",
          "Access-Control-Allow-Origin": "*",
        },
      });
    }

    const blogs = await prisma.blogPost.findMany({
      where: publicWhere,
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        title: true,
        slug: true,
        category: true,
        state: true,
        status: true,
        description: true,
        telegramLink: true,
        whatsappLink: true,
        customLinks: true,
        metaTitle: true,
        metaDescription: true,
        focusKeyword: true,
        secondaryKeywords: true,
        tags: true,
        schema: true,
        views: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json(blogs, {
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=120, stale-while-revalidate=300",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (error: any) {
    console.error("GET /api/public/blogs error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch blogs" },
      { status: 500 }
    );
  }
}
