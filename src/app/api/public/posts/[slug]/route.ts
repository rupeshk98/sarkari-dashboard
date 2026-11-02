import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionCached } from "@/lib/auth-cache";
import { getCorsHeaders, handleOptionsResponse } from "@/lib/cors";
import { computeAutoJobStatus } from "@/lib/date-sorter";

export async function OPTIONS(req: Request) {
  return handleOptionsResponse(req);
}

export const dynamic = "force-dynamic";

const g = globalThis as any;
if (!g.__sarkari_postCache) g.__sarkari_postCache = new Map<string, { data: any; timestamp: number }>();
if (!g.__sarkari_notFoundCache) g.__sarkari_notFoundCache = new Map<string, number>();
const postCache: Map<string, { data: any; timestamp: number }> = g.__sarkari_postCache;
const notFoundCache: Map<string, number> = g.__sarkari_notFoundCache;
const CACHE_TTL = 86400000; // 24 hours
const NOT_FOUND_TTL = 60000; // 60 seconds negative cache

export const clearPostCache = (slug?: string) => {
  const g = globalThis as any;
  if (g.__sarkari_postCache) {
    if (slug) g.__sarkari_postCache.delete(slug);
    else g.__sarkari_postCache.clear();
  }
  if (g.__sarkari_notFoundCache) {
    if (slug) g.__sarkari_notFoundCache.delete(slug);
    else g.__sarkari_notFoundCache.clear();
  }
};

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug: rawSlug } = await params;
    const slug = rawSlug ? decodeURIComponent(rawSlug) : "";

    if (!slug) {
      return NextResponse.json({ error: "Slug is required" }, { status: 400 });
    }

    const urlObj = new URL(req.url);
    const isPreviewParam = urlObj.searchParams.get("preview") === "true";
    const bypassCache = isPreviewParam || urlObj.searchParams.has("_t") || req.headers.get("cache-control")?.includes("no-cache");

    const now = Date.now();
    if (!bypassCache && notFoundCache.has(slug)) {
      if (now - notFoundCache.get(slug)! < NOT_FOUND_TTL) {
        return NextResponse.json({ error: "Post not found" }, { status: 404 });
      }
    }

    if (!bypassCache && postCache.has(slug)) {
      const cached = postCache.get(slug)!;
      if (now - cached.timestamp < CACHE_TTL) {
        return NextResponse.json(cached.data, {
          headers: {
            ...getCorsHeaders(req),
            "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=86400",
          },
        });
      }
    }

    // Only check for active admin session if preview param is present
    const session = isPreviewParam ? await getSessionCached() : null;
    const isAdmin = !!session;

    let post: any = null;
    let type = "";

    // Tier 1: Check JobPost first (matches 90%+ of all lookups in a single query)
    const jobPost = await prisma.jobPost.findUnique({ where: { slug } }).catch(() => null);
    if (jobPost) {
      post = jobPost;
      type = "job";
    } else {
      // Tier 2: Check AdmitCard and Result
      const [admitCard, result] = await Promise.all([
        prisma.admitCard.findUnique({ where: { slug } }).catch(() => null),
        prisma.result.findUnique({ where: { slug } }).catch(() => null),
      ]);
      if (admitCard) {
        post = admitCard;
        type = "admit-card";
      } else if (result) {
        post = result;
        type = "result";
      } else {
        // Tier 3: Check remaining secondary models
        const [
          blogPost,
          yojana,
          syllabus,
          answerKey,
          admission,
          universityUpdate,
          scholarship,
        ] = await Promise.all([
          prisma.blogPost.findUnique({ where: { slug } }).catch(() => null),
          prisma.sarkariYojana.findUnique({ where: { slug } }).catch(() => null),
          prisma.syllabus.findUnique({ where: { slug } }).catch(() => null),
          prisma.answerKey.findUnique({ where: { slug } }).catch(() => null),
          prisma.admission.findUnique({ where: { slug } }).catch(() => null),
          prisma.universityUpdate.findUnique({ where: { slug } }).catch(() => null),
          prisma.scholarship.findUnique({ where: { slug } }).catch(() => null),
        ]);

        if (blogPost) { post = blogPost; type = "blog"; }
        else if (yojana) { post = yojana; type = "yojana"; }
        else if (syllabus) { post = syllabus; type = "syllabus"; }
        else if (answerKey) { post = answerKey; type = "answer-key"; }
        else if (admission) { post = admission; type = "admission"; }
        else if (universityUpdate) { post = universityUpdate; type = "university-update"; }
        else if (scholarship) { post = scholarship; type = "scholarship"; }
      }
    }

    if (!post) {
      notFoundCache.set(slug, now);
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    // Security check: restrict explicitly marked drafts, private items, and future scheduled posts unless preview mode or admin
    const isDraft = post.isDraft === true;
    const isPrivate = post.visibility === "private";
    const isScheduledFuture = post.publishedAt && new Date(post.publishedAt).getTime() > Date.now();

    if (!isAdmin && !isPreviewParam && (isDraft || isPrivate || isScheduledFuture)) {
      notFoundCache.set(slug, now);
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const normalized = {
      id: post.id,
      title: post.title,
      slug: post.slug,
      isDraft: isDraft,
      isPreview: isDraft || isPrivate,
      category: post.category && post.category !== "other" ? post.category : (type || "latest-jobs"),
      education: post.education || "",
      state: post.state || "all-india",
      totalPosts: post.totalPosts || 0,
      ageLimit: post.ageLimit || "",
      qualification: post.qualification || "",
      applicationFee: post.applicationFee || "",
      salary: post.salary || "",
      lastDate: post.lastDate || post.examDate || post.resultDate || "",
      status: type === "job" ? computeAutoJobStatus(post) : (post.status || "NEW"),
      notificationDate: post.notificationDate || "",
      onlineFormStart: post.onlineFormStart || "",
      admitCard: post.admitCard || post.downloadLink || post.admitCardLink || "",
      examDate: post.examDate || "",
      resultDate: post.resultDate || null,
      selectionProcess: post.selectionProcess || "",
      howToApply: post.howToApply || null,
      applyLink: post.applyLink || post.downloadLink || post.resultLink || post.pdfLink || post.link || "",
      downloadLink: post.downloadLink || post.admitCard || post.admitCardLink || null,
      examCityDetails: post.examCityDetails || null,
      examCityNotice: post.examCityNotice || null,
      examDateNotice: post.examDateNotice || null,
      notificationPdf: post.notificationPdf || post.notificationLink || "",
      syllabusPdf: post.syllabusPdf || "",
      description: post.description || null,
      officialWebsite: post.officialWebsite || null,
      telegramLink: post.telegramLink || null,
      whatsappLink: post.whatsappLink || null,
      applicantLogin: post.applicantLogin || null,
      checkEligibility: post.checkEligibility || null,
      resultLink: post.resultLink || null,
      resultNotice: post.resultNotice || null,
      rankCard: post.rankCard || null,
      cutOffMarks: post.cutOffMarks || null,
      answerKey: post.answerKey || null,
      answerKeyNotice: post.answerKeyNotice || null,
      admitCardLink: post.admitCardLink || null,
      correctionEditForm: post.correctionEditForm || null,
      correctionNotice: post.correctionNotice || null,
      ageRelaxationNotice: post.ageRelaxationNotice || null,
      writtenExamFinalAnswerKey: post.writtenExamFinalAnswerKey || null,
      writtenExamFinalAnswerKeyNotice: post.writtenExamFinalAnswerKeyNotice || null,
      writtenExamAnswerKey: post.writtenExamAnswerKey || null,
      writtenExamAnswerKeyNotice: post.writtenExamAnswerKeyNotice || null,
      dateExtendNotice: post.dateExtendNotice || null,
      admissionSchedule: post.admissionSchedule || null,
      guidelines: post.guidelines || null,
      prospectus: post.prospectus || null,
      collegeInfo: post.collegeInfo || null,
      downloadTimeTable: post.downloadTimeTable || post.downloadDateSheet || null,
      downloadResult: post.downloadResult || null,
      downloadHallTicket: post.downloadHallTicket || post.downloadAdmitCard || null,
      downloadDateSheet: post.downloadDateSheet || post.downloadTimeTable || null,
      pdfLink: post.pdfLink || null,
      link: post.link || null,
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

    const isDraftOrPrivate = isDraft || isPrivate || isScheduledFuture;

    if (!isPreviewParam && !isDraftOrPrivate) {
      postCache.set(slug, { data: normalized, timestamp: now });
    }

    const cacheControlHeader = isPreviewParam || isDraftOrPrivate
      ? "no-store, no-cache, must-revalidate, max-age=0"
      : "public, max-age=86400, s-maxage=86400, stale-while-revalidate=86400";

    return NextResponse.json(normalized, {
      headers: {
        "Cache-Control": cacheControlHeader,
        ...getCorsHeaders(req),
      },
    });
  } catch (error: any) {
    console.error("GET /api/public/posts/[slug] error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch job post" },
      { status: 500 }
    );
  }
};
