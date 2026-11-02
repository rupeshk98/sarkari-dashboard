import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionCached } from "@/lib/auth-cache";
import { authorizeResourceAccess, authorizeContentAction, authorizeResourceEditOrDelete } from "@/lib/auth-guard";
import { flushSyllabusBackendCaches, revalidateFrontendResource } from "@/lib/cache-manager";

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
    const existing = await prisma.syllabus.findUnique({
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

export const clearSyllabusApiCache = () => {
  // Clears route cache
};

export const GET = async (req: Request) => {
  try {
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get("slug");

    if (slug) {
      const syllabus = await prisma.syllabus.findUnique({
        where: { slug },
      });
      if (!syllabus) {
        return NextResponse.json({ error: "Syllabus not found" }, { status: 404 });
      }
      const authCheck = await authorizeResourceAccess(syllabus);
      if (authCheck !== true) return authCheck;
      return NextResponse.json(syllabus, {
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
      console.error("Session lookup error in /api/syllabus:", e);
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

    const syllabus = await prisma.syllabus.findMany({
      where: whereClause,
      select: {
        id: true,
        title: true,
        slug: true,
        examType: true,
        status: true,
        pdfLink: true,
        views: true,
        description: true,
        officialWebsite: true,
        telegramLink: true,
        whatsappLink: true,
        notificationPdf: true,
        applyLink: true,
        applicantLogin: true,
        answerKey: true,
        prospectus: true,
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

    return NextResponse.json(syllabus, {
      headers: {
        "Cache-Control": "no-store, max-age=0, must-revalidate",
      },
    });
  } catch (error: any) {
    console.error("GET /api/syllabus error:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch syllabus data" }, { status: 500 });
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
      examType,
      status,
      pdfLink,
      description,
      officialWebsiteLink,
      telegramLink,
      whatsappLink,
      notificationLink,
      notificationPdf,
      applyLink,
      applicantLogin,
      answerKey,
      prospectus,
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
    const finalExamType = (examType || "").trim() || "General Syllabus";

    if (!finalTitle) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const slug = await generateUniqueSlug(customSlug || finalTitle);

    // Apply "Coming Soon" default logic for empty/missing link values
    const finalApplyLink = (applyLink || "").trim() || "Coming Soon";
    const finalApplicantLogin = (applicantLogin || "").trim() || "Coming Soon";
    const finalNotificationPdf = (notificationLink || notificationPdf || "").trim() || "Coming Soon";
    const finalPdfLink = (pdfLink || "").trim() || "Coming Soon";
    const finalAnswerKey = (answerKey || "").trim() || "Coming Soon";
    const finalProspectus = (prospectus || "").trim() || "Coming Soon";
    const finalCustomLinks = typeof customLinks === "string" ? customLinks : (customLinks ? JSON.stringify(customLinks) : "[]");
    const finalFaqs = typeof body.faqs === "string" ? body.faqs : (body.faqs ? JSON.stringify(body.faqs) : "[]");

    const syllabus = await prisma.syllabus.create({
      data: {
        isDraft: isDraftPost,
        visibility: body.visibility || "public",
        publishedAt: body.publishedAt ? new Date(body.publishedAt) : new Date(),
        title: finalTitle,
        slug,
        category: category || "current-job",
        state: state || "all-india",
        examType: finalExamType,
        status: status !== undefined ? status : "NEW",
        pdfLink: finalPdfLink,
        description: description || "",
        officialWebsite: officialWebsiteLink || "",
        telegramLink: telegramLink || "",
        whatsappLink: whatsappLink || "",
        notificationPdf: finalNotificationPdf,
        applyLink: finalApplyLink,
        applicantLogin: finalApplicantLogin,
        answerKey: finalAnswerKey,
        prospectus: finalProspectus,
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

    clearSyllabusApiCache();
    flushSyllabusBackendCaches(syllabus.slug);
    revalidateFrontendResource("syllabus", syllabus.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json(syllabus, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to create syllabus" }, { status: 500 });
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
      return NextResponse.json({ error: "Missing required syllabus ID" }, { status: 400 });
    }

    const existingSyllabus = await prisma.syllabus.findUnique({
      where: { id },
    });

    if (!existingSyllabus) {
      return NextResponse.json({ error: "Syllabus not found" }, { status: 404 });
    }

    const authCheck = await authorizeResourceEditOrDelete(existingSyllabus.authorId);
    if (authCheck instanceof NextResponse) {
      return authCheck;
    }

    let slug = existingSyllabus.slug;
    if (body.slug && body.slug !== existingSyllabus.slug) {
      slug = await generateUniqueSlug(body.slug);
    } else if (body.title && body.title !== existingSyllabus.title) {
      slug = await generateUniqueSlug(body.title);
    }

    // Apply "Coming Soon" default logic for empty/missing link values
    const finalApplyLink = body.applyLink !== undefined ? ((body.applyLink || "").trim() || "Coming Soon") : undefined;
    const finalApplicantLogin = body.applicantLogin !== undefined ? ((body.applicantLogin || "").trim() || "Coming Soon") : undefined;
    const finalNotificationPdf = body.notificationLink !== undefined ? ((body.notificationLink || "").trim() || "Coming Soon") : (body.notificationPdf !== undefined ? ((body.notificationPdf || "").trim() || "Coming Soon") : undefined);
    const finalPdfLink = body.pdfLink !== undefined ? ((body.pdfLink || "").trim() || "Coming Soon") : undefined;
    const finalAnswerKey = body.answerKey !== undefined ? ((body.answerKey || "").trim() || "Coming Soon") : undefined;
    const finalProspectus = body.prospectus !== undefined ? ((body.prospectus || "").trim() || "Coming Soon") : undefined;
    const finalCustomLinks = body.customLinks !== undefined ? (typeof body.customLinks === "string" ? body.customLinks : JSON.stringify(body.customLinks)) : undefined;
    const finalFaqs = body.faqs !== undefined ? (typeof body.faqs === "string" ? body.faqs : JSON.stringify(body.faqs)) : undefined;

    const updatedSyllabus = await prisma.syllabus.update({
      where: { id },
      data: {
        isDraft: body.isDraft !== undefined ? (body.isDraft === true || body.isDraft === "true") : undefined,
        visibility: body.visibility !== undefined ? body.visibility : undefined,
        publishedAt: body.publishedAt ? new Date(body.publishedAt) : undefined,
        title: body.title,
        slug,
        category: body.category,
        state: body.state,
        examType: body.examType,
        status: body.status,
        pdfLink: finalPdfLink,
        description: body.description,
        officialWebsite: body.officialWebsiteLink !== undefined ? body.officialWebsiteLink : body.officialWebsite,
        telegramLink: body.telegramLink,
        whatsappLink: body.whatsappLink,
        notificationPdf: finalNotificationPdf,
        applyLink: finalApplyLink,
        applicantLogin: finalApplicantLogin,
        answerKey: finalAnswerKey,
        prospectus: finalProspectus,
        examCityDetails: body.examCityDetails !== undefined ? (body.examCityDetails || null) : undefined,
        examDateNotice: body.examDateNotice !== undefined ? (body.examDateNotice || null) : undefined,
        customLinks: finalCustomLinks,
        faqs: finalFaqs,
        metaTitle: body.metaTitle,
        metaDescription: body.metaDescription,
        focusKeyword: body.focusKeyword,
        secondaryKeywords: body.secondaryKeywords,
        tags: body.tags,
        schema: body.schema,
      },
    });

    clearSyllabusApiCache();
    flushSyllabusBackendCaches(updatedSyllabus.slug);
    if (existingSyllabus.slug !== updatedSyllabus.slug) {
      flushSyllabusBackendCaches(existingSyllabus.slug);
      revalidateFrontendResource("syllabus", existingSyllabus.slug).catch(() => {});
    }
    revalidateFrontendResource("syllabus", updatedSyllabus.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json(updatedSyllabus);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to update syllabus" }, { status: 500 });
  }
}

export const DELETE = async (req: Request) => {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Missing required syllabus ID" }, { status: 400 });
    }

    const existingSyllabus = await prisma.syllabus.findUnique({
      where: { id },
    });

    if (!existingSyllabus) {
      return NextResponse.json({ error: "Syllabus not found" }, { status: 404 });
    }

    const authCheck = await authorizeResourceEditOrDelete(existingSyllabus.authorId);
    if (authCheck instanceof NextResponse) {
      return authCheck;
    }

    await prisma.syllabus.delete({
      where: { id },
    });

    clearSyllabusApiCache();
    flushSyllabusBackendCaches(existingSyllabus.slug);
    revalidateFrontendResource("syllabus", existingSyllabus.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json({ success: true, message: "Syllabus deleted successfully" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to delete syllabus" }, { status: 500 });
  }
}
