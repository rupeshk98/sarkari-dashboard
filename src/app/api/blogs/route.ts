import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionCached } from "@/lib/auth-cache";
import { authorizeResourceAccess, authorizeContentAction, authorizeResourceEditOrDelete } from "@/lib/auth-guard";
import { flushBlogBackendCaches, revalidateFrontendResource } from "@/lib/cache-manager";

// Helper function to convert title to slug
const slugify = (text: string) => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "");
}

// Generate unique slug in database
const generateUniqueSlug = async (title: string): Promise<string> => {
  const baseSlug = slugify(title);
  let slug = baseSlug;
  let counter = 1;
  while (true) {
    const existing = await prisma.blogPost.findUnique({
      where: { slug },
    });
    if (!existing) {
      break;
    }
    slug = `${baseSlug}-${counter}`;
    counter++;
  }
  return slug;
}

const blogsCache = new Map<string, { data: any; ts: number }>();
const BLOGS_CACHE_TTL = 86400000; // 24 hours

export const clearBlogsApiCache = (slug?: string) => {
  if (slug) {
    blogsCache.delete(`slug_${slug.toLowerCase()}`);
  } else {
    blogsCache.clear();
  }
};

export const GET = async (req: Request) => {
  try {
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get("slug");
    const now = Date.now();

    if (slug) {
      const cacheKey = `slug_${slug.toLowerCase()}`;
      if (blogsCache.has(cacheKey)) {
        const cached = blogsCache.get(cacheKey)!;
        if (now - cached.ts < BLOGS_CACHE_TTL) {
          return NextResponse.json(cached.data, {
            headers: {
              "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400",
            },
          });
        }
      }

      const blog = await prisma.blogPost.findUnique({
        where: { slug },
      });
      if (!blog) {
        return NextResponse.json({ error: "Blog post not found" }, { status: 404 });
      }
      if (blog.isDraft || blog.visibility === "private") {
        const authCheck = await authorizeResourceAccess(blog);
        if (authCheck !== true) return authCheck;
      }
      blogsCache.set(cacheKey, { data: blog, ts: now });
      return NextResponse.json(blog, {
        headers: {
          "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400",
        },
      });
    }

    // Check for admin session to determine if drafts can be returned
    let session = null;
    const cookieHeader = req.headers.get("cookie") || "";
    if (cookieHeader) {
      try {
        session = await getSessionCached();
      } catch (e) {
        console.error("Session lookup error in /api/blogs:", e);
      }
    }

    const isDraftParam = searchParams.get("isDraft");
    let whereClause: any = { isDraft: false };

    if (session) {
      if (isDraftParam === "true") {
        whereClause = { isDraft: true };
      } else if (isDraftParam === "false") {
        whereClause = { isDraft: false };
      } else if (isDraftParam === "all") {
        whereClause = {};
      } else {
        // Return all blogs (published & draft) by default for admins on the dashboard
        whereClause = {};
      }
    }

    if (!session && !isDraftParam) {
      const cacheKey = "public_list";
      if (blogsCache.has(cacheKey)) {
        const cached = blogsCache.get(cacheKey)!;
        if (now - cached.ts < BLOGS_CACHE_TTL) {
          return NextResponse.json(cached.data, {
            headers: {
              "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400",
            },
          });
        }
      }
    }

    const blogs = await prisma.blogPost.findMany({
      where: whereClause,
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
        isDraft: true,
        publishedAt: true,
        visibility: true,
        authorId: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    if (!session && !isDraftParam) {
      blogsCache.set("public_list", { data: blogs, ts: now });
    }

    return NextResponse.json(blogs, {
      headers: {
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400",
      },
    });
  } catch (error: any) {
    console.error("API GET /api/blogs error:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch blogs" }, { status: 500 });
  }
}

export const POST = async (req: Request) => {
  try {
    const authResult = await authorizeContentAction();
    if (authResult instanceof NextResponse) {
      return authResult;
    }

    const body = await req.json();
    const {
      title,
      slug: customSlug,
      category,
      state,
      status,
      description,
      telegramLink,
      whatsappLink,
      customLinks,
      metaTitle,
      metaDescription,
      focusKeyword,
      secondaryKeywords,
      tags,
      schema,
    } = body;

    const isDraftPost = body.isDraft !== undefined ? (body.isDraft === true || body.isDraft === "true") : false;

    const finalTitle = (title || "").trim() || (isDraftPost ? "Untitled Draft" : "");

    if (!finalTitle) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    const slug = await generateUniqueSlug(customSlug || finalTitle);

    let customLinksStr = "";
    if (customLinks) {
      customLinksStr = typeof customLinks === "string" ? customLinks : JSON.stringify(customLinks);
    }
    const finalFaqs = typeof body.faqs === "string" ? body.faqs : (body.faqs ? JSON.stringify(body.faqs) : "[]");

    const blog = await prisma.blogPost.create({
      data: {
        isDraft: isDraftPost,
        visibility: body.visibility || "public",
        publishedAt: body.publishedAt ? new Date(body.publishedAt) : new Date(),
        title: finalTitle,
        slug,
        category: category || "blog",
        state: state || "all-india",
        status: status || "NEW",
        description: description || "",
        telegramLink: telegramLink || "",
        whatsappLink: whatsappLink || "",
        customLinks: customLinksStr,
        faqs: finalFaqs,
        metaTitle: metaTitle || "",
        metaDescription: metaDescription || "",
        focusKeyword: focusKeyword || "",
        secondaryKeywords: secondaryKeywords || "",
        tags: tags || "",
        schema: schema || "",
        authorId: authResult.session.user.id,
      },
    });

    flushBlogBackendCaches(blog.slug);
    revalidateFrontendResource("blog", blog.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json(blog, { status: 201 });
  } catch (error: any) {
    console.error("API POST /api/blogs error:", error);
    return NextResponse.json({ error: error.message || "Failed to create blog post" }, { status: 500 });
  }
}

export const PATCH = async (req: Request) => {
  try {
    const session = await getSessionCached();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const body = await req.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json({ error: "Missing required blog ID" }, { status: 400 });
    }

    const existingBlog = await prisma.blogPost.findUnique({
      where: { id },
    });

    if (!existingBlog) {
      return NextResponse.json({ error: "Blog post not found" }, { status: 404 });
    }

    const authCheck = await authorizeResourceEditOrDelete(existingBlog.authorId);
    if (authCheck instanceof NextResponse) {
      return authCheck;
    }

    let slug = existingBlog.slug;
    if (body.slug && body.slug !== existingBlog.slug) {
      slug = await generateUniqueSlug(body.slug);
    } else if (body.title && body.title !== existingBlog.title) {
      slug = await generateUniqueSlug(body.title);
    }

    let customLinksStr = undefined;
    if (body.customLinks !== undefined) {
      customLinksStr = typeof body.customLinks === "string" ? body.customLinks : JSON.stringify(body.customLinks);
    }
    const finalFaqs = body.faqs !== undefined ? (typeof body.faqs === "string" ? body.faqs : JSON.stringify(body.faqs)) : undefined;

    const updatedBlog = await prisma.blogPost.update({
      where: { id },
      data: {
        isDraft: body.isDraft !== undefined ? (body.isDraft === true || body.isDraft === "true") : undefined,
        visibility: body.visibility !== undefined ? body.visibility : undefined,
        publishedAt: body.publishedAt ? new Date(body.publishedAt) : undefined,
        title: body.title !== undefined ? body.title : existingBlog.title,
        slug,
        category: body.category !== undefined ? body.category : existingBlog.category,
        state: body.state !== undefined ? body.state : existingBlog.state,
        status: body.status !== undefined ? body.status : existingBlog.status,
        description: body.description !== undefined ? body.description : existingBlog.description,
        telegramLink: body.telegramLink !== undefined ? body.telegramLink : existingBlog.telegramLink,
        whatsappLink: body.whatsappLink !== undefined ? body.whatsappLink : existingBlog.whatsappLink,
        customLinks: customLinksStr !== undefined ? customLinksStr : existingBlog.customLinks,
        faqs: finalFaqs !== undefined ? finalFaqs : existingBlog.faqs,
        metaTitle: body.metaTitle !== undefined ? body.metaTitle : existingBlog.metaTitle,
        metaDescription: body.metaDescription !== undefined ? body.metaDescription : existingBlog.metaDescription,
        focusKeyword: body.focusKeyword !== undefined ? body.focusKeyword : existingBlog.focusKeyword,
        secondaryKeywords: body.secondaryKeywords !== undefined ? body.secondaryKeywords : existingBlog.secondaryKeywords,
        tags: body.tags !== undefined ? body.tags : existingBlog.tags,
        schema: body.schema !== undefined ? body.schema : existingBlog.schema,
        views: body.views !== undefined ? parseInt(body.views, 10) || 0 : existingBlog.views,
      },
    });

    flushBlogBackendCaches(updatedBlog.slug);
    if (existingBlog.slug !== updatedBlog.slug) {
      flushBlogBackendCaches(existingBlog.slug);
      revalidateFrontendResource("blog", existingBlog.slug).catch(() => {});
    }
    revalidateFrontendResource("blog", updatedBlog.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json(updatedBlog);
  } catch (error: any) {
    console.error("API PATCH /api/blogs error:", error);
    return NextResponse.json({ error: error.message || "Failed to update blog post" }, { status: 500 });
  }
}

export const DELETE = async (req: Request) => {
  try {
    const session = await getSessionCached();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Missing required blog ID" }, { status: 400 });
    }

    const existingBlog = await prisma.blogPost.findUnique({
      where: { id },
    });

    if (!existingBlog) {
      return NextResponse.json({ error: "Blog post not found" }, { status: 404 });
    }

    const authCheck = await authorizeResourceEditOrDelete(existingBlog.authorId);
    if (authCheck instanceof NextResponse) {
      return authCheck;
    }

    await prisma.blogPost.delete({
      where: { id },
    });

    flushBlogBackendCaches(existingBlog.slug);
    revalidateFrontendResource("blog", existingBlog.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json({ message: "Blog post deleted successfully" });
  } catch (error: any) {
    console.error("API DELETE /api/blogs error:", error);
    return NextResponse.json({ error: error.message || "Failed to delete blog post" }, { status: 500 });
  }
}
