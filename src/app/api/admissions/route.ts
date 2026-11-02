import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionCached } from "@/lib/auth-cache";
import { authorizeResourceAccess, authorizeContentAction, authorizeResourceEditOrDelete } from "@/lib/auth-guard";
import { flushAdmissionBackendCaches, revalidateFrontendResource } from "@/lib/cache-manager";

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
    const existing = await prisma.admission.findUnique({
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

export const clearAdmissionsApiCache = () => {
  // Clears route cache
};

export const GET = async (req: Request) => {
  try {
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get("slug");

    if (slug) {
      const admission = await prisma.admission.findUnique({
        where: { slug },
      });
      if (!admission) {
        return NextResponse.json({ error: "Admission post not found" }, { status: 404 });
      }
      const authCheck = await authorizeResourceAccess(admission);
      if (authCheck !== true) return authCheck;
      return NextResponse.json(admission, {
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
      console.error("Session lookup error in /api/admissions:", e);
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

    const admissions = await prisma.admission.findMany({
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

    return NextResponse.json(admissions, {
      headers: {
        "Cache-Control": "no-store, max-age=0, must-revalidate",
      },
    });
  } catch (error: any) {
    console.error("API GET /api/admissions error:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch admissions" }, { status: 500 });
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
      lastDate,
      status,
      applyLink,
      description,
      officialWebsite,
      telegramLink,
      whatsappLink,
      notificationPdf,
      notificationLink,
      applicantLogin,
      admissionSchedule,
      guidelines,
      prospectus,
      dateExtendNotice,
      collegeInfo,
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
    const finalLastDate = (lastDate || "").trim() || "As per Rules";

    if (!finalTitle) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const slug = await generateUniqueSlug(customSlug || finalTitle);

    const finalApplyLink = (applyLink || "").trim() || "Coming Soon";
    const finalApplicantLogin = (applicantLogin || "").trim() || "Coming Soon";
    const finalNotificationPdf = (notificationPdf || notificationLink || "").trim() || "Coming Soon";
    const finalAdmissionSchedule = (admissionSchedule || "").trim() || "Coming Soon";
    const finalGuidelines = (guidelines || "").trim() || "Coming Soon";
    const finalProspectus = (prospectus || "").trim() || "Coming Soon";
    const finalDateExtendNotice = (dateExtendNotice || "").trim() || "Coming Soon";
    const finalCollegeInfo = (collegeInfo || "").trim() || "Coming Soon";
    const finalCustomLinks = typeof customLinks === "string" ? customLinks : (customLinks ? JSON.stringify(customLinks) : "[]");
    const finalFaqs = typeof body.faqs === "string" ? body.faqs : (body.faqs ? JSON.stringify(body.faqs) : "[]");

    const admission = await prisma.admission.create({
      data: {
        isDraft: isDraftPost,
        visibility: body.visibility || "public",
        publishedAt: body.publishedAt ? new Date(body.publishedAt) : new Date(),
        title: finalTitle,
        slug,
        category: category || "current-job",
        state: state || "all-india",
        lastDate: finalLastDate,
        status: status !== undefined ? status : "NEW",
        applyLink: finalApplyLink,
        description: description || "",
        officialWebsite: officialWebsite || "",
        telegramLink: telegramLink || "",
        whatsappLink: whatsappLink || "",
        notificationPdf: finalNotificationPdf,
        applicantLogin: finalApplicantLogin,
        admissionSchedule: finalAdmissionSchedule,
        guidelines: finalGuidelines,
        prospectus: finalProspectus,
        dateExtendNotice: finalDateExtendNotice,
        collegeInfo: finalCollegeInfo,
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

    flushAdmissionBackendCaches(admission.slug);
    revalidateFrontendResource("admission", admission.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json(admission, { status: 201 });
  } catch (error: any) {
    console.error("API POST /api/admissions error:", error);
    return NextResponse.json({ error: error.message || "Failed to create admission post" }, { status: 500 });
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
      return NextResponse.json({ error: "Missing required admission ID" }, { status: 400 });
    }

    const existingAdmission = await prisma.admission.findUnique({
      where: { id },
    });

    if (!existingAdmission) {
      return NextResponse.json({ error: "Admission post not found" }, { status: 404 });
    }

    const authCheck = await authorizeResourceEditOrDelete(existingAdmission.authorId);
    if (authCheck instanceof NextResponse) {
      return authCheck;
    }

    let slug = existingAdmission.slug;
    if (body.slug && body.slug !== existingAdmission.slug) {
      slug = await generateUniqueSlug(body.slug);
    } else if (body.title && body.title !== existingAdmission.title) {
      slug = await generateUniqueSlug(body.title);
    }

    const finalApplyLink = body.applyLink !== undefined ? ((body.applyLink || "").trim() || "Coming Soon") : undefined;
    const finalApplicantLogin = body.applicantLogin !== undefined ? ((body.applicantLogin || "").trim() || "Coming Soon") : undefined;
    const finalNotificationPdf = body.notificationPdf !== undefined ? ((body.notificationPdf || "").trim() || "Coming Soon") : (body.notificationLink !== undefined ? ((body.notificationLink || "").trim() || "Coming Soon") : undefined);
    const finalAdmissionSchedule = body.admissionSchedule !== undefined ? ((body.admissionSchedule || "").trim() || "Coming Soon") : undefined;
    const finalGuidelines = body.guidelines !== undefined ? ((body.guidelines || "").trim() || "Coming Soon") : undefined;
    const finalProspectus = body.prospectus !== undefined ? ((body.prospectus || "").trim() || "Coming Soon") : undefined;
    const finalDateExtendNotice = body.dateExtendNotice !== undefined ? ((body.dateExtendNotice || "").trim() || "Coming Soon") : undefined;
    const finalCollegeInfo = body.collegeInfo !== undefined ? ((body.collegeInfo || "").trim() || "Coming Soon") : undefined;
    const finalCustomLinks = body.customLinks !== undefined ? (typeof body.customLinks === "string" ? body.customLinks : JSON.stringify(body.customLinks)) : undefined;
    const finalFaqs = body.faqs !== undefined ? (typeof body.faqs === "string" ? body.faqs : JSON.stringify(body.faqs)) : undefined;

    const updatedAdmission = await prisma.admission.update({
      where: { id },
      data: {
        isDraft: body.isDraft !== undefined ? (body.isDraft === true || body.isDraft === "true") : undefined,
        visibility: body.visibility !== undefined ? body.visibility : undefined,
        publishedAt: body.publishedAt ? new Date(body.publishedAt) : undefined,
        title: body.title !== undefined ? body.title : existingAdmission.title,
        slug,
        category: body.category,
        state: body.state,
        lastDate: body.lastDate !== undefined ? body.lastDate : existingAdmission.lastDate,
        status: body.status !== undefined ? body.status : existingAdmission.status,
        applyLink: finalApplyLink,
        description: body.description !== undefined ? body.description : existingAdmission.description,
        officialWebsite: body.officialWebsite !== undefined ? body.officialWebsite : existingAdmission.officialWebsite,
        telegramLink: body.telegramLink !== undefined ? body.telegramLink : existingAdmission.telegramLink,
        whatsappLink: body.whatsappLink !== undefined ? body.whatsappLink : existingAdmission.whatsappLink,
        notificationPdf: finalNotificationPdf,
        applicantLogin: finalApplicantLogin,
        admissionSchedule: finalAdmissionSchedule,
        guidelines: finalGuidelines,
        prospectus: finalProspectus,
        dateExtendNotice: finalDateExtendNotice,
        collegeInfo: finalCollegeInfo,
        examCityDetails: body.examCityDetails !== undefined ? (body.examCityDetails || null) : undefined,
        examDateNotice: body.examDateNotice !== undefined ? (body.examDateNotice || null) : undefined,
        customLinks: finalCustomLinks,
        faqs: finalFaqs,
        metaTitle: body.metaTitle !== undefined ? body.metaTitle : existingAdmission.metaTitle,
        metaDescription: body.metaDescription !== undefined ? body.metaDescription : existingAdmission.metaDescription,
        focusKeyword: body.focusKeyword !== undefined ? body.focusKeyword : existingAdmission.focusKeyword,
        secondaryKeywords: body.secondaryKeywords !== undefined ? body.secondaryKeywords : existingAdmission.secondaryKeywords,
        tags: body.tags !== undefined ? body.tags : existingAdmission.tags,
        schema: body.schema !== undefined ? body.schema : existingAdmission.schema,
        views: body.views !== undefined ? parseInt(body.views, 10) || 0 : existingAdmission.views,
      },
    });

    flushAdmissionBackendCaches(updatedAdmission.slug);
    if (existingAdmission.slug !== updatedAdmission.slug) {
      flushAdmissionBackendCaches(existingAdmission.slug);
      revalidateFrontendResource("admission", existingAdmission.slug).catch(() => {});
    }
    revalidateFrontendResource("admission", updatedAdmission.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json(updatedAdmission);
  } catch (error: any) {
    console.error("API PATCH /api/admissions error:", error);
    return NextResponse.json({ error: error.message || "Failed to update admission post" }, { status: 500 });
  }
}

export const DELETE = async (req: Request) => {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Missing required admission ID" }, { status: 400 });
    }

    const existingAdmission = await prisma.admission.findUnique({
      where: { id },
    });

    if (!existingAdmission) {
      return NextResponse.json({ error: "Admission post not found" }, { status: 404 });
    }

    const authCheck = await authorizeResourceEditOrDelete(existingAdmission.authorId);
    if (authCheck instanceof NextResponse) {
      return authCheck;
    }

    await prisma.admission.delete({
      where: { id },
    });

    flushAdmissionBackendCaches(existingAdmission.slug);
    revalidateFrontendResource("admission", existingAdmission.slug).catch((err) => console.error("Auto revalidateFrontendResource error:", err));
    return NextResponse.json({ success: true, message: "Admission post deleted successfully" });
  } catch (error: any) {
    console.error("API DELETE /api/admissions error:", error);
    return NextResponse.json({ error: error.message || "Failed to delete admission post" }, { status: 500 });
  }
}
