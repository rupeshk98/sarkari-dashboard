import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionCached } from "@/lib/auth-cache";
import { getCorsHeaders, handleOptionsResponse } from "@/lib/cors";
import { getRouteCache } from "@/lib/route-caches";

export const dynamic = "force-dynamic";

export async function OPTIONS(req: Request) {
  return handleOptionsResponse(req);
}

const blogsCache = getRouteCache<{ data: any; ts: number }>("blogs");
const CACHE_TTL = 0; // Fresh DB read across isolates; frontend KV handles 24h caching

const BLOG_PUBLIC_SELECT = {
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
  isDraft: true,
  publishedAt: true,
  visibility: true,
} as const;

export const GET = async (req: Request) => {
  try {
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get("slug");
    const isPreview = searchParams.get("preview") === "true";
    const now = Date.now();

    if (slug) {
      const cacheKey = `public_slug_${slug.toLowerCase()}`;
      if (!isPreview && blogsCache.has(cacheKey)) {
        const cached = blogsCache.get(cacheKey)!;
        if (now - cached.ts < CACHE_TTL) {
          return NextResponse.json(cached.data, {
            headers: {
              ...getCorsHeaders(req),
              "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=86400",
            },
          });
        }
      }

      const blog = await prisma.blogPost.findUnique({
        where: { slug },
        select: BLOG_PUBLIC_SELECT,
      });

      if (!blog) {
        return NextResponse.json(
          { error: "Blog post not found" },
          { status: 404, headers: getCorsHeaders(req) }
        );
      }

      const isRestricted =
        blog.isDraft === true ||
        blog.visibility !== "public" ||
        (blog.publishedAt ? new Date(blog.publishedAt) > new Date() : false);

      if (isRestricted) {
        const session = isPreview ? await getSessionCached().catch(() => null) : null;
        if (!session) {
          return NextResponse.json(
            { error: "Blog post not found" },
            { status: 404, headers: getCorsHeaders(req) }
          );
        }
        return NextResponse.json(blog, {
          headers: {
            ...getCorsHeaders(req),
            "Cache-Control": "private, no-store, max-age=0",
          },
        });
      }

      blogsCache.set(cacheKey, { data: blog, ts: now });
      return NextResponse.json(blog, {
        headers: {
          ...getCorsHeaders(req),
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      });
    }

    const listCacheKey = "public_list";
    if (CACHE_TTL > 0 && blogsCache.has(listCacheKey)) {
      const cached = blogsCache.get(listCacheKey)!;
      if (now - cached.ts < CACHE_TTL) {
        return NextResponse.json(cached.data, {
          headers: {
            ...getCorsHeaders(req),
            "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
          },
        });
      }
    }

    const blogs = await prisma.blogPost.findMany({
      where: {
        isDraft: false,
        visibility: "public",
        publishedAt: { lte: new Date() },
      },
      select: BLOG_PUBLIC_SELECT,
      orderBy: { createdAt: "desc" },
    });

    blogsCache.set(listCacheKey, { data: blogs, ts: now });

    return NextResponse.json(blogs, {
      headers: {
        ...getCorsHeaders(req),
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      },
    });
  } catch (error: any) {
    console.error("GET /api/public/blogs error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch public blogs" },
      { status: 500, headers: getCorsHeaders(req) }
    );
  }
};
