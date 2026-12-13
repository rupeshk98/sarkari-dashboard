import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCorsHeaders, handleOptionsResponse } from "@/lib/cors";
import { sortJobsByLastDateDesc, computeAutoJobStatus } from "@/lib/date-sorter";

export async function OPTIONS(req: Request) {
  return handleOptionsResponse(req);
}

export const dynamic = "force-dynamic";

const g = globalThis as any;
if (!g.__sarkari_listingsCache) {
  g.__sarkari_listingsCache = new Map<string, { data: any; timestamp: number }>();
}
if (!g.__sarkari_listingsInFlight) {
  g.__sarkari_listingsInFlight = new Map<string, Promise<any>>();
}
const listingsCache: Map<string, { data: any; timestamp: number }> = g.__sarkari_listingsCache;
const listingsInFlight: Map<string, Promise<any>> = g.__sarkari_listingsInFlight;
const LISTINGS_CACHE_TTL = 86400000; // 24 hours

const getEducationConditions = (educationStr: string) => {
  const input = educationStr.trim().toLowerCase();
  const spaceInput = input.replace(/-/g, " ");
  const cleanPass = spaceInput.replace(/\bpass\b/gi, "").trim();

  const terms = new Set<string>([
    input,
    spaceInput,
    cleanPass,
  ]);

  if (input.includes("12th") || input === "intermediate" || input === "10+2" || input === "inter" || input === "hsc") {
    terms.add("12th");
    terms.add("10+2");
    terms.add("intermediate");
    terms.add("inter");
    terms.add("hsc");
    terms.add("senior secondary");
  }
  if (input.includes("10th") || input === "matric" || input === "matriculation" || input === "ssc" || input === "high-school") {
    terms.add("10th");
    terms.add("matric");
    terms.add("matriculation");
    terms.add("high school");
  }
  if (input.includes("8th")) {
    terms.add("8th");
    terms.add("middle");
  }
  if (input.includes("5th")) {
    terms.add("5th");
    terms.add("primary");
  }

  if (input === "bcom" || input === "b-com" || input === "b.com") {
    terms.add("b.com");
    terms.add("bcom");
    terms.add("b com");
    terms.add("commerce");
  }
  if (input === "btech" || input === "b-tech" || input === "b.tech" || input === "be" || input === "b.e" || input === "btech-be") {
    terms.add("b.tech");
    terms.add("btech");
    terms.add("b.e");
    terms.add("b tech");
    terms.add("b e");
    terms.add("engineering");
  }
  if (input === "diploma") {
    terms.add("diploma");
    terms.add("polytechnic");
  }
  if (input === "iti") {
    terms.add("iti");
    terms.add("trade");
  }
  if (input === "graduate" || input === "any-graduate" || input === "graduation") {
    terms.add("graduate");
    terms.add("graduation");
    terms.add("degree");
  }
  if (input === "post-graduate" || input === "pg" || input === "postgraduate") {
    terms.add("post graduate");
    terms.add("postgraduate");
    terms.add("master");
    terms.add("pg");
  }
  if (input === "bsc" || input === "b-sc" || input === "b.sc") {
    terms.add("b.sc");
    terms.add("bsc");
    terms.add("b sc");
  }
  if (input === "msc" || input === "m-sc" || input === "m.sc") {
    terms.add("m.sc");
    terms.add("msc");
    terms.add("m sc");
  }
  if (input === "ba" || input === "b.a") {
    terms.add("b.a");
    terms.add("ba");
  }
  if (input === "ma" || input === "m.a") {
    terms.add("m.a");
    terms.add("ma");
  }

  // Generate dotted variations e.g. "bcom" -> "b.com", "mca" -> "m.c.a"
  if (/^[a-z]{2,5}$/.test(input)) {
    const firstDot = input.charAt(0) + "." + input.slice(1);
    terms.add(firstDot);
  }

  return Array.from(terms)
    .filter(Boolean)
    .map((term) => ({ education: { contains: term, mode: "insensitive" } }));
};

/**
 * Public GET /api/public/listings
 * No auth required – used by the frontend to fetch job listings.
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const forceRefresh = searchParams.get("refresh") === "1" || searchParams.get("purge") === "1" || req.headers.get("cache-control")?.includes("no-cache");
    const cacheKey = req.url;
    const now = Date.now();

    if (!forceRefresh && listingsCache.has(cacheKey)) {
      const cached = listingsCache.get(cacheKey)!;
      if (now - cached.timestamp < LISTINGS_CACHE_TTL) {
        return NextResponse.json(cached.data, {
          headers: {
            "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=86400",
            ...getCorsHeaders(req),
          },
        });
      }
    }

    let pending = listingsInFlight.get(cacheKey);
    if (!pending) {
      pending = (async () => {
        const category = searchParams.get("category") ?? undefined;
        const education = searchParams.get("education") ?? undefined;
        const state = searchParams.get("state") ?? undefined;
        const designation = searchParams.get("designation") ?? undefined;
        const search = searchParams.get("search") ?? undefined;
        const featured = searchParams.get("featured") === "true" ? true : undefined;
        const limitRaw = parseInt(searchParams.get("limit") ?? "50", 10);
        const limit = isNaN(limitRaw) || limitRaw < 1 ? 50 : Math.min(limitRaw, 100);
        const pageRaw = parseInt(searchParams.get("page") ?? "1", 10);
        const page = isNaN(pageRaw) || pageRaw < 1 ? 1 : pageRaw;

        const modelCategory = category?.toLowerCase();
        const isSeparateModel = modelCategory && [
          "admit-card", "admit-cards",
          "result", "results",
          "syllabus",
          "answer-key", "answer-keys",
          "admission", "admissions",
          "university-update", "university-updates",
          "scholarship", "scholarships",
          "yojana", "yojanas"
        ].includes(modelCategory);

        if (isSeparateModel) {
      let total = 0;
      let rawJobs: any[] = [];
      const currentDate = new Date();
      const where: Record<string, any> = {
        isDraft: false,
        visibility: "public",
        publishedAt: { lte: currentDate },
      };
      if (state) {
        const normalizedState = state.toLowerCase();
        const isAllIndia =
          normalizedState === "all-india" ||
          normalizedState === "all" ||
          normalizedState === "all india" ||
          normalizedState === "india" ||
          normalizedState === "central";

        if (isAllIndia) {
          where.OR = [
            { state: { equals: "all-india", mode: "insensitive" } },
            { state: { equals: "all india", mode: "insensitive" } },
            { state: { equals: "all", mode: "insensitive" } },
            { state: { equals: "india", mode: "insensitive" } },
            { state: { equals: "central", mode: "insensitive" } },
            { state: { equals: "", mode: "insensitive" } },
          ];
        } else {
          const stateSearch = state.replace(/-/g, " ");
          const stateHyphen = state.replace(/\s+/g, "-");
          where.OR = [
            { state: { contains: state, mode: "insensitive" } },
            { state: { contains: stateSearch, mode: "insensitive" } },
            { state: { contains: stateHyphen, mode: "insensitive" } },
          ];
        }
      }
      if (search) where.title = { contains: search, mode: "insensitive" };      const runQuery = async (whereFilter: any): Promise<[number, any[]]> => {
        let items: any[] = [];
          if (modelCategory === "admit-card" || modelCategory === "admit-cards") {
            items = await prisma.admitCard.findMany({
              where: whereFilter,
              orderBy: { createdAt: "desc" },
              skip: (page - 1) * limit,
              take: limit,
              select: { id: true, title: true, slug: true, releaseDate: true, examDate: true, status: true, createdAt: true, state: true, tags: true },
            });
          } else if (modelCategory === "result" || modelCategory === "results") {
            items = await prisma.result.findMany({
              where: whereFilter,
              orderBy: { createdAt: "desc" },
              skip: (page - 1) * limit,
              take: limit,
              select: { id: true, title: true, slug: true, resultDate: true, status: true, createdAt: true, state: true, tags: true },
            });
          } else if (modelCategory === "syllabus") {
            items = await prisma.syllabus.findMany({
              where: whereFilter,
              orderBy: { createdAt: "desc" },
              skip: (page - 1) * limit,
              take: limit,
              select: { id: true, title: true, slug: true, examType: true, status: true, createdAt: true, state: true, tags: true },
            });
          } else if (modelCategory === "answer-key" || modelCategory === "answer-keys") {
            items = await prisma.answerKey.findMany({
              where: whereFilter,
              orderBy: { createdAt: "desc" },
              skip: (page - 1) * limit,
              take: limit,
              select: { id: true, title: true, slug: true, examDate: true, status: true, createdAt: true, state: true, tags: true },
            });
          } else if (modelCategory === "admission" || modelCategory === "admissions") {
            items = await prisma.admission.findMany({
              where: whereFilter,
              orderBy: { createdAt: "desc" },
              skip: (page - 1) * limit,
              take: limit,
              select: { id: true, title: true, slug: true, lastDate: true, status: true, createdAt: true, state: true, tags: true },
            });
          } else if (modelCategory === "university-update" || modelCategory === "university-updates") {
            items = await prisma.universityUpdate.findMany({
              where: whereFilter,
              orderBy: { createdAt: "desc" },
              skip: (page - 1) * limit,
              take: limit,
              select: { id: true, title: true, slug: true, status: true, createdAt: true, state: true, tags: true, university: true },
            });
          } else if (modelCategory === "scholarship" || modelCategory === "scholarships") {
            items = await prisma.scholarship.findMany({
              where: whereFilter,
              orderBy: { createdAt: "desc" },
              skip: (page - 1) * limit,
              take: limit,
              select: { id: true, title: true, slug: true, status: true, createdAt: true, state: true, tags: true, provider: true },
            });
          } else if (modelCategory === "yojana" || modelCategory === "yojanas") {
            items = await prisma.sarkariYojana.findMany({
              where: whereFilter,
              orderBy: { createdAt: "desc" },
              skip: (page - 1) * limit,
              take: limit,
              select: { id: true, title: true, slug: true, status: true, createdAt: true, state: true, tags: true, authority: true },
            });
          }
        return [items.length, items];
      };

      [total, rawJobs] = await runQuery(where);

      const jobs = rawJobs.map((item) => ({
        id: item.id,
        title: item.title,
        slug: item.slug,
        category: category,
        education: "",
        state: item.state || "all-india",
        status: item.status || "NEW",
        lastDate: item.releaseDate || item.lastDate || item.examDate || item.resultDate || item.examType || item.university || item.provider || item.authority || "",
        totalPosts: 0,
        featured: false,
        tags: item.tags || "",
        createdAt: item.createdAt,
      }));

          const responsePayload = { jobs, total, page, limit };
          listingsCache.set(cacheKey, { data: responsePayload, timestamp: Date.now() });
          return responsePayload;
        }

    const currentDate = new Date();
    const andConditions: any[] = [
      { isDraft: false },
      { visibility: "public" },
      { publishedAt: { lte: currentDate } },
    ];

    if (category) {
      const lowerCat = category.toLowerCase();
      if (lowerCat === "police-defence" || lowerCat === "police/defence" || lowerCat === "police") {
        andConditions.push({
          OR: [
            { category: { contains: "police", mode: "insensitive" } },
            { category: { contains: "defence", mode: "insensitive" } },
          ],
        });
      } else {
        andConditions.push({
          category: { contains: category, mode: "insensitive" },
        });
      }
    }

    if (state) {
      const normalizedState = state.toLowerCase();
      const isAllIndia =
        normalizedState === "all-india" ||
        normalizedState === "all" ||
        normalizedState === "all india" ||
        normalizedState === "india" ||
        normalizedState === "central";

      if (isAllIndia) {
        andConditions.push({
          OR: [
            { state: { equals: "all-india", mode: "insensitive" } },
            { state: { equals: "all india", mode: "insensitive" } },
            { state: { equals: "all", mode: "insensitive" } },
            { state: { equals: "india", mode: "insensitive" } },
            { state: { equals: "central", mode: "insensitive" } },
            { state: { equals: "", mode: "insensitive" } },
          ],
        });
      } else {
        const stateSearch = state.replace(/-/g, " ");
        const stateHyphen = state.replace(/\s+/g, "-");
        andConditions.push({
          OR: [
            { state: { contains: state, mode: "insensitive" } },
            { state: { contains: stateSearch, mode: "insensitive" } },
            { state: { contains: stateHyphen, mode: "insensitive" } },
          ],
        });
      }
    }

    if (education) {
      const eduConditions = getEducationConditions(education);
      if (eduConditions.length > 0) {
        andConditions.push({ OR: eduConditions });
      }
    }

    if (designation) {
      const desgSearch = designation.replace(/-/g, " ");
      andConditions.push({
        OR: [
          { designation: { contains: designation, mode: "insensitive" } },
          { designation: { contains: desgSearch, mode: "insensitive" } },
        ],
      });
    }

    if (search) {
      andConditions.push({
        title: { contains: search, mode: "insensitive" },
      });
    }

    if (featured !== undefined) {
      andConditions.push({ featured });
    }

    const where: Record<string, any> = andConditions.length > 0 ? { AND: andConditions } : {};

    const rawJobs = await prisma.jobPost.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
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
    });
    const mappedJobs = rawJobs.map((j) => ({
      ...j,
      status: computeAutoJobStatus(j),
    }));
    const jobs = sortJobsByLastDateDesc(mappedJobs);
    const total = jobs.length;

        const responsePayload = { jobs, total, page, limit };
        listingsCache.set(cacheKey, { data: responsePayload, timestamp: Date.now() });
        return responsePayload;
      })().finally(() => {
        listingsInFlight.delete(cacheKey);
      });
      listingsInFlight.set(cacheKey, pending);
    }

    const responsePayload = await pending;

    return NextResponse.json(
      responsePayload,
      {
        headers: {
          "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=86400",
          ...getCorsHeaders(req),
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: "Failed to fetch listings", details: err?.message || String(err) },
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
