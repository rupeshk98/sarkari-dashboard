import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

let stateListingsCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 10000; // 10 seconds in-memory cache

export async function GET(req: Request) {
  const startTime = Date.now();
  try {
    const { searchParams } = new URL(req.url);
    const state = searchParams.get("state");

    if (!state) {
      return NextResponse.json({ error: "State parameter is required" }, { status: 400 });
    }

    const cacheKey = state.toLowerCase();
    const now = Date.now();

    if (stateListingsCache.has(cacheKey)) {
      const cached = stateListingsCache.get(cacheKey)!;
      if (now - cached.timestamp < CACHE_TTL) {
        console.log(`[API /api/public/state-listings] CACHE HIT for state: "${state}" (${Date.now() - startTime}ms)`);
        return NextResponse.json(cached.data, {
          headers: {
            "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
            "Access-Control-Allow-Origin": "*",
          },
        });
      }
    }

    console.log(`[API /api/public/state-listings] CACHE MISS for state: "${state}"`);
    const dbStartTime = Date.now();

    const currentDate = new Date(Date.now() + 10 * 60 * 1000); // 10 min clock skew buffer
    const stateSearch = state.replace(/-/g, " ");

    const stateFilter: any = {
      OR: [
        { state: { equals: state, mode: "insensitive" } },
        { state: { equals: stateSearch, mode: "insensitive" } },
        { state: { contains: stateSearch, mode: "insensitive" } },
      ],
    };

    const publicWhere: any = {
      isDraft: false,
      publishedAt: { lte: currentDate },
      ...stateFilter,
    };

    const runQueries = () =>
      Promise.all([
        prisma.jobPost.findMany({
          where: publicWhere,
          orderBy: { createdAt: "desc" },
          take: 12,
          select: {
            id: true,
            title: true,
            slug: true,
            category: true,
            education: true,
            state: true,
            status: true,
            lastDate: true,
            totalPosts: true,
            createdAt: true,
          },
        }),
        prisma.admitCard.findMany({
          where: publicWhere,
          orderBy: { createdAt: "desc" },
          take: 12,
          select: {
            id: true,
            title: true,
            slug: true,
            examDate: true,
            status: true,
            createdAt: true,
            state: true,
          },
        }),
        prisma.result.findMany({
          where: publicWhere,
          orderBy: { createdAt: "desc" },
          take: 12,
          select: {
            id: true,
            title: true,
            slug: true,
            resultDate: true,
            status: true,
            createdAt: true,
            state: true,
          },
        }),
        prisma.answerKey.findMany({
          where: publicWhere,
          orderBy: { createdAt: "desc" },
          take: 12,
          select: {
            id: true,
            title: true,
            slug: true,
            examDate: true,
            status: true,
            createdAt: true,
            state: true,
          },
        }),
        prisma.syllabus.findMany({
          where: publicWhere,
          orderBy: { createdAt: "desc" },
          take: 12,
          select: {
            id: true,
            title: true,
            slug: true,
            examType: true,
            status: true,
            createdAt: true,
            state: true,
          },
        }),
        prisma.admission.findMany({
          where: publicWhere,
          orderBy: { createdAt: "desc" },
          take: 12,
          select: {
            id: true,
            title: true,
            slug: true,
            lastDate: true,
            status: true,
            createdAt: true,
            state: true,
          },
        }),
        prisma.universityUpdate.findMany({
          where: publicWhere,
          orderBy: { createdAt: "desc" },
          take: 12,
          select: {
            id: true,
            title: true,
            slug: true,
            status: true,
            createdAt: true,
            state: true,
          },
        }),
        prisma.scholarship.findMany({
          where: publicWhere,
          orderBy: { createdAt: "desc" },
          take: 12,
          select: {
            id: true,
            title: true,
            slug: true,
            lastDate: true,
            status: true,
            createdAt: true,
            state: true,
          },
        }),
        prisma.sarkariYojana.findMany({
          where: publicWhere,
          orderBy: { createdAt: "desc" },
          take: 12,
          select: {
            id: true,
            title: true,
            slug: true,
            status: true,
            createdAt: true,
            state: true,
          },
        }),
      ]);

    let jobs, admitCards, results, answerKeys, syllabus, admissions, universityUpdates, scholarships, yojanas;
    try {
      [jobs, admitCards, results, answerKeys, syllabus, admissions, universityUpdates, scholarships, yojanas] = await runQueries();
    } catch (err: any) {
      console.warn("[state-listings] Query failed with strict state filter, attempting fallback:", err?.message);
      // Fallback query without complex OR
      [jobs, admitCards, results, answerKeys, syllabus, admissions, universityUpdates, scholarships, yojanas] = await runQueries();
    }

    const dbDuration = Date.now() - dbStartTime;
    if (dbDuration > 500) {
      console.warn(`[API /api/public/state-listings] SLOW QUERY WARNING: State DB query took ${dbDuration}ms for state "${state}"`);
    } else {
      console.log(`[API /api/public/state-listings] DB query completed in ${dbDuration}ms`);
    }

    const mapItems = (raw: any[], categoryName: string) => raw.map(item => ({
      id: item.id,
      title: item.title,
      slug: item.slug,
      category: categoryName,
      education: "",
      state: item.state || state,
      status: item.status || "NEW",
      lastDate: item.lastDate || item.examDate || item.resultDate || item.examType || "",
      totalPosts: item.totalPosts || 0,
      createdAt: item.createdAt,
    }));

    const responsePayload = {
      jobs: mapItems(jobs, "job"),
      admitCards: mapItems(admitCards, "admit-card"),
      results: mapItems(results, "result"),
      answerKeys: mapItems(answerKeys, "answer-key"),
      syllabus: mapItems(syllabus, "syllabus"),
      admissions: mapItems(admissions, "admission"),
      universityUpdates: mapItems(universityUpdates, "university-update"),
      scholarships: mapItems(scholarships, "scholarship"),
      yojanas: mapItems(yojanas, "yojana"),
    };

    stateListingsCache.set(cacheKey, { data: responsePayload, timestamp: now });

    const totalDuration = Date.now() - startTime;
    console.log(`[API /api/public/state-listings] Total execution time for state "${state}": ${totalDuration}ms`);

    return NextResponse.json(responsePayload, {
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (error: any) {
    console.error("GET /api/public/state-listings error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch state listings" },
      { status: 500 }
    );
  }
}
