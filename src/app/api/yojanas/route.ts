import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionCached } from "@/lib/auth-cache";
import { authorizeResourceAccess, authorizeContentAction, authorizeResourceEditOrDelete } from "@/lib/auth-guard";
import { flushYojanaBackendCaches, revalidateFrontendResource } from "@/lib/cache-manager";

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
    const existing = await prisma.sarkariYojana.findUnique({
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

export const dynamic = "force-dynamic";

export const clearYojanasApiCache = () => {
  // Clears route cache
};

export const GET = async (req: Request) => {
  try {
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get("slug");

    if (slug) {
      const yojana = await prisma.sarkariYojana.findUnique({
        where: { slug },
      });
      if (!yojana) {
        return NextResponse.json({ error: "Sarkari Yojana not found" }, { status: 404 });
      }
      const authCheck = await authorizeResourceAccess(yojana);
      if (authCheck !== true) return authCheck;
      return NextResponse.json(yojana, {
        headers: {
          "Cache-Control": "no-store, max-age=0, must-revalidate",
        },
      });
    }

    // Check for admin session to determine if drafts can be returned
    let session = null;
    try {
      session = await getSessionCached();
    } catch (e) {
      console.error("Session lookup error in /api/yojanas:", e);
    }

    const isDraftParam = searchParams.get("isDraft");
    let whereClause: any = {};

    if (!session) {
      whereClause = { isDraft: false };
    } else {
      if (isDraftParam === "true") {
        whereClause = { isDraft: true };
      } else if (isDraftParam === "false") {
        whereClause = { isDraft: false };
      } else if (isDraftParam === "all") {
        whereClause = {};
      } else {
        whereClause = {};
      }
    }

    const yojanas = await prisma.sarkariYojana.findMany({
      where: whereClause,
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        applyLink: true,
        views: true,
        description: true,
        officialWebsite: true,
        telegramLink: true,
        whatsappLink: true,
        notificationPdf: true,
        customLinks: true,
        createdAt: true,
        updatedAt: true,
        category: true,
        state: true,
        isDraft: true,
        publishedAt: true,
        visibility: true,
        authorId: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(yojanas, {
      headers: {
        "Cache-Control": "no-store, max-age=0, must-revalidate",
      },
    });
  } catch (error: any) {
    console.error("API GET /api/yojanas error:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch Sarkari Yojanas" }, { status: 500 });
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
      authority,
      status,
      applyLink,
      description,
      officialWebsite,
      telegramLink,
      whatsappLink,
      notificationPdf,
      examCityDetails,
      examDateNotice,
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
    const finalAuthority = (authority || "").trim() || "Government Authority";

    if (!finalTitle) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const slug = await generateUniqueSlug(customSlug || finalTitle);

    const sanitizeLink = (url: string | undefined | null) => {
      if (!url || url.trim() === "") return "Coming Soon";
      return url.trim();
    };

    let customLinksStr = "";
    if (customLinks) {
      customLinksStr = typeof customLinks === "string" ? customLinks : JSON.stringify(customLinks);
    }
    const finalFaqs = typeof body.faqs === "string" ? body.faqs : (body.faqs ? JSON.stringify(body.faqs) : "[]");

    const yojana = await prisma.sarkariYojana.create({
      data: {
        isDraft: isDraftPost,
        visibility: body.visibility || "public",
        publishedAt: body.publishedAt ? new Date(body.publishedAt) : new Date(),
        title: finalTitle,
        slug,
        category: category || "current-job",
        state: state || "all-india",
        authority: finalAuthority,
        status: status || "NEW",
        applyLink: sanitizeLink(applyLink),
        description: description || "",
        officialWebsite: officialWebsite || "",
        telegramLink: telegramLink || "",
        whatsappLink: whatsappLink || "",
        notificationPdf: sanitizeLink(notificationPdf),
        examCityDetails: (examCityDetails || "").trim() || null,
        examDateNotice: (examDateNotice || "").trim() || null,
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

    flushYojanaBackendCaches(yojana.slug);
    revalidateFrontendResource("yojana", yojana.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json(yojana, { status: 201 });
  } catch (error: any) {
    console.error("API POST /api/yojanas error:", error);
    return NextResponse.json({ error: error.message || "Failed to create Sarkari Yojana" }, { status: 500 });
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
      return NextResponse.json({ error: "Missing required Yojana ID" }, { status: 400 });
    }

    const existingYojana = await prisma.sarkariYojana.findUnique({
      where: { id },
    });

    if (!existingYojana) {
      return NextResponse.json({ error: "Sarkari Yojana not found" }, { status: 404 });
    }

    const authCheck = await authorizeResourceEditOrDelete(existingYojana.authorId);
    if (authCheck instanceof NextResponse) {
      return authCheck;
    }

    let slug = existingYojana.slug;
    if (body.slug && body.slug !== existingYojana.slug) {
      slug = await generateUniqueSlug(body.slug);
    } else if (body.title && body.title !== existingYojana.title) {
      slug = await generateUniqueSlug(body.title);
    }

    const sanitizeLink = (url: string | undefined | null) => {
      if (url === undefined) return undefined;
      if (!url || url.trim() === "") return "Coming Soon";
      return url.trim();
    };

    let customLinksStr = undefined;
    if (body.customLinks !== undefined) {
      customLinksStr = typeof body.customLinks === "string" ? body.customLinks : JSON.stringify(body.customLinks);
    }
    const finalFaqs = body.faqs !== undefined ? (typeof body.faqs === "string" ? body.faqs : JSON.stringify(body.faqs)) : undefined;

    const updatedYojana = await prisma.sarkariYojana.update({
      where: { id },
      data: {
        isDraft: body.isDraft !== undefined ? (body.isDraft === true || body.isDraft === "true") : undefined,
        visibility: body.visibility !== undefined ? body.visibility : undefined,
        publishedAt: body.publishedAt ? new Date(body.publishedAt) : undefined,
        title: body.title !== undefined ? body.title : existingYojana.title,
        slug,
        category: body.category,
        state: body.state,
        authority: body.authority !== undefined ? body.authority : existingYojana.authority,
        status: body.status !== undefined ? body.status : existingYojana.status,
        applyLink: sanitizeLink(body.applyLink),
        description: body.description !== undefined ? body.description : existingYojana.description,
        officialWebsite: body.officialWebsite !== undefined ? body.officialWebsite : existingYojana.officialWebsite,
        telegramLink: body.telegramLink !== undefined ? body.telegramLink : existingYojana.telegramLink,
        whatsappLink: body.whatsappLink !== undefined ? body.whatsappLink : existingYojana.whatsappLink,
        notificationPdf: sanitizeLink(body.notificationPdf),
        examCityDetails: body.examCityDetails !== undefined ? ((body.examCityDetails || "").trim() || null) : undefined,
        examDateNotice: body.examDateNotice !== undefined ? ((body.examDateNotice || "").trim() || null) : undefined,
        customLinks: customLinksStr !== undefined ? customLinksStr : existingYojana.customLinks,
        faqs: finalFaqs !== undefined ? finalFaqs : existingYojana.faqs,
        metaTitle: body.metaTitle !== undefined ? body.metaTitle : existingYojana.metaTitle,
        metaDescription: body.metaDescription !== undefined ? body.metaDescription : existingYojana.metaDescription,
        focusKeyword: body.focusKeyword !== undefined ? body.focusKeyword : existingYojana.focusKeyword,
        secondaryKeywords: body.secondaryKeywords !== undefined ? body.secondaryKeywords : existingYojana.secondaryKeywords,
        tags: body.tags !== undefined ? body.tags : existingYojana.tags,
        schema: body.schema !== undefined ? body.schema : existingYojana.schema,
        views: body.views !== undefined ? parseInt(body.views, 10) || 0 : existingYojana.views,
      },
    });

    flushYojanaBackendCaches(updatedYojana.slug);
    if (existingYojana.slug !== updatedYojana.slug) {
      flushYojanaBackendCaches(existingYojana.slug);
      revalidateFrontendResource("yojana", existingYojana.slug).catch(() => {});
    }
    revalidateFrontendResource("yojana", updatedYojana.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json(updatedYojana);
  } catch (error: any) {
    console.error("API PATCH /api/yojanas error:", error);
    return NextResponse.json({ error: error.message || "Failed to update Sarkari Yojana" }, { status: 500 });
  }
}

export const DELETE = async (req: Request) => {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Missing required Yojana ID" }, { status: 400 });
    }

    const existingYojana = await prisma.sarkariYojana.findUnique({
      where: { id },
    });

    if (!existingYojana) {
      return NextResponse.json({ error: "Sarkari Yojana not found" }, { status: 404 });
    }

    const authCheck = await authorizeResourceEditOrDelete(existingYojana.authorId);
    if (authCheck instanceof NextResponse) {
      return authCheck;
    }

    await prisma.sarkariYojana.delete({
      where: { id },
    });

    flushYojanaBackendCaches(existingYojana.slug);
    revalidateFrontendResource("yojana", existingYojana.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json({ success: true, message: "Sarkari Yojana deleted successfully" });
  } catch (error: any) {
    console.error("API DELETE /api/yojanas error:", error);
    return NextResponse.json({ error: error.message || "Failed to delete Sarkari Yojana" }, { status: 500 });
  }
}
