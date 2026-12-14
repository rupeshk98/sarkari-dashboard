import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCorsHeaders, handleOptionsResponse } from "@/lib/cors";
import { sortJobsByLastDateDesc, computeAutoJobStatus } from "@/lib/date-sorter";

export async function OPTIONS(req: Request) {
  return handleOptionsResponse(req);
}

export const dynamic = "force-dynamic";

const g = globalThis as any;
if (!g.__sarkari_stateListingsInFlight) {
  g.__sarkari_stateListingsInFlight = new Map<string, Promise<any>>();
}
const stateListingsInFlight: Map<string, Promise<any>> = g.__sarkari_stateListingsInFlight;

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const state = searchParams.get("state")?.trim();
    const limitRaw = parseInt(searchParams.get("limit") ?? "20", 10);
    const limit = isNaN(limitRaw) || limitRaw < 1 ? 20 : Math.min(limitRaw, 50);

    if (!state) {
      return NextResponse.json(
        { error: "State parameter is required" },
        { status: 400, headers: getCorsHeaders(req) }
      );
    }

    const cacheKey = `${state.toLowerCase()}_limit${limit}`;

    let pending = stateListingsInFlight.get(cacheKey);
    if (!pending) {
      pending = (async () => {
        const normalizedState = state.toLowerCase();
        const isAllIndia =
          normalizedState === "all-india" ||
          normalizedState === "all" ||
          normalizedState === "all india" ||
          normalizedState === "india" ||
          normalizedState === "central";

        let stateFilterConditions: any[];
        if (isAllIndia) {
          stateFilterConditions = [
            { state: { equals: "all-india", mode: "insensitive" as const } },
            { state: { equals: "all india", mode: "insensitive" as const } },
            { state: { equals: "all", mode: "insensitive" as const } },
            { state: { equals: "india", mode: "insensitive" as const } },
            { state: { equals: "central", mode: "insensitive" as const } },
            { state: { equals: "", mode: "insensitive" as const } },
            { state: { contains: "all-india", mode: "insensitive" as const } },
            { state: { contains: "all india", mode: "insensitive" as const } },
            { state: { contains: "central", mode: "insensitive" as const } },
            { category: { contains: "all-india", mode: "insensitive" as const } },
          ];
        } else {
          const stateSearch = state.replace(/-/g, " ");
          const stateHyphen = state.replace(/\s+/g, "-");
          stateFilterConditions = [
            { state: { contains: state, mode: "insensitive" as const } },
            { state: { contains: stateSearch, mode: "insensitive" as const } },
            { state: { contains: stateHyphen, mode: "insensitive" as const } },
          ];
        }

        const publicWhere = {
          isDraft: false,
          visibility: "public",
          OR: stateFilterConditions,
        };

        const [
          jobs,
          admitCards,
          results,
          answerKeys,
          syllabus,
          admissions,
          universityUpdates,
          scholarships,
          yojanas,
        ] = await Promise.all([
      prisma.jobPost.findMany({
        where: publicWhere,
        orderBy: { createdAt: "desc" },
        take: limit,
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
        take: limit,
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
        take: limit,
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
        take: limit,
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
        take: limit,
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
        take: limit,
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
        where: publicWhere,
        orderBy: { createdAt: "desc" },
        take: limit,
        select: {
          id: true,
          title: true,
          slug: true,
          status: true,
          createdAt: true,
          state: true,
          tags: true,
          university: true,
        },
      }),
      prisma.scholarship.findMany({
        where: publicWhere,
        orderBy: { createdAt: "desc" },
        take: limit,
        select: {
          id: true,
          title: true,
          slug: true,
          status: true,
          createdAt: true,
          state: true,
          tags: true,
          provider: true,
        },
      }),
      prisma.sarkariYojana.findMany({
        where: publicWhere,
        orderBy: { createdAt: "desc" },
        take: limit,
        select: {
          id: true,
          title: true,
          slug: true,
          status: true,
          createdAt: true,
          state: true,
          tags: true,
          authority: true,
        },
      }),
    ]);

    const normalizeItems = (items: any[], type: string) =>
      items.map((item) => ({
        id: item.id,
        title: item.title,
        slug: item.slug,
        category: type,
        education: item.education || "",
        state: item.state || state,
        status: type === "admission" && item.lastDate ? computeAutoJobStatus(item) : (item.status || "NEW"),
        lastDate:
          item.lastDate ||
          item.releaseDate ||
          item.examDate ||
          item.resultDate ||
          item.examType ||
          item.university ||
          item.provider ||
          item.authority ||
          "",
        totalPosts: item.totalPosts || 0,
        featured: item.featured || false,
        tags: item.tags || "",
        createdAt: item.createdAt,
      }));

    const responsePayload = {
      jobs: sortJobsByLastDateDesc(
        jobs.map((item: any) => ({
          id: item.id,
          title: item.title,
          slug: item.slug,
          category: item.category || "job",
          education: item.education || "",
          state: item.state || state,
          designation: item.designation || "",
          status: item.lastDate ? computeAutoJobStatus(item) : (item.status || "NEW"),
          lastDate: item.lastDate || "",
          totalPosts: item.totalPosts || 0,
          featured: item.featured || false,
          tags: item.tags || "",
          createdAt: item.createdAt,
        }))
      ),
      admitCards: normalizeItems(admitCards, "admit-card"),
      results: normalizeItems(results, "result"),
      answerKeys: normalizeItems(answerKeys, "answer-key"),
      syllabus: normalizeItems(syllabus, "syllabus"),
      admissions: normalizeItems(admissions, "admission"),
      universityUpdates: normalizeItems(universityUpdates, "university-update"),
      scholarships: normalizeItems(scholarships, "scholarship"),
      yojanas: normalizeItems(yojanas, "yojana"),
    };

        return responsePayload;
      })().finally(() => {
        stateListingsInFlight.delete(cacheKey);
      });
      stateListingsInFlight.set(cacheKey, pending);
    }

    const responsePayload = await pending;

    return NextResponse.json(responsePayload, {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        ...getCorsHeaders(req),
      },
    });
  } catch (err: any) {
    console.error("GET /api/public/state-listings error:", err);
    return NextResponse.json(
      { error: "Failed to fetch state listings", details: err?.message || String(err) },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store, max-age=0",
          ...getCorsHeaders(req),
        },
      }
    );
  }
};
