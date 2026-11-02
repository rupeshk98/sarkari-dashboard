import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionCached } from "@/lib/auth-cache";
import { authorizeResourceAccess, authorizeContentAction, authorizeResourceEditOrDelete } from "@/lib/auth-guard";
import { flushScholarshipBackendCaches, revalidateFrontendResource } from "@/lib/cache-manager";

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
    const existing = await prisma.scholarship.findUnique({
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

export const clearScholarshipsApiCache = () => {
  // Clears route cache
};

export const GET = async (req: Request) => {
  try {
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get("slug");

    if (slug) {
      const scholarship = await prisma.scholarship.findUnique({
        where: { slug },
      });
      if (!scholarship) {
        return NextResponse.json({ error: "Scholarship post not found" }, { status: 404 });
      }
      const authCheck = await authorizeResourceAccess(scholarship);
      if (authCheck !== true) return authCheck;
      return NextResponse.json(scholarship, {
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
      console.error("Session lookup error in /api/scholarships:", e);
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

    const scholarships = await prisma.scholarship.findMany({
      where: whereClause,
      select: {
        id: true,
        title: true,
        slug: true,
        lastDate: true,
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

    return NextResponse.json(scholarships, {
      headers: {
        "Cache-Control": "no-store, max-age=0, must-revalidate",
      },
    });
  } catch (error: any) {
    console.error("API GET /api/scholarships error:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch scholarships" }, { status: 500 });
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
      provider,
      lastDate,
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
    const finalProvider = (provider || "").trim() || "General Provider";
    const finalLastDate = (lastDate || "").trim() || "As per Rules";

    if (!finalTitle) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const slug = await generateUniqueSlug(customSlug || finalTitle);

    const finalApplyLink = (applyLink || "").trim() || "Coming Soon";
    const finalNotificationPdf = (notificationPdf || "").trim() || "Coming Soon";
    const finalCustomLinks = typeof customLinks === "string" ? customLinks : (customLinks ? JSON.stringify(customLinks) : "[]");
    const finalFaqs = typeof body.faqs === "string" ? body.faqs : (body.faqs ? JSON.stringify(body.faqs) : "[]");

    const scholarship = await prisma.scholarship.create({
      data: {
        isDraft: isDraftPost,
        visibility: body.visibility || "public",
        publishedAt: body.publishedAt ? new Date(body.publishedAt) : new Date(),
        title: finalTitle,
        slug,
        category: category || "current-job",
        state: state || "all-india",
        provider: finalProvider,
        lastDate: finalLastDate,
        status: status || "NEW",
        applyLink: finalApplyLink,
        description: description || "",
        officialWebsite: officialWebsite || "",
        telegramLink: telegramLink || "",
        whatsappLink: whatsappLink || "",
        notificationPdf: finalNotificationPdf,
        examCityDetails: examCityDetails || null,
        examDateNotice: examDateNotice || null,
        customLinks: finalCustomLinks,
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

    flushScholarshipBackendCaches(scholarship.slug);
    revalidateFrontendResource("scholarship", scholarship.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json(scholarship, { status: 201 });
  } catch (error: any) {
    console.error("API POST /api/scholarships error:", error);
    return NextResponse.json({ error: error.message || "Failed to create scholarship post" }, { status: 500 });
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
      return NextResponse.json({ error: "Missing required scholarship ID" }, { status: 400 });
    }

    const existingScholarship = await prisma.scholarship.findUnique({
      where: { id },
    });

    if (!existingScholarship) {
      return NextResponse.json({ error: "Scholarship post not found" }, { status: 404 });
    }

    const authCheck = await authorizeResourceEditOrDelete(existingScholarship.authorId);
    if (authCheck instanceof NextResponse) {
      return authCheck;
    }

    let slug = existingScholarship.slug;
    if (body.slug && body.slug !== existingScholarship.slug) {
      slug = await generateUniqueSlug(body.slug);
    } else if (body.title && body.title !== existingScholarship.title) {
      slug = await generateUniqueSlug(body.title);
    }

    const finalApplyLink = body.applyLink !== undefined ? ((body.applyLink || "").trim() || "Coming Soon") : undefined;
    const finalNotificationPdf = body.notificationPdf !== undefined ? ((body.notificationPdf || "").trim() || "Coming Soon") : undefined;
    const finalCustomLinks = body.customLinks !== undefined ? (typeof body.customLinks === "string" ? body.customLinks : JSON.stringify(body.customLinks)) : undefined;
    const finalFaqs = body.faqs !== undefined ? (typeof body.faqs === "string" ? body.faqs : JSON.stringify(body.faqs)) : undefined;

    const updatedScholarship = await prisma.scholarship.update({
      where: { id },
      data: {
        isDraft: body.isDraft !== undefined ? (body.isDraft === true || body.isDraft === "true") : undefined,
        visibility: body.visibility !== undefined ? body.visibility : undefined,
        publishedAt: body.publishedAt ? new Date(body.publishedAt) : undefined,
        title: body.title !== undefined ? body.title : existingScholarship.title,
        slug,
        category: body.category,
        state: body.state,
        provider: body.provider !== undefined ? body.provider : existingScholarship.provider,
        lastDate: body.lastDate !== undefined ? body.lastDate : existingScholarship.lastDate,
        status: body.status !== undefined ? body.status : existingScholarship.status,
        applyLink: finalApplyLink !== undefined ? finalApplyLink : existingScholarship.applyLink,
        description: body.description !== undefined ? body.description : existingScholarship.description,
        officialWebsite: body.officialWebsite !== undefined ? body.officialWebsite : existingScholarship.officialWebsite,
        telegramLink: body.telegramLink !== undefined ? body.telegramLink : existingScholarship.telegramLink,
        whatsappLink: body.whatsappLink !== undefined ? body.whatsappLink : existingScholarship.whatsappLink,
        notificationPdf: finalNotificationPdf !== undefined ? finalNotificationPdf : existingScholarship.notificationPdf,
        examCityDetails: body.examCityDetails !== undefined ? (body.examCityDetails || null) : undefined,
        examDateNotice: body.examDateNotice !== undefined ? (body.examDateNotice || null) : undefined,
        customLinks: finalCustomLinks !== undefined ? finalCustomLinks : existingScholarship.customLinks,
        faqs: finalFaqs !== undefined ? finalFaqs : existingScholarship.faqs,
        metaTitle: body.metaTitle !== undefined ? body.metaTitle : existingScholarship.metaTitle,
        metaDescription: body.metaDescription !== undefined ? body.metaDescription : existingScholarship.metaDescription,
        focusKeyword: body.focusKeyword !== undefined ? body.focusKeyword : existingScholarship.focusKeyword,
        secondaryKeywords: body.secondaryKeywords !== undefined ? body.secondaryKeywords : existingScholarship.secondaryKeywords,
        tags: body.tags !== undefined ? body.tags : existingScholarship.tags,
        schema: body.schema !== undefined ? body.schema : existingScholarship.schema,
        views: body.views !== undefined ? parseInt(body.views, 10) || 0 : existingScholarship.views,
      },
    });

    flushScholarshipBackendCaches(updatedScholarship.slug);
    if (existingScholarship.slug !== updatedScholarship.slug) {
      flushScholarshipBackendCaches(existingScholarship.slug);
      revalidateFrontendResource("scholarship", existingScholarship.slug).catch(() => {});
    }
    revalidateFrontendResource("scholarship", updatedScholarship.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json(updatedScholarship);
  } catch (error: any) {
    console.error("API PATCH /api/scholarships error:", error);
    return NextResponse.json({ error: error.message || "Failed to update scholarship post" }, { status: 500 });
  }
}

export const DELETE = async (req: Request) => {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Missing required scholarship ID" }, { status: 400 });
    }

    const existingScholarship = await prisma.scholarship.findUnique({
      where: { id },
    });

    if (!existingScholarship) {
      return NextResponse.json({ error: "Scholarship post not found" }, { status: 404 });
    }

    const authCheck = await authorizeResourceEditOrDelete(existingScholarship.authorId);
    if (authCheck instanceof NextResponse) {
      return authCheck;
    }

    await prisma.scholarship.delete({
      where: { id },
    });

    flushScholarshipBackendCaches(existingScholarship.slug);
    revalidateFrontendResource("scholarship", existingScholarship.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json({ success: true, message: "Scholarship post deleted successfully" });
  } catch (error: any) {
    console.error("API DELETE /api/scholarships error:", error);
    return NextResponse.json({ error: error.message || "Failed to delete scholarship post" }, { status: 500 });
  }
}
