import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionCached } from "@/lib/auth-cache";
import { authorizeResourceAccess, authorizeAdminOrEditor, authorizeResourceEditOrDelete } from "@/lib/auth-guard";
import { flushResultBackendCaches, revalidateFrontendResource } from "@/lib/cache-manager";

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
    const existing = await prisma.result.findUnique({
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

export const clearResultsApiCache = () => {
  // Clears route cache
};

export const GET = async (req: Request) => {
  try {
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get("slug");

    if (slug) {
      const result = await prisma.result.findUnique({
        where: { slug },
      });
      if (!result) {
        return NextResponse.json({ error: "Result not found" }, { status: 404 });
      }
      const authCheck = await authorizeResourceAccess(result);
      if (authCheck !== true) return authCheck;
      return NextResponse.json(result, {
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
      console.error("Session lookup error in /api/results:", e);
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

    const results = await prisma.result.findMany({
      where: whereClause,
      select: {
        id: true,
        title: true,
        slug: true,
        resultDate: true,
        status: true,
        resultLink: true,
        cutOffMarks: true,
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

    return NextResponse.json(results, {
      headers: {
        "Cache-Control": "no-store, max-age=0, must-revalidate",
      },
    });
  } catch (error: any) {
    console.error("GET /api/results error:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch results" }, { status: 500 });
  }
}

export const POST = async (req: Request) => {
  try {
    const authResult = await authorizeAdminOrEditor();
    if (authResult instanceof NextResponse) {
      return authResult;
    }

    const body = await req.json();
    const {
      title,
      slug: customSlug,
      category,
      state,
      resultDate,
      status,
      cutOffMarks,
      resultLink,
      description,
      officialWebsiteLink,
      telegramLink,
      whatsappLink,
      notificationLink,
      notificationPdf,
      applyLink,
      applicantLogin,
      examDateNotice,
      examCityDetails,
      admitCardLink,
      answerKeyNotice,
      answerKey,
      resultNotice,
      rankCard,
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
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const slug = await generateUniqueSlug(customSlug || finalTitle);

    // Apply "Coming Soon" default logic for empty/missing link values
    const finalApplyLink = (applyLink || "").trim() || "Coming Soon";
    const finalApplicantLogin = (applicantLogin || "").trim() || "Coming Soon";
    const finalNotificationPdf = (notificationLink || notificationPdf || "").trim() || "Coming Soon";
    const finalExamDateNotice = (examDateNotice || "").trim() || "Coming Soon";
    const finalExamCityDetails = (examCityDetails || "").trim() || "Coming Soon";
    const finalAdmitCardLink = (admitCardLink || "").trim() || "Coming Soon";
    const finalAnswerKeyNotice = (answerKeyNotice || "").trim() || "Coming Soon";
    const finalAnswerKey = (answerKey || "").trim() || "Coming Soon";
    const finalResultNotice = (resultNotice || "").trim() || "Coming Soon";
    const finalResultLink = (resultLink || "").trim() || "Coming Soon";
    const finalRankCard = (rankCard || "").trim() || "Coming Soon";
    const finalCustomLinks = typeof customLinks === "string" ? customLinks : (customLinks ? JSON.stringify(customLinks) : "[]");
    const finalFaqs = typeof body.faqs === "string" ? body.faqs : (body.faqs ? JSON.stringify(body.faqs) : "[]");

    const result = await prisma.result.create({
      data: {
        isDraft: isDraftPost,
        visibility: body.visibility || "public",
        publishedAt: body.publishedAt ? new Date(body.publishedAt) : new Date(),
        title: finalTitle,
        slug,
        category: category || "current-job",
        state: state || "all-india",
        resultDate,
        status: status !== undefined ? status : "NEW",
        resultLink: finalResultLink,
        cutOffMarks: cutOffMarks || "",
        description: description || "",
        officialWebsite: officialWebsiteLink || "",
        telegramLink: telegramLink || "",
        whatsappLink: whatsappLink || "",
        notificationPdf: finalNotificationPdf,
        applyLink: finalApplyLink,
        applicantLogin: finalApplicantLogin,
        examDateNotice: finalExamDateNotice,
        examCityDetails: finalExamCityDetails,
        admitCardLink: finalAdmitCardLink,
        answerKeyNotice: finalAnswerKeyNotice,
        answerKey: finalAnswerKey,
        resultNotice: finalResultNotice,
        rankCard: finalRankCard,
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

    flushResultBackendCaches(result.slug);
    revalidateFrontendResource("result", result.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json(result, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to create result" }, { status: 500 });
  }
}

export const PATCH = async (req: Request) => {
  try {
    const authResult = await authorizeAdminOrEditor();
    if (authResult instanceof NextResponse) {
      return authResult;
    }

    const body = await req.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json({ error: "Missing required result ID" }, { status: 400 });
    }

    const existingResult = await prisma.result.findUnique({
      where: { id },
    });

    if (!existingResult) {
      return NextResponse.json({ error: "Result not found" }, { status: 404 });
    }

    const authCheck = await authorizeResourceEditOrDelete(existingResult.authorId);
    if (authCheck instanceof NextResponse) {
      return authCheck;
    }

    let slug = existingResult.slug;
    if (body.slug && body.slug !== existingResult.slug) {
      slug = await generateUniqueSlug(body.slug);
    } else if (body.title && body.title !== existingResult.title) {
      slug = await generateUniqueSlug(body.title);
    }

    // Apply "Coming Soon" default logic for empty/missing link values
    const finalApplyLink = body.applyLink !== undefined ? ((body.applyLink || "").trim() || "Coming Soon") : undefined;
    const finalApplicantLogin = body.applicantLogin !== undefined ? ((body.applicantLogin || "").trim() || "Coming Soon") : undefined;
    const finalNotificationPdf = body.notificationLink !== undefined ? ((body.notificationLink || "").trim() || "Coming Soon") : (body.notificationPdf !== undefined ? ((body.notificationPdf || "").trim() || "Coming Soon") : undefined);
    const finalExamDateNotice = body.examDateNotice !== undefined ? ((body.examDateNotice || "").trim() || "Coming Soon") : undefined;
    const finalExamCityDetails = body.examCityDetails !== undefined ? ((body.examCityDetails || "").trim() || "Coming Soon") : undefined;
    const finalAdmitCardLink = body.admitCardLink !== undefined ? ((body.admitCardLink || "").trim() || "Coming Soon") : undefined;
    const finalAnswerKeyNotice = body.answerKeyNotice !== undefined ? ((body.answerKeyNotice || "").trim() || "Coming Soon") : undefined;
    const finalAnswerKey = body.answerKey !== undefined ? ((body.answerKey || "").trim() || "Coming Soon") : undefined;
    const finalResultNotice = body.resultNotice !== undefined ? ((body.resultNotice || "").trim() || "Coming Soon") : undefined;
    const finalResultLink = body.resultLink !== undefined ? ((body.resultLink || "").trim() || "Coming Soon") : undefined;
    const finalRankCard = body.rankCard !== undefined ? ((body.rankCard || "").trim() || "Coming Soon") : undefined;
    const finalCustomLinks = body.customLinks !== undefined ? (typeof body.customLinks === "string" ? body.customLinks : JSON.stringify(body.customLinks)) : undefined;
    const finalFaqs = body.faqs !== undefined ? (typeof body.faqs === "string" ? body.faqs : JSON.stringify(body.faqs)) : undefined;

    const updatedResult = await prisma.result.update({
      where: { id },
      data: {
        isDraft: body.isDraft !== undefined ? (body.isDraft === true || body.isDraft === "true") : undefined,
        visibility: body.visibility !== undefined ? body.visibility : undefined,
        publishedAt: body.publishedAt ? new Date(body.publishedAt) : undefined,
        title: body.title,
        slug,
        category: body.category,
        state: body.state,
        resultDate: body.resultDate,
        status: body.status,
        resultLink: finalResultLink,
        cutOffMarks: body.cutOffMarks,
        description: body.description,
        officialWebsite: body.officialWebsiteLink !== undefined ? body.officialWebsiteLink : body.officialWebsite,
        telegramLink: body.telegramLink,
        whatsappLink: body.whatsappLink,
        notificationPdf: finalNotificationPdf,
        applyLink: finalApplyLink,
        applicantLogin: finalApplicantLogin,
        examDateNotice: finalExamDateNotice,
        examCityDetails: finalExamCityDetails,
        admitCardLink: finalAdmitCardLink,
        answerKeyNotice: finalAnswerKeyNotice,
        answerKey: finalAnswerKey,
        resultNotice: finalResultNotice,
        rankCard: finalRankCard,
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

    flushResultBackendCaches(updatedResult.slug);
    if (existingResult.slug !== updatedResult.slug) {
      flushResultBackendCaches(existingResult.slug);
      revalidateFrontendResource("result", existingResult.slug).catch(() => {});
    }
    revalidateFrontendResource("result", updatedResult.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json(updatedResult);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to update result" }, { status: 500 });
  }
}

export const DELETE = async (req: Request) => {
  try {

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Missing required result ID" }, { status: 400 });
    }

    const existingResult = await prisma.result.findUnique({
      where: { id },
    });

    if (!existingResult) {
      return NextResponse.json({ error: "Result not found" }, { status: 404 });
    }

    const authCheck = await authorizeResourceEditOrDelete(existingResult.authorId);
    if (authCheck instanceof NextResponse) {
      return authCheck;
    }

    await prisma.result.delete({
      where: { id },
    });

    flushResultBackendCaches(existingResult.slug);
    revalidateFrontendResource("result", existingResult.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json({ success: true, message: "Result deleted successfully" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to delete result" }, { status: 500 });
  }
}
