import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authorizeAdmin, authorizeContentAction } from "@/lib/auth-guard";
import { flushAllBackendCaches, revalidateFrontendAll } from "@/lib/cache-manager";
import { getRouteCache, clearEducationsAdminCache } from "@/lib/route-caches";

export const dynamic = "force-dynamic";

const educationsAdminCache = getRouteCache<{ data: any; timestamp: number }>("educations-admin");
const CACHE_TTL = 86400000; // 24 hours

export const GET = async (req: Request) => {
  try {
    const authCheck = await authorizeContentAction();
    if (authCheck instanceof NextResponse) return authCheck;

    const { searchParams } = new URL(req.url);
    const cacheKey = req.url;
    const now = Date.now();
    const forceRefresh = searchParams.get("refresh") === "1" || searchParams.get("purge") === "1";
    if (!forceRefresh && educationsAdminCache.has(cacheKey)) {
      const cached = educationsAdminCache.get(cacheKey)!;
      if (now - cached.timestamp < CACHE_TTL) {
        return NextResponse.json(cached.data, {
          headers: {
            "Cache-Control": "private, no-store, max-age=0, must-revalidate",
          },
        });
      }
    }

    const educations = await prisma.education.findMany({
      orderBy: { name: "asc" },
    });

    return NextResponse.json(educations, {
      headers: {
        "Cache-Control": "private, no-store, max-age=0, must-revalidate",
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to fetch educations" }, { status: 500 });
  }
};

export const POST = async (req: Request) => {
  try {
    const authCheck = await authorizeAdmin();
    if (authCheck instanceof NextResponse) {
      return authCheck;
    }

    const body = await req.json();
    const { name, slug } = body;

    if (!name || !slug) {
      return NextResponse.json({ error: "Missing required fields: name and slug" }, { status: 400 });
    }

    const existingName = await prisma.education.findUnique({ where: { name } });
    if (existingName) {
      return NextResponse.json({ error: "Education level with this name already exists" }, { status: 400 });
    }

    const existingSlug = await prisma.education.findUnique({ where: { slug } });
    if (existingSlug) {
      return NextResponse.json({ error: "Education level with this slug already exists" }, { status: 400 });
    }

    const education = await prisma.education.create({
      data: {
        name,
        slug,
        isActive: true,
      },
    });

    clearEducationsAdminCache();
    flushAllBackendCaches();
    await revalidateFrontendAll().catch((err) => console.error("Auto revalidateFrontendAll error:", err));
    return NextResponse.json(education, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to create education level" }, { status: 500 });
  }
};

export const PATCH = async (req: Request) => {
  try {
    const authCheck = await authorizeAdmin();
    if (authCheck instanceof NextResponse) {
      return authCheck;
    }

    const body = await req.json();
    const { id, name, slug, isActive } = body;

    if (!id) {
      return NextResponse.json({ error: "Missing required education ID" }, { status: 400 });
    }

    const existingEducation = await prisma.education.findUnique({
      where: { id },
    });

    if (!existingEducation) {
      return NextResponse.json({ error: "Education level not found" }, { status: 404 });
    }

    if (name && name !== existingEducation.name) {
      const conflict = await prisma.education.findUnique({ where: { name } });
      if (conflict) {
        return NextResponse.json({ error: "Education level with this name already exists" }, { status: 400 });
      }
    }

    if (slug && slug !== existingEducation.slug) {
      const conflict = await prisma.education.findUnique({ where: { slug } });
      if (conflict) {
        return NextResponse.json({ error: "Education level with this slug already exists" }, { status: 400 });
      }
    }

    const updatedEducation = await prisma.education.update({
      where: { id },
      data: {
        name: name !== undefined ? name : existingEducation.name,
        slug: slug !== undefined ? slug : existingEducation.slug,
        isActive: isActive !== undefined ? isActive : existingEducation.isActive,
      },
    });

    const jobCount = await prisma.jobPost.count({
      where: {
        OR: [
          { education: { equals: updatedEducation.name, mode: "insensitive" } },
          { education: { equals: updatedEducation.slug, mode: "insensitive" } },
        ],
      },
    });

    clearEducationsAdminCache();
    flushAllBackendCaches();
    await revalidateFrontendAll().catch((err) => console.error("Auto revalidateFrontendAll error:", err));
    return NextResponse.json({
      ...updatedEducation,
      jobCount,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to update education level" }, { status: 500 });
  }
};

export const DELETE = async (req: Request) => {
  try {
    const authCheck = await authorizeAdmin();
    if (authCheck instanceof NextResponse) {
      return authCheck;
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Missing required education ID" }, { status: 400 });
    }

    await prisma.education.delete({
      where: { id },
    });

    clearEducationsAdminCache();
    flushAllBackendCaches();
    await revalidateFrontendAll().catch((err) => console.error("Auto revalidateFrontendAll error:", err));
    return NextResponse.json({ success: true, message: "Education level deleted successfully" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to delete education level" }, { status: 500 });
  }
};
