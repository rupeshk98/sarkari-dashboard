import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionCached } from "@/lib/auth-cache";
import { authorizeResourceAccess, authorizeContentAction, authorizeResourceEditOrDelete } from "@/lib/auth-guard";
import { flushAnswerKeyBackendCaches, revalidateFrontendResource } from "@/lib/cache-manager";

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
    const existing = await prisma.answerKey.findUnique({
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

export const clearAnswerKeysApiCache = () => {
  // Clears route cache
};

export const GET = async (req: Request) => {
  try {
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get("slug");

    if (slug) {
      const answerKey = await prisma.answerKey.findUnique({
        where: { slug },
      });
      if (!answerKey) {
        return NextResponse.json({ error: "Answer Key not found" }, { status: 404 });
      }
      const authCheck = await authorizeResourceAccess(answerKey);
      if (authCheck !== true) return authCheck;
      return NextResponse.json(answerKey, {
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
      console.error("Session lookup error in /api/answer-keys:", e);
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

    const answerKeys = await prisma.answerKey.findMany({
      where: whereClause,
      select: {
        id: true,
        title: true,
        slug: true,
        examDate: true,
        status: true,
        downloadLink: true,
        views: true,
        description: true,
        officialWebsite: true,
        telegramLink: true,
        whatsappLink: true,
        notificationPdf: true,
        applyLink: true,
        applicantLogin: true,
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

    return NextResponse.json(answerKeys, {
      headers: {
        "Cache-Control": "no-store, max-age=0, must-revalidate",
      },
    });
  } catch (error: any) {
    console.error("GET /api/answer-keys error:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch answer keys" }, { status: 500 });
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
      examDate,
      status,
      downloadLink,
      description,
      officialWebsiteLink,
      telegramLink,
      whatsappLink,
      notificationLink,
      notificationPdf,
      applyLink,
      applicantLogin,
      prospectus,
      dateExtendNotice,
      writtenExamFinalAnswerKey,
      writtenExamFinalAnswerKeyNotice,
      writtenExamAnswerKey,
      writtenExamAnswerKeyNotice,
      answerKeyNotice,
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
    const finalExamDate = (examDate || "").trim() || "As per Rules";

    if (!finalTitle) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const slug = await generateUniqueSlug(customSlug || finalTitle);

    const finalDownloadLink = (downloadLink || "").trim() || "Coming Soon";
    const finalNotificationPdf = (notificationLink || notificationPdf || "").trim() || "Coming Soon";
    const finalApplyLink = (applyLink || "").trim() || "Coming Soon";
    const finalApplicantLogin = (applicantLogin || "").trim() || "Coming Soon";
    const finalProspectus = (prospectus || "").trim() || "Coming Soon";
    const finalDateExtendNotice = (dateExtendNotice || "").trim() || "Coming Soon";
    const finalWrittenExamFinalAnswerKey = (writtenExamFinalAnswerKey || "").trim() || "Coming Soon";
    const finalWrittenExamFinalAnswerKeyNotice = (writtenExamFinalAnswerKeyNotice || "").trim() || "Coming Soon";
    const finalWrittenExamAnswerKey = (writtenExamAnswerKey || "").trim() || "Coming Soon";
    const finalWrittenExamAnswerKeyNotice = (writtenExamAnswerKeyNotice || "").trim() || "Coming Soon";
    const finalAnswerKeyNotice = (answerKeyNotice || "").trim() || "Coming Soon";
    const finalCustomLinks = typeof customLinks === "string" ? customLinks : (customLinks ? JSON.stringify(customLinks) : "[]");
    const finalFaqs = typeof body.faqs === "string" ? body.faqs : (body.faqs ? JSON.stringify(body.faqs) : "[]");

    const key = await prisma.answerKey.create({
      data: {
        isDraft: isDraftPost,
        visibility: body.visibility || "public",
        publishedAt: body.publishedAt ? new Date(body.publishedAt) : new Date(),
        title: finalTitle,
        slug,
        category: category || "current-job",
        state: state || "all-india",
        examDate: finalExamDate,
        status: status !== undefined ? status : "NEW",
        downloadLink: finalDownloadLink,
        description: description || "",
        officialWebsite: officialWebsiteLink || "",
        telegramLink: telegramLink || "",
        whatsappLink: whatsappLink || "",
        notificationPdf: finalNotificationPdf,
        applyLink: finalApplyLink,
        applicantLogin: finalApplicantLogin,
        prospectus: finalProspectus,
        dateExtendNotice: finalDateExtendNotice,
        writtenExamFinalAnswerKey: finalWrittenExamFinalAnswerKey,
        writtenExamFinalAnswerKeyNotice: finalWrittenExamFinalAnswerKeyNotice,
        writtenExamAnswerKey: finalWrittenExamAnswerKey,
        writtenExamAnswerKeyNotice: finalWrittenExamAnswerKeyNotice,
        answerKeyNotice: finalAnswerKeyNotice,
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

    flushAnswerKeyBackendCaches(key.slug);
    revalidateFrontendResource("answer-key", key.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json(key, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to create answer key" }, { status: 500 });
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
      return NextResponse.json({ error: "Missing required answer key ID" }, { status: 400 });
    }

    const existingAnswerKey = await prisma.answerKey.findUnique({
      where: { id },
    });

    if (!existingAnswerKey) {
      return NextResponse.json({ error: "Answer Key not found" }, { status: 404 });
    }

    const authCheck = await authorizeResourceEditOrDelete(existingAnswerKey.authorId);
    if (authCheck instanceof NextResponse) {
      return authCheck;
    }

    let slug = existingAnswerKey.slug;
    if (body.slug && body.slug !== existingAnswerKey.slug) {
      slug = await generateUniqueSlug(body.slug);
    } else if (body.title && body.title !== existingAnswerKey.title) {
      slug = await generateUniqueSlug(body.title);
    }

    const finalDownloadLink = body.downloadLink !== undefined ? ((body.downloadLink || "").trim() || "Coming Soon") : undefined;
    const finalNotificationPdf = body.notificationLink !== undefined ? ((body.notificationLink || "").trim() || "Coming Soon") : (body.notificationPdf !== undefined ? ((body.notificationPdf || "").trim() || "Coming Soon") : undefined);
    const finalApplyLink = body.applyLink !== undefined ? ((body.applyLink || "").trim() || "Coming Soon") : undefined;
    const finalApplicantLogin = body.applicantLogin !== undefined ? ((body.applicantLogin || "").trim() || "Coming Soon") : undefined;
    const finalProspectus = body.prospectus !== undefined ? ((body.prospectus || "").trim() || "Coming Soon") : undefined;
    const finalDateExtendNotice = body.dateExtendNotice !== undefined ? ((body.dateExtendNotice || "").trim() || "Coming Soon") : undefined;
    const finalWrittenExamFinalAnswerKey = body.writtenExamFinalAnswerKey !== undefined ? ((body.writtenExamFinalAnswerKey || "").trim() || "Coming Soon") : undefined;
    const finalWrittenExamFinalAnswerKeyNotice = body.writtenExamFinalAnswerKeyNotice !== undefined ? ((body.writtenExamFinalAnswerKeyNotice || "").trim() || "Coming Soon") : undefined;
    const finalWrittenExamAnswerKey = body.writtenExamAnswerKey !== undefined ? ((body.writtenExamAnswerKey || "").trim() || "Coming Soon") : undefined;
    const finalWrittenExamAnswerKeyNotice = body.writtenExamAnswerKeyNotice !== undefined ? ((body.writtenExamAnswerKeyNotice || "").trim() || "Coming Soon") : undefined;
    const finalAnswerKeyNotice = body.answerKeyNotice !== undefined ? ((body.answerKeyNotice || "").trim() || "Coming Soon") : undefined;
    const finalCustomLinks = body.customLinks !== undefined ? (typeof body.customLinks === "string" ? body.customLinks : JSON.stringify(body.customLinks)) : undefined;
    const finalFaqs = body.faqs !== undefined ? (typeof body.faqs === "string" ? body.faqs : JSON.stringify(body.faqs)) : undefined;

    const updatedAnswerKey = await prisma.answerKey.update({
      where: { id },
      data: {
        isDraft: body.isDraft !== undefined ? (body.isDraft === true || body.isDraft === "true") : undefined,
        visibility: body.visibility !== undefined ? body.visibility : undefined,
        publishedAt: body.publishedAt ? new Date(body.publishedAt) : undefined,
        title: body.title,
        slug,
        category: body.category,
        state: body.state,
        examDate: body.examDate,
        status: body.status,
        downloadLink: finalDownloadLink,
        description: body.description,
        officialWebsite: body.officialWebsiteLink !== undefined ? body.officialWebsiteLink : body.officialWebsite,
        telegramLink: body.telegramLink,
        whatsappLink: body.whatsappLink,
        notificationPdf: finalNotificationPdf,
        applyLink: finalApplyLink,
        applicantLogin: finalApplicantLogin,
        prospectus: finalProspectus,
        dateExtendNotice: finalDateExtendNotice,
        writtenExamFinalAnswerKey: finalWrittenExamFinalAnswerKey,
        writtenExamFinalAnswerKeyNotice: finalWrittenExamFinalAnswerKeyNotice,
        writtenExamAnswerKey: finalWrittenExamAnswerKey,
        writtenExamAnswerKeyNotice: finalWrittenExamAnswerKeyNotice,
        answerKeyNotice: finalAnswerKeyNotice,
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

    flushAnswerKeyBackendCaches(updatedAnswerKey.slug);
    if (existingAnswerKey.slug !== updatedAnswerKey.slug) {
      flushAnswerKeyBackendCaches(existingAnswerKey.slug);
      revalidateFrontendResource("answer-key", existingAnswerKey.slug).catch(() => {});
    }
    revalidateFrontendResource("answer-key", updatedAnswerKey.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json(updatedAnswerKey);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to update answer key" }, { status: 500 });
  }
}

export const DELETE = async (req: Request) => {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Missing required answer key ID" }, { status: 400 });
    }

    const existingAnswerKey = await prisma.answerKey.findUnique({
      where: { id },
    });

    if (!existingAnswerKey) {
      return NextResponse.json({ error: "Answer Key not found" }, { status: 404 });
    }

    const authCheck = await authorizeResourceEditOrDelete(existingAnswerKey.authorId);
    if (authCheck instanceof NextResponse) {
      return authCheck;
    }

    await prisma.answerKey.delete({
      where: { id },
    });

    flushAnswerKeyBackendCaches(existingAnswerKey.slug);
    revalidateFrontendResource("answer-key", existingAnswerKey.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json({ success: true, message: "Answer Key deleted successfully" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to delete answer key" }, { status: 500 });
  }
}
