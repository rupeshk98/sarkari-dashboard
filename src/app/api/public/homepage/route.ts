import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

let homepageCache: any = null;
let homepageCacheTime = 0;
const CACHE_DURATION = 10000; // 10 seconds in-memory cache

export async function GET() {
  if (homepageCache && Date.now() - homepageCacheTime < CACHE_DURATION) {
    return NextResponse.json(homepageCache, {
      headers: {
        "Cache-Control": "public, s-maxage=10, stale-while-revalidate=30",
        "Access-Control-Allow-Origin": "*",
      },
    });
  }

  try {
    const currentDate = new Date(Date.now() + 10 * 60 * 1000); // 10 min clock skew buffer
    const publicWhere: any = {
      isDraft: false,
      OR: [
        { publishedAt: null },
        { publishedAt: { lte: currentDate } },
      ],
    };

    const runHomepageQueries = (whereFilter: any) => Promise.all([
      prisma.jobPost.findMany({
        where: whereFilter,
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
        where: whereFilter,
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
      prisma.result.findMany({
        where: whereFilter,
        orderBy: { createdAt: "desc" },
        take: 10,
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
        where: whereFilter,
        orderBy: { createdAt: "desc" },
        take: 10,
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
        where: whereFilter,
        orderBy: { createdAt: "desc" },
        take: 10,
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
        where: whereFilter,
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          title: true,
          slug: true,
          lastDate: true,
          status: true,
          createdAt: true,
          state: true,
          tags: true,
        },
      }),
      prisma.universityUpdate.findMany({
        where: whereFilter,
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          title: true,
          slug: true,
          status: true,
          createdAt: true,
          state: true,
          tags: true,
        },
      }),
      prisma.scholarship.findMany({
        where: whereFilter,
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          title: true,
          slug: true,
          lastDate: true,
          status: true,
          createdAt: true,
          state: true,
          tags: true,
        },
      }),
      prisma.sarkariYojana.findMany({
        where: whereFilter,
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          title: true,
          slug: true,
          status: true,
          createdAt: true,
          state: true,
          tags: true,
        },
      }),
      prisma.blogPost.findMany({
        where: whereFilter,
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          title: true,
          slug: true,
          status: true,
          description: true,
          createdAt: true,
        },
      }),
    ]);

    let jobs, admitCards, results, answerKeys, syllabus, admissions, universityUpdates, scholarships, yojanas, blogs;
    try {
      [jobs, admitCards, results, answerKeys, syllabus, admissions, universityUpdates, scholarships, yojanas, blogs] = await runHomepageQueries(publicWhere);
    } catch (err: any) {
      console.warn("Primary homepage query failed, falling back to empty filter:", err?.message);
      [jobs, admitCards, results, answerKeys, syllabus, admissions, universityUpdates, scholarships, yojanas, blogs] = await runHomepageQueries({});
    }

    // Helper to supplement separate model list with JobPosts matching category if separate model list is empty/incomplete
    const supplementFromJobPosts = async (existingItems: any[], catKeyword: string, takeCount: number) => {
      const existingSlugs = new Set((existingItems || []).map(i => i.slug));
      try {
        const matchingJobPosts = await prisma.jobPost.findMany({
          where: {
            ...publicWhere,
            category: { contains: catKeyword, mode: "insensitive" },
          },
          orderBy: { createdAt: "desc" },
          take: takeCount,
          select: {
            id: true,
            title: true,
            slug: true,
            status: true,
            createdAt: true,
            state: true,
            tags: true,
            lastDate: true,
            examDate: true,
            resultDate: true,
          },
        });
        for (const jp of matchingJobPosts) {
          if (!existingSlugs.has(jp.slug)) {
            existingItems.push(jp);
            existingSlugs.add(jp.slug);
          }
        }
      } catch (err) {
        // ignore fallback errors
      }
      return existingItems.slice(0, takeCount);
    };

    admitCards = await supplementFromJobPosts(admitCards, "admit", 11);
    results = await supplementFromJobPosts(results, "result", 10);
    answerKeys = await supplementFromJobPosts(answerKeys, "answer", 10);
    syllabus = await supplementFromJobPosts(syllabus, "syllabus", 10);
    admissions = await supplementFromJobPosts(admissions, "admission", 10);
    universityUpdates = await supplementFromJobPosts(universityUpdates, "university", 10);
    scholarships = await supplementFromJobPosts(scholarships, "scholarship", 10);
    yojanas = await supplementFromJobPosts(yojanas, "yojana", 10);

    const mapItems = (raw: any[], category: string) => raw.map(item => ({
      id: item.id,
      title: item.title,
      slug: item.slug,
      category,
      education: "",
      state: item.state || "all-india",
      status: item.status || "NEW",
      lastDate: item.lastDate || item.examDate || item.resultDate || item.examType || item.university || item.provider || item.authority || "",
      totalPosts: 0,
      featured: false,
      tags: item.tags || "",
      createdAt: item.createdAt,
    }));

    const responseData = {
      jobs,
      admitCards: mapItems(admitCards, "admit-card"),
      results: mapItems(results, "result"),
      answerKeys: mapItems(answerKeys, "answer-key"),
      syllabus: mapItems(syllabus, "syllabus"),
      admissions: mapItems(admissions, "admission"),
      universityUpdates: mapItems(universityUpdates, "university-update"),
      scholarships: mapItems(scholarships, "scholarship"),
      yojanas: mapItems(yojanas, "yojana"),
      blogs,
    };

    homepageCache = responseData;
    homepageCacheTime = Date.now();

    return NextResponse.json(responseData, {
      headers: {
        "Cache-Control": "public, s-maxage=10, stale-while-revalidate=30",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (error: any) {
    console.error("GET /api/public/homepage error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch homepage data" },
      { status: 500 }
    );
  }
}
