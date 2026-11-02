import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionCached } from "@/lib/auth-cache";
import { authorizeResourceAccess, authorizeAdminOrEditor, authorizeResourceEditOrDelete } from "@/lib/auth-guard";
import { flushAdmitCardBackendCaches, revalidateFrontendResource } from "@/lib/cache-manager";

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
    const existing = await prisma.admitCard.findUnique({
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

export const clearAdmitCardsApiCache = () => {
  // Clears route cache
};

// GET: Retrieves a single admit card by its unique URL slug if provided, or otherwise returns a list of all published, non-draft admit cards ordered newest first.
export const GET = async (req: Request) => {
  try {
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get("slug");

    if (slug) {
      const card = await prisma.admitCard.findUnique({
        where: { slug },
      });
      if (!card) {
        return NextResponse.json({ error: "Admit card not found" }, { status: 404 });
      }
      const authCheck = await authorizeResourceAccess(card);
      if (authCheck !== true) return authCheck;
      return NextResponse.json(card, {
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
      console.error("Session lookup error in /api/admit-cards:", e);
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

    const cards = await prisma.admitCard.findMany({
      where: whereClause,
      select: {
        id: true,
        title: true,
        slug: true,
        releaseDate: true,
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

    return NextResponse.json(cards, {
      headers: {
        "Cache-Control": "no-store, max-age=0, must-revalidate",
      },
    });
  } catch (error: any) {
    console.error("GET /api/admit-cards error:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch admit cards" }, { status: 500 });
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
      status,
      releaseDate,
      downloadLink,
      description,
      officialWebsiteLink,
      telegramLink,
      whatsappLink,
      notificationLink,
      notificationPdf,
      applyLink,
      applicantLogin,
      ageRelaxationNotice,
      correctionNotice,
      correctionEditForm,
      examDateNotice,
      examCityDetails,
      examCityNotice,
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
    const finalAgeRelaxationNotice = (ageRelaxationNotice || "").trim() || "Coming Soon";
    const finalCorrectionNotice = (correctionNotice || "").trim() || "Coming Soon";
    const finalCorrectionEditForm = (correctionEditForm || "").trim() || "Coming Soon";
    const finalExamDateNotice = (examDateNotice || "").trim() || "Coming Soon";
    const finalExamCityDetails = (examCityDetails || "").trim() || "Coming Soon";
    const finalExamCityNotice = (examCityNotice || "").trim() || "Coming Soon";
    const finalDownloadLink = (downloadLink || "").trim() || "Coming Soon";
    const finalCustomLinks = typeof customLinks === "string" ? customLinks : (customLinks ? JSON.stringify(customLinks) : "[]");
    const finalFaqs = typeof body.faqs === "string" ? body.faqs : (body.faqs ? JSON.stringify(body.faqs) : "[]");

    const card = await prisma.admitCard.create({
      data: {
        isDraft: isDraftPost,
        visibility: body.visibility || "public",
        publishedAt: body.publishedAt ? new Date(body.publishedAt) : new Date(),
        title: finalTitle,
        slug,
        category: category || "current-job",
        state: state || "all-india",
        releaseDate: (releaseDate || "").trim() || null,
        examDate: "",
        status: status || "NEW",
        downloadLink: finalDownloadLink,
        description: description || "",
        officialWebsite: officialWebsiteLink || "",
        telegramLink: telegramLink || "",
        whatsappLink: whatsappLink || "",
        notificationPdf: finalNotificationPdf,
        applyLink: finalApplyLink,
        applicantLogin: finalApplicantLogin,
        ageRelaxationNotice: finalAgeRelaxationNotice,
        correctionNotice: finalCorrectionNotice,
        correctionEditForm: finalCorrectionEditForm,
        examDateNotice: finalExamDateNotice,
        examCityDetails: finalExamCityDetails,
        examCityNotice: finalExamCityNotice,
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

    flushAdmitCardBackendCaches(card.slug);
    revalidateFrontendResource("admit-card", card.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json(card, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to create admit card" }, { status: 500 });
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
      return NextResponse.json({ error: "Missing required admit card ID" }, { status: 400 });
    }

    const existingCard = await prisma.admitCard.findUnique({
      where: { id },
    });

    if (!existingCard) {
      return NextResponse.json({ error: "Admit card not found" }, { status: 404 });
    }

    const authCheck = await authorizeResourceEditOrDelete(existingCard.authorId);
    if (authCheck instanceof NextResponse) {
      return authCheck;
    }

    let slug = existingCard.slug;
    if (body.slug && body.slug !== existingCard.slug) {
      slug = await generateUniqueSlug(body.slug);
    } else if (body.title && body.title !== existingCard.title) {
      slug = await generateUniqueSlug(body.title);
    }

    // Apply "Coming Soon" default logic for empty/missing link values
    const finalApplyLink = body.applyLink !== undefined ? ((body.applyLink || "").trim() || "Coming Soon") : undefined;
    const finalApplicantLogin = body.applicantLogin !== undefined ? ((body.applicantLogin || "").trim() || "Coming Soon") : undefined;
    const finalNotificationPdf = body.notificationLink !== undefined ? ((body.notificationLink || "").trim() || "Coming Soon") : (body.notificationPdf !== undefined ? ((body.notificationPdf || "").trim() || "Coming Soon") : undefined);
    const finalAgeRelaxationNotice = body.ageRelaxationNotice !== undefined ? ((body.ageRelaxationNotice || "").trim() || "Coming Soon") : undefined;
    const finalCorrectionNotice = body.correctionNotice !== undefined ? ((body.correctionNotice || "").trim() || "Coming Soon") : undefined;
    const finalCorrectionEditForm = body.correctionEditForm !== undefined ? ((body.correctionEditForm || "").trim() || "Coming Soon") : undefined;
    const finalExamDateNotice = body.examDateNotice !== undefined ? ((body.examDateNotice || "").trim() || "Coming Soon") : undefined;
    const finalExamCityDetails = body.examCityDetails !== undefined ? ((body.examCityDetails || "").trim() || "Coming Soon") : undefined;
    const finalExamCityNotice = body.examCityNotice !== undefined ? ((body.examCityNotice || "").trim() || "Coming Soon") : undefined;
    const finalDownloadLink = body.downloadLink !== undefined ? ((body.downloadLink || "").trim() || "Coming Soon") : undefined;
    const finalCustomLinks = body.customLinks !== undefined ? (typeof body.customLinks === "string" ? body.customLinks : JSON.stringify(body.customLinks)) : undefined;
    const finalFaqs = body.faqs !== undefined ? (typeof body.faqs === "string" ? body.faqs : JSON.stringify(body.faqs)) : undefined;

    const updatedCard = await prisma.admitCard.update({
      where: { id },
      data: {
        isDraft: body.isDraft !== undefined ? (body.isDraft === true || body.isDraft === "true") : undefined,
        visibility: body.visibility !== undefined ? body.visibility : undefined,
        publishedAt: body.publishedAt ? new Date(body.publishedAt) : undefined,
        title: body.title,
        slug,
        category: body.category,
        state: body.state,
        status: body.status,
        releaseDate: body.releaseDate !== undefined ? ((body.releaseDate || "").trim() || null) : undefined,
        downloadLink: finalDownloadLink,
        description: body.description,
        officialWebsite: body.officialWebsiteLink !== undefined ? body.officialWebsiteLink : body.officialWebsite,
        telegramLink: body.telegramLink,
        whatsappLink: body.whatsappLink,
        notificationPdf: finalNotificationPdf,
        applyLink: finalApplyLink,
        applicantLogin: finalApplicantLogin,
        ageRelaxationNotice: finalAgeRelaxationNotice,
        correctionNotice: finalCorrectionNotice,
        correctionEditForm: finalCorrectionEditForm,
        examDateNotice: finalExamDateNotice,
        examCityDetails: finalExamCityDetails,
        examCityNotice: finalExamCityNotice,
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

    flushAdmitCardBackendCaches(updatedCard.slug);
    if (existingCard.slug !== updatedCard.slug) {
      flushAdmitCardBackendCaches(existingCard.slug);
      revalidateFrontendResource("admit-card", existingCard.slug).catch(() => {});
    }
    revalidateFrontendResource("admit-card", updatedCard.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json(updatedCard);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to update admit card" }, { status: 500 });
  }
}

export const DELETE = async (req: Request) => {
  try {

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Missing required admit card ID" }, { status: 400 });
    }

    const existingCard = await prisma.admitCard.findUnique({
      where: { id },
    });

    if (!existingCard) {
      return NextResponse.json({ error: "Admit card not found" }, { status: 404 });
    }

    const authCheck = await authorizeResourceEditOrDelete(existingCard.authorId);
    if (authCheck instanceof NextResponse) {
      return authCheck;
    }

    await prisma.admitCard.delete({
      where: { id },
    });

    flushAdmitCardBackendCaches(existingCard.slug);
    revalidateFrontendResource("admit-card", existingCard.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json({ success: true, message: "Admit card deleted successfully" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to delete admit card" }, { status: 500 });
  }
}
