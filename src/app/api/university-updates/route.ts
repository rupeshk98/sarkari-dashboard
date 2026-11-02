import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionCached } from "@/lib/auth-cache";
import { authorizeResourceAccess, authorizeContentAction, authorizeResourceEditOrDelete } from "@/lib/auth-guard";
import { flushUniversityUpdateBackendCaches, revalidateFrontendResource } from "@/lib/cache-manager";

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
    const existing = await prisma.universityUpdate.findUnique({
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

export const clearUniversityUpdatesApiCache = () => {
  // Clears route cache
};

export const GET = async (req: Request) => {
  try {
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get("slug");

    if (slug) {
      const update = await prisma.universityUpdate.findUnique({
        where: { slug },
      });
      if (!update) {
        return NextResponse.json({ error: "University update not found" }, { status: 404 });
      }
      const authCheck = await authorizeResourceAccess(update);
      if (authCheck !== true) return authCheck;
      return NextResponse.json(update, {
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
      console.error("Session lookup error in /api/university-updates:", e);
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

    const updates = await prisma.universityUpdate.findMany({
      where: whereClause,
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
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

    return NextResponse.json(updates, {
      headers: {
        "Cache-Control": "no-store, max-age=0, must-revalidate",
      },
    });
  } catch (error: any) {
    console.error("API GET /api/university-updates error:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch university updates" }, { status: 500 });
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
      university,
      status,
      link,
      description,
      officialWebsite,
      telegramLink,
      whatsappLink,
      notificationPdf,
      notificationLink,
      downloadAdmitCard,
      downloadTimeTable,
      downloadResult,
      downloadHallTicket,
      downloadDateSheet,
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
    const finalUniversity = (university || "").trim() || "General University";

    if (!finalTitle) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const slug = await generateUniqueSlug(customSlug || finalTitle);

    const finalLink = typeof link === "string" ? (link.trim() || "Coming Soon") : (link ? JSON.stringify(link) : "[]");
    const finalNotificationPdf = (notificationPdf || notificationLink || "").trim() || "Coming Soon";
    const finalDownloadAdmitCard = (downloadAdmitCard || "").trim() || "Coming Soon";
    const finalDownloadTimeTable = (downloadTimeTable || "").trim() || "Coming Soon";
    const finalDownloadResult = typeof downloadResult === "string" ? downloadResult : (downloadResult ? JSON.stringify(downloadResult) : "[]");
    const finalDownloadHallTicket = (downloadHallTicket || "").trim() || "Coming Soon";
    const finalDownloadDateSheet = (downloadDateSheet || "").trim() || "Coming Soon";
    const finalCustomLinks = typeof customLinks === "string" ? customLinks : (customLinks ? JSON.stringify(customLinks) : "[]");
    const finalFaqs = typeof body.faqs === "string" ? body.faqs : (body.faqs ? JSON.stringify(body.faqs) : "[]");

    const update = await prisma.universityUpdate.create({
      data: {
        isDraft: isDraftPost,
        visibility: body.visibility || "public",
        publishedAt: body.publishedAt ? new Date(body.publishedAt) : new Date(),
        title: finalTitle,
        slug,
        category: category || "current-job",
        state: state || "all-india",
        university: finalUniversity,
        status: status || "NEW",
        link: finalLink,
        description: description || "",
        officialWebsite: officialWebsite || "",
        telegramLink: telegramLink || "",
        whatsappLink: whatsappLink || "",
        notificationPdf: finalNotificationPdf,
        downloadAdmitCard: finalDownloadAdmitCard,
        downloadTimeTable: finalDownloadTimeTable,
        downloadResult: finalDownloadResult,
        downloadHallTicket: finalDownloadHallTicket,
        downloadDateSheet: finalDownloadDateSheet,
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

    flushUniversityUpdateBackendCaches(update.slug);
    revalidateFrontendResource("university-update", update.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json(update, { status: 201 });
  } catch (error: any) {
    console.error("API POST /api/university-updates error:", error);
    return NextResponse.json({ error: error.message || "Failed to create university update" }, { status: 500 });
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
      return NextResponse.json({ error: "Missing required university update ID" }, { status: 400 });
    }

    const existingUpdate = await prisma.universityUpdate.findUnique({
      where: { id },
    });

    if (!existingUpdate) {
      return NextResponse.json({ error: "University update not found" }, { status: 404 });
    }

    const authCheck = await authorizeResourceEditOrDelete(existingUpdate.authorId);
    if (authCheck instanceof NextResponse) {
      return authCheck;
    }

    let slug = existingUpdate.slug;
    if (body.slug && body.slug !== existingUpdate.slug) {
      slug = await generateUniqueSlug(body.slug);
    } else if (body.title && body.title !== existingUpdate.title) {
      slug = await generateUniqueSlug(body.title);
    }

    const finalLink = body.link !== undefined ? (typeof body.link === "string" ? (body.link.trim() || "Coming Soon") : JSON.stringify(body.link)) : undefined;
    const finalNotificationPdf = body.notificationPdf !== undefined ? ((body.notificationPdf || "").trim() || "Coming Soon") : (body.notificationLink !== undefined ? ((body.notificationLink || "").trim() || "Coming Soon") : undefined);
    const finalDownloadAdmitCard = body.downloadAdmitCard !== undefined ? ((body.downloadAdmitCard || "").trim() || "Coming Soon") : undefined;
    const finalDownloadTimeTable = body.downloadTimeTable !== undefined ? ((body.downloadTimeTable || "").trim() || "Coming Soon") : undefined;
    const finalDownloadResult = body.downloadResult !== undefined ? (typeof body.downloadResult === "string" ? body.downloadResult : JSON.stringify(body.downloadResult)) : undefined;
    const finalDownloadHallTicket = body.downloadHallTicket !== undefined ? ((body.downloadHallTicket || "").trim() || "Coming Soon") : undefined;
    const finalDownloadDateSheet = body.downloadDateSheet !== undefined ? ((body.downloadDateSheet || "").trim() || "Coming Soon") : undefined;
    const finalCustomLinks = body.customLinks !== undefined ? (typeof body.customLinks === "string" ? body.customLinks : JSON.stringify(body.customLinks)) : undefined;
    const finalFaqs = body.faqs !== undefined ? (typeof body.faqs === "string" ? body.faqs : JSON.stringify(body.faqs)) : undefined;

    const updatedUpdate = await prisma.universityUpdate.update({
      where: { id },
      data: {
        isDraft: body.isDraft !== undefined ? (body.isDraft === true || body.isDraft === "true") : undefined,
        visibility: body.visibility !== undefined ? body.visibility : undefined,
        publishedAt: body.publishedAt ? new Date(body.publishedAt) : undefined,
        title: body.title !== undefined ? body.title : existingUpdate.title,
        slug,
        category: body.category,
        state: body.state,
        university: body.university !== undefined ? body.university : existingUpdate.university,
        status: body.status !== undefined ? body.status : existingUpdate.status,
        link: finalLink,
        description: body.description !== undefined ? body.description : existingUpdate.description,
        officialWebsite: body.officialWebsite !== undefined ? body.officialWebsite : existingUpdate.officialWebsite,
        telegramLink: body.telegramLink !== undefined ? body.telegramLink : existingUpdate.telegramLink,
        whatsappLink: body.whatsappLink !== undefined ? body.whatsappLink : existingUpdate.whatsappLink,
        notificationPdf: finalNotificationPdf,
        downloadAdmitCard: finalDownloadAdmitCard,
        downloadTimeTable: finalDownloadTimeTable,
        downloadResult: finalDownloadResult,
        downloadHallTicket: finalDownloadHallTicket,
        downloadDateSheet: finalDownloadDateSheet,
        examCityDetails: body.examCityDetails !== undefined ? (body.examCityDetails || null) : undefined,
        examDateNotice: body.examDateNotice !== undefined ? (body.examDateNotice || null) : undefined,
        customLinks: finalCustomLinks,
        faqs: finalFaqs,
        metaTitle: body.metaTitle !== undefined ? body.metaTitle : existingUpdate.metaTitle,
        metaDescription: body.metaDescription !== undefined ? body.metaDescription : existingUpdate.metaDescription,
        focusKeyword: body.focusKeyword !== undefined ? body.focusKeyword : existingUpdate.focusKeyword,
        secondaryKeywords: body.secondaryKeywords !== undefined ? body.secondaryKeywords : existingUpdate.secondaryKeywords,
        tags: body.tags !== undefined ? body.tags : existingUpdate.tags,
        schema: body.schema !== undefined ? body.schema : existingUpdate.schema,
        views: body.views !== undefined ? parseInt(body.views, 10) || 0 : existingUpdate.views,
      },
    });

    flushUniversityUpdateBackendCaches(updatedUpdate.slug);
    if (existingUpdate.slug !== updatedUpdate.slug) {
      flushUniversityUpdateBackendCaches(existingUpdate.slug);
      revalidateFrontendResource("university-update", existingUpdate.slug).catch(() => {});
    }
    revalidateFrontendResource("university-update", updatedUpdate.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json(updatedUpdate);
  } catch (error: any) {
    console.error("API PATCH /api/university-updates error:", error);
    return NextResponse.json({ error: error.message || "Failed to update university update" }, { status: 500 });
  }
}

export const DELETE = async (req: Request) => {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Missing required university update ID" }, { status: 400 });
    }

    const existingUpdate = await prisma.universityUpdate.findUnique({
      where: { id },
    });

    if (!existingUpdate) {
      return NextResponse.json({ error: "University update not found" }, { status: 404 });
    }

    const authCheck = await authorizeResourceEditOrDelete(existingUpdate.authorId);
    if (authCheck instanceof NextResponse) {
      return authCheck;
    }

    await prisma.universityUpdate.delete({
      where: { id },
    });

    flushUniversityUpdateBackendCaches(existingUpdate.slug);
    revalidateFrontendResource("university-update", existingUpdate.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json({ success: true, message: "University update deleted successfully" });
  } catch (error: any) {
    console.error("API DELETE /api/university-updates error:", error);
    return NextResponse.json({ error: error.message || "Failed to delete university update" }, { status: 500 });
  }
}
