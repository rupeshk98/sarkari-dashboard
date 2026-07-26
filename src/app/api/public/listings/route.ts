import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

function getEducationConditions(educationStr: string) {
  const input = educationStr.trim().toLowerCase();
  const spaceInput = input.replace(/-/g, " ");
  const cleanPass = spaceInput.replace(/\bpass\b/gi, "").trim();

  const terms = new Set<string>([
    input,
    spaceInput,
    cleanPass,
  ]);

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
}

const listingsCache = new Map<string, { data: any; timestamp: number }>();
const LISTINGS_CACHE_TTL = 5000; // 5 seconds in-memory cache

/**
 * Public GET /api/public/listings
 * No auth required – used by the frontend to fetch job listings.
 */
export async function GET(req: Request) {
  const startTime = Date.now();
  try {
    const cacheKey = req.url;
    const now = Date.now();

    if (listingsCache.has(cacheKey)) {
      const cached = listingsCache.get(cacheKey)!;
      if (now - cached.timestamp < LISTINGS_CACHE_TTL) {
        console.log(`[API /api/public/listings] CACHE HIT for ${req.url} (${Date.now() - startTime}ms)`);
        return NextResponse.json(cached.data, {
          headers: {
            "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
            "Access-Control-Allow-Origin": "*",
          },
        });
      }
    }

    console.log(`[API /api/public/listings] CACHE MISS for ${req.url}`);
    const { searchParams } = new URL(req.url);

    const category = searchParams.get("category") ?? undefined;
    const education = searchParams.get("education") ?? undefined;
    const state = searchParams.get("state") ?? undefined;
    const designation = searchParams.get("designation") ?? undefined;
    const search = searchParams.get("search") ?? undefined;
    const featured = searchParams.get("featured") === "true" ? true : undefined;
    const limitRaw = parseInt(searchParams.get("limit") ?? "50", 10);
    const limit = Math.min(isNaN(limitRaw) ? 50 : limitRaw, 200);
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

    const dbStartTime = Date.now();

    if (isSeparateModel) {
      const currentDate = new Date(Date.now() + 10 * 60 * 1000); // 10 minute buffer for clock skew
      const andConditions: any[] = [
        { isDraft: false },
        { publishedAt: { lte: currentDate } },
      ];

      if (state) {
        const stateSearch = state.replace(/-/g, " ");
        andConditions.push({
          OR: [
            { state: { equals: state, mode: "insensitive" } },
            { state: { equals: stateSearch, mode: "insensitive" } },
            { state: { contains: stateSearch, mode: "insensitive" } },
          ],
        });
      }

      if (search) {
        andConditions.push({
          title: { contains: search, mode: "insensitive" },
        });
      }

      const where = { AND: andConditions };

      const runQuery = async (whereFilter: any): Promise<[number, any[]]> => {
        if (modelCategory === "admit-card" || modelCategory === "admit-cards") {
          return Promise.all([
            prisma.admitCard.count({ where: whereFilter }),
            prisma.admitCard.findMany({
              where: whereFilter,
              orderBy: { createdAt: "desc" },
              select: { id: true, title: true, slug: true, examDate: true, status: true, createdAt: true, state: true, tags: true },
            })
          ]);
        } else if (modelCategory === "result" || modelCategory === "results") {
          return Promise.all([
            prisma.result.count({ where: whereFilter }),
            prisma.result.findMany({
              where: whereFilter,
              orderBy: { createdAt: "desc" },
              select: { id: true, title: true, slug: true, resultDate: true, status: true, createdAt: true, state: true, tags: true },
            })
          ]);
        } else if (modelCategory === "syllabus") {
          return Promise.all([
            prisma.syllabus.count({ where: whereFilter }),
            prisma.syllabus.findMany({
              where: whereFilter,
              orderBy: { createdAt: "desc" },
              select: { id: true, title: true, slug: true, examType: true, status: true, createdAt: true, state: true, tags: true },
            })
          ]);
        } else if (modelCategory === "answer-key" || modelCategory === "answer-keys") {
          return Promise.all([
            prisma.answerKey.count({ where: whereFilter }),
            prisma.answerKey.findMany({
              where: whereFilter,
              orderBy: { createdAt: "desc" },
              select: { id: true, title: true, slug: true, examDate: true, status: true, createdAt: true, state: true, tags: true },
            })
          ]);
        } else if (modelCategory === "admission" || modelCategory === "admissions") {
          return Promise.all([
            prisma.admission.count({ where: whereFilter }),
            prisma.admission.findMany({
              where: whereFilter,
              orderBy: { createdAt: "desc" },
              select: { id: true, title: true, slug: true, lastDate: true, status: true, createdAt: true, state: true, tags: true },
            })
          ]);
        } else if (modelCategory === "university-update" || modelCategory === "university-updates") {
          return Promise.all([
            prisma.universityUpdate.count({ where: whereFilter }),
            prisma.universityUpdate.findMany({
              where: whereFilter,
              orderBy: { createdAt: "desc" },
              select: { id: true, title: true, slug: true, status: true, createdAt: true, state: true, tags: true, university: true },
            })
          ]);
        } else if (modelCategory === "scholarship" || modelCategory === "scholarships") {
          return Promise.all([
            prisma.scholarship.count({ where: whereFilter }),
            prisma.scholarship.findMany({
              where: whereFilter,
              orderBy: { createdAt: "desc" },
              select: { id: true, title: true, slug: true, lastDate: true, status: true, createdAt: true, state: true, tags: true, provider: true },
            })
          ]);
        } else if (modelCategory === "yojana" || modelCategory === "yojanas") {
          return Promise.all([
            prisma.sarkariYojana.count({ where: whereFilter }),
            prisma.sarkariYojana.findMany({
              where: whereFilter,
              orderBy: { createdAt: "desc" },
              select: { id: true, title: true, slug: true, status: true, createdAt: true, state: true, tags: true, authority: true },
            })
          ]);
        }
        return [0, []];
      };

      const catSearch = modelCategory.split("-")[0];
      const jobWhere: any = {
        AND: [
          ...andConditions,
          { category: { contains: catSearch, mode: "insensitive" } },
        ],
      };

      // Run separate model query and jobPost fallback query IN PARALLEL for maximum performance
      const [sepResult, jobPostsMatching] = await Promise.all([
        runQuery(where).catch(() => [0, []] as [number, any[]]),
        prisma.jobPost.findMany({
          where: jobWhere,
          orderBy: { createdAt: "desc" },
          take: limit * 2,
          select: {
            id: true,
            title: true,
            slug: true,
            category: true,
            education: true,
            state: true,
            status: true,
            lastDate: true,
            createdAt: true,
            tags: true,
          },
        }).catch(() => []),
      ]);

      const [, sepJobs] = sepResult;
      const combined = [...sepJobs, ...jobPostsMatching];

      // Deduplicate by slug
      const seenSlugs = new Set<string>();
      const uniqueJobs: any[] = [];
      for (const item of combined) {
        if (item && item.slug && !seenSlugs.has(item.slug)) {
          seenSlugs.add(item.slug);
          uniqueJobs.push(item);
        }
      }

      // Sort by createdAt desc
      uniqueJobs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      const total = uniqueJobs.length;
      const rawJobs = uniqueJobs.slice((page - 1) * limit, page * limit);

      const jobs = rawJobs.map((item) => ({
        id: item.id,
        title: item.title,
        slug: item.slug,
        category: category,
        education: item.education || "",
        state: item.state || "all-india",
        status: item.status || "NEW",
        lastDate: item.lastDate || item.examDate || item.resultDate || item.examType || item.university || item.provider || item.authority || "",
        totalPosts: item.totalPosts || 0,
        featured: item.featured || false,
        tags: item.tags || "",
        createdAt: item.createdAt,
      }));

      const dbDuration = Date.now() - dbStartTime;
      if (dbDuration > 500) {
        console.warn(`[API /api/public/listings] SLOW QUERY WARNING: Separate model query took ${dbDuration}ms`);
      } else {
        console.log(`[API /api/public/listings] Separate model DB query completed in ${dbDuration}ms`);
      }

      const responsePayload = { jobs, total, page, limit };
      listingsCache.set(cacheKey, { data: responsePayload, timestamp: now });

      const totalDuration = Date.now() - startTime;
      console.log(`[API /api/public/listings] Total execution time: ${totalDuration}ms`);

      return NextResponse.json(
        responsePayload,
        {
          headers: {
            "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
            "Access-Control-Allow-Origin": "*",
          },
        }
      );
    }

    const currentDate = new Date(Date.now() + 10 * 60 * 1000);
    const andConditions: any[] = [
      { isDraft: false },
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
      const stateSearch = state.replace(/-/g, " ");
      andConditions.push({
        OR: [
          { state: { equals: state, mode: "insensitive" } },
          { state: { equals: stateSearch, mode: "insensitive" } },
          { state: { contains: stateSearch, mode: "insensitive" } },
        ],
      });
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

    let total = 0;
    let jobs: any[] = [];

    try {
      [total, jobs] = await Promise.all([
        prisma.jobPost.count({ where }),
        prisma.jobPost.findMany({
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
        }),
      ]);
    } catch (dbErr: any) {
      try {
        [total, jobs] = await Promise.all([
          prisma.jobPost.count({}),
          prisma.jobPost.findMany({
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
          }),
        ]);
      } catch (fallbackErr) {
        total = 0;
        jobs = [];
      }
    }

    const dbDuration = Date.now() - dbStartTime;
    if (dbDuration > 500) {
      console.warn(`[API /api/public/listings] SLOW QUERY WARNING: JobPost query took ${dbDuration}ms`);
    } else {
      console.log(`[API /api/public/listings] JobPost DB query completed in ${dbDuration}ms`);
    }

    const responsePayload = { jobs, total, page, limit };
    listingsCache.set(cacheKey, { data: responsePayload, timestamp: now });

    const totalDuration = Date.now() - startTime;
    console.log(`[API /api/public/listings] Total execution time: ${totalDuration}ms`);

    return NextResponse.json(
      responsePayload,
      {
        headers: {
          "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: "Failed to fetch listings", details: err?.message || String(err) },
      { status: 500 }
    );
  }
}
