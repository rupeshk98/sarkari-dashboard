import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCorsHeaders, handleOptionsResponse } from "@/lib/cors";
import { sortJobsByLastDateDesc, computeAutoJobStatus } from "@/lib/date-sorter";

export async function OPTIONS(req: Request) {
  return handleOptionsResponse(req);
}

export const dynamic = "force-dynamic";

const g = globalThis as any;
const CACHE_DURATION = 86400000; // 24 hours in-memory cache

export async function GET(req: Request) {
  const now = Date.now();
  const fetchHomepageFreshData = async () => {
    try {
      const publicWhere: any = {
        isDraft: false,
        visibility: "public",
      };
      const [jobs, admitCards, results, answerKeys, syllabus, admissions, universityUpdates, scholarships, yojanas, blogs] = await Promise.all([
        prisma.jobPost.findMany({
          where: publicWhere,
          orderBy: { createdAt: "desc" },
          take: 11,
          select: {
            id: true,
            title: true,
            slug: true,
            category: true,
            education: true,
            state: true,
            designation: true,
            status: true,
            lastDate: true,
            totalPosts: true,
            featured: true,
            tags: true,
            createdAt: true,
          },
        }),
        prisma.admitCard.findMany({
          where: publicWhere,
          orderBy: { createdAt: "desc" },
          take: 11,
          select: {
            id: true,
            title: true,
            slug: true,
            releaseDate: true,
            examDate: true,
            status: true,
            createdAt: true,
            state: true,
            tags: true,
          },
        }),
        prisma.result.findMany({
          where: publicWhere,
          orderBy: { createdAt: "desc" },
          take: 11,
          select: {
            id: true,
            title: true,
            slug: true,
            resultDate: true,
            status: true,
            createdAt: true,
            state: true,
            tags: true,
          },
        }),
        prisma.answerKey.findMany({
          where: publicWhere,
          orderBy: { createdAt: "desc" },
          take: 11,
          select: {
            id: true,
            title: true,
            slug: true,
            examDate: true,
            status: true,
            createdAt: true,
            state: true,
            tags: true,
          },
        }),
        prisma.syllabus.findMany({
          where: publicWhere,
          orderBy: { createdAt: "desc" },
          take: 11,
          select: {
            id: true,
            title: true,
            slug: true,
            examType: true,
            status: true,
            createdAt: true,
            state: true,
            tags: true,
          },
        }),
        prisma.admission.findMany({
          where: publicWhere,
          orderBy: { createdAt: "desc" },
          take: 11,
          select: {
            id: true,
            title: true,
            slug: true,
            status: true,
            lastDate: true,
            createdAt: true,
            state: true,
            tags: true,
          },
        }),
        prisma.universityUpdate.findMany({
          where: publicWhere,
          orderBy: { createdAt: "desc" },
          take: 11,
          select: {
            id: true,
            title: true,
            slug: true,
            status: true,
            university: true,
            createdAt: true,
            state: true,
            tags: true,
          },
        }),
        prisma.scholarship.findMany({
          where: publicWhere,
          orderBy: { createdAt: "desc" },
          take: 11,
          select: {
            id: true,
            title: true,
            slug: true,
            status: true,
            provider: true,
            lastDate: true,
            createdAt: true,
            state: true,
            tags: true,
          },
        }),
        prisma.sarkariYojana.findMany({
          where: publicWhere,
          orderBy: { createdAt: "desc" },
          take: 11,
          select: {
            id: true,
            title: true,
            slug: true,
            status: true,
            authority: true,
            createdAt: true,
            state: true,
            tags: true,
          },
        }),
        prisma.blogPost.findMany({
          where: publicWhere,
          orderBy: { createdAt: "desc" },
          take: 10,
          select: {
            id: true,
            title: true,
            slug: true,
            category: true,
            state: true,
            status: true,
            views: true,
            createdAt: true,
          },
        }),
      ]);

      const mappedAdmitCards = admitCards.map((item) => ({
        id: item.id,
        title: item.title,
        slug: item.slug,
        category: "admit-card",
        state: item.state || "all-india",
        status: item.status || "NEW",
        lastDate: item.releaseDate || item.examDate || "",
        tags: item.tags || "",
        createdAt: item.createdAt,
      }));

      const mappedResults = results.map((item) => ({
        id: item.id,
        title: item.title,
        slug: item.slug,
        category: "result",
        state: item.state || "all-india",
        status: item.status || "NEW",
        lastDate: item.resultDate || "",
        tags: item.tags || "",
        createdAt: item.createdAt,
      }));

      const mappedAnswerKeys = answerKeys.map((item) => ({
        id: item.id,
        title: item.title,
        slug: item.slug,
        category: "answer-key",
        state: item.state || "all-india",
        status: item.status || "NEW",
        lastDate: item.examDate || "",
        tags: item.tags || "",
        createdAt: item.createdAt,
      }));

      const mappedSyllabus = syllabus.map((item) => ({
        id: item.id,
        title: item.title,
        slug: item.slug,
        category: "syllabus",
        state: item.state || "all-india",
        status: item.status || "NEW",
        lastDate: item.examType || "",
        tags: item.tags || "",
        createdAt: item.createdAt,
      }));

      const mappedAdmissions = admissions.map((item) => ({
        id: item.id,
        title: item.title,
        slug: item.slug,
        category: "admission",
        state: item.state || "all-india",
        status: item.status || "NEW",
        lastDate: item.lastDate || "",
        tags: item.tags || "",
        createdAt: item.createdAt,
      }));

      const mappedUniversityUpdates = universityUpdates.map((item) => ({
        id: item.id,
        title: item.title,
        slug: item.slug,
        category: "university-update",
        state: item.state || "all-india",
        status: item.status || "NEW",
        lastDate: item.university || "",
        tags: item.tags || "",
        createdAt: item.createdAt,
      }));

      const mappedScholarships = scholarships.map((item) => ({
        id: item.id,
        title: item.title,
        slug: item.slug,
        category: "scholarship",
        state: item.state || "all-india",
        status: item.status || "NEW",
        lastDate: item.lastDate || item.provider || "",
        tags: item.tags || "",
        createdAt: item.createdAt,
      }));

      const mappedYojanas = yojanas.map((item) => ({
        id: item.id,
        title: item.title,
        slug: item.slug,
        category: "yojana",
        state: item.state || "all-india",
        status: item.status || "NEW",
        lastDate: item.authority || "",
        tags: item.tags || "",
        createdAt: item.createdAt,
      }));

      const mappedJobs = jobs.map((job) => ({
        ...job,
        status: computeAutoJobStatus(job),
      }));

      const freshData = {
        jobs: sortJobsByLastDateDesc(mappedJobs),
        admitCards: mappedAdmitCards,
        results: mappedResults,
        answerKeys: mappedAnswerKeys,
        syllabus: mappedSyllabus,
        admissions: sortJobsByLastDateDesc(mappedAdmissions),
        universityUpdates: mappedUniversityUpdates,
        scholarships: sortJobsByLastDateDesc(mappedScholarships),
        yojanas: mappedYojanas,
        blogs: blogs.map((b) => ({ ...b, description: "" })),
      };
      g.__sarkari_homepageCache = freshData;
      g.__sarkari_homepageCacheTime = Date.now();
      return freshData;
    } catch (err) {
      console.error("Homepage fetch error:", err);
      return null;
    }
  };

  const { searchParams } = new URL(req.url);
  const forceRefresh = searchParams.get("refresh") === "1" || searchParams.get("purge") === "1" || req.headers.get("cache-control")?.includes("no-cache");
  if (forceRefresh) {
    g.__sarkari_homepageCache = null;
    g.__sarkari_homepageCacheTime = 0;
  }

  if (!forceRefresh && g.__sarkari_homepageCache && now - (g.__sarkari_homepageCacheTime || 0) < CACHE_DURATION) {
    return NextResponse.json(g.__sarkari_homepageCache, {
      headers: {
        "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=86400",
        ...getCorsHeaders(req),
      },
    });
  }

  if (!g.__sarkari_homepageInFlight) {
    g.__sarkari_homepageInFlight = fetchHomepageFreshData().finally(() => {
      g.__sarkari_homepageInFlight = null;
    });
  }

  const freshData = await g.__sarkari_homepageInFlight;
  if (!freshData && !g.__sarkari_homepageCache) {
    return NextResponse.json(
      { error: "Homepage data temporarily unavailable" },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store, max-age=0",
          ...getCorsHeaders(req),
        },
      }
    );
  }

  const responseData = freshData || g.__sarkari_homepageCache;
  const cacheHeader = freshData
    ? "public, max-age=86400, s-maxage=86400, stale-while-revalidate=86400"
    : "public, max-age=60, s-maxage=60";

  return NextResponse.json(responseData, {
    headers: {
      "Cache-Control": cacheHeader,
      ...getCorsHeaders(req),
    },
  });
};
