import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCorsHeaders, handleOptionsResponse } from "@/lib/cors";

export async function OPTIONS(req: Request) {
  return handleOptionsResponse(req);
}

export const dynamic = "force-dynamic";

let homepageCache: any = null;
let homepageCacheTime = 0;
const CACHE_DURATION = 300000; // 5 minutes in-memory cache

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
            description: true,
            views: true,
            createdAt: true,
          },
        }),
      ]);

      homepageCache = {
        jobs,
        admitCards,
        results,
        answerKeys,
        syllabus,
        admissions,
        universityUpdates,
        scholarships,
        yojanas,
        blogs,
      };
      homepageCacheTime = Date.now();
    } catch (err) {
      console.error("Homepage fetch error:", err);
      if (!homepageCache) {
        homepageCache = {
          jobs: [], admitCards: [], results: [], answerKeys: [], syllabus: [],
          admissions: [], universityUpdates: [], scholarships: [], yojanas: [], blogs: []
        };
      }
    }
  };

  if (homepageCache && now - homepageCacheTime < CACHE_DURATION) {
    return NextResponse.json(homepageCache, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        ...getCorsHeaders(req),
      },
    });
  }

  if (!homepageCache) {
    await Promise.race([
      fetchHomepageFreshData(),
      new Promise((resolve) => setTimeout(resolve, 1200)),
    ]);
  } else {
    fetchHomepageFreshData();
  }

  return NextResponse.json(homepageCache || {
    jobs: [], admitCards: [], results: [], answerKeys: [], syllabus: [],
    admissions: [], universityUpdates: [], scholarships: [], yojanas: [], blogs: []
  }, {
    headers: {
      "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      ...getCorsHeaders(req),
    },
  });
}
