import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionCached } from "@/lib/auth-cache";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    if (!slug) {
      return NextResponse.json({ error: "Slug is required" }, { status: 400 });
    }

    const urlObj = new URL(_req.url);
    const isPreviewParam = urlObj.searchParams.get("preview") === "true";

    // Only check admin session if request contains an auth cookie
    const cookieHeader = _req.headers.get("cookie") || "";
    const hasAuthCookie =
      cookieHeader.includes("better-auth.session_token") ||
      cookieHeader.includes("session_token") ||
      cookieHeader.includes("auth");
    
    let isAdmin = false;
    if (hasAuthCookie) {
      const session = await getSessionCached().catch(() => null);
      isAdmin = !!session;
    }

    // Run entity queries in parallel for ultra-fast lookup
    const [
      jobPost,
      admitCard,
      result,
      syllabus,
      answerKey,
      admission,
      universityUpdate,
      scholarship,
      yojana,
      blogPost,
    ] = await Promise.all([
      prisma.jobPost.findUnique({ where: { slug } }).catch(() => null),
      prisma.admitCard.findUnique({ where: { slug } }).catch(() => null),
      prisma.result.findUnique({ where: { slug } }).catch(() => null),
      prisma.syllabus.findUnique({ where: { slug } }).catch(() => null),
      prisma.answerKey.findUnique({ where: { slug } }).catch(() => null),
      prisma.admission.findUnique({ where: { slug } }).catch(() => null),
      prisma.universityUpdate.findUnique({ where: { slug } }).catch(() => null),
      prisma.scholarship.findUnique({ where: { slug } }).catch(() => null),
      prisma.sarkariYojana.findUnique({ where: { slug } }).catch(() => null),
      prisma.blogPost.findUnique({ where: { slug } }).catch(() => null),
    ]);

    let post: any = null;
    let type = "";

    if (jobPost) { post = jobPost; type = "job"; }
    else if (admitCard) { post = admitCard; type = "admit-card"; }
    else if (result) { post = result; type = "result"; }
    else if (syllabus) { post = syllabus; type = "syllabus"; }
    else if (answerKey) { post = answerKey; type = "answer-key"; }
    else if (admission) { post = admission; type = "admission"; }
    else if (universityUpdate) { post = universityUpdate; type = "university-update"; }
    else if (scholarship) { post = scholarship; type = "scholarship"; }
    else if (yojana) { post = yojana; type = "yojana"; }
    else if (blogPost) { post = blogPost; type = "blog"; }

    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    // Security check: restrict explicitly marked drafts, private items, and future scheduled posts unless preview mode or admin
    const isDraft = post.isDraft === true;
    const isPrivate = post.visibility === "private";
    const isScheduledFuture = post.publishedAt && new Date(post.publishedAt).getTime() > (Date.now() + 10 * 60 * 1000);

    if (!isAdmin && !isPreviewParam && (isDraft || isPrivate || isScheduledFuture)) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const normalized = {
      id: post.id,
      title: post.title,
      slug: post.slug,
      isDraft: isDraft,
      isPreview: isDraft || isPrivate,
      category: post.category && post.category !== "other" ? post.category : type,
      education: post.education || "",
      state: post.state || "all-india",
      totalPosts: post.totalPosts || 0,
      ageLimit: post.ageLimit || "",
      qualification: post.qualification || "",
      applicationFee: post.applicationFee || "",
      salary: post.salary || "",
      lastDate: post.lastDate || post.examDate || post.resultDate || "",
      status: post.status || "NEW",
      notificationDate: post.notificationDate || "",
      onlineFormStart: post.onlineFormStart || "",
      admitCard: post.admitCard || post.downloadLink || post.admitCardLink || "",
      examDate: post.examDate || "",
      resultDate: post.resultDate || null,
      selectionProcess: post.selectionProcess || "",
      howToApply: post.howToApply || null,
      applyLink: post.applyLink || post.downloadLink || post.resultLink || post.pdfLink || post.link || "",
      notificationPdf: post.notificationPdf || "",
      syllabusPdf: post.syllabusPdf || post.pdfLink || "",
      description: post.description || null,
      officialWebsite: post.officialWebsite || null,
      telegramLink: post.telegramLink || null,
      whatsappLink: post.whatsappLink || null,
      applicantLogin: post.applicantLogin || null,
      checkEligibility: post.checkEligibility || null,
      customLinks: post.customLinks || null,
      faqs: post.faqs || null,
      featured: post.featured || false,
      metaTitle: post.metaTitle || null,
      metaDescription: post.metaDescription || null,
      focusKeyword: post.focusKeyword || null,
      secondaryKeywords: post.secondaryKeywords || null,
      tags: post.tags || null,
      schema: post.schema || null,
      schemaSuggestion: post.schema || null,
      views: post.views || 0,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
    };

    return NextResponse.json(normalized, {
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=120, stale-while-revalidate=300",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (error: any) {
    console.error("GET /api/public/posts/[slug] error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch job post" },
      { status: 500 }
    );
  }
}
