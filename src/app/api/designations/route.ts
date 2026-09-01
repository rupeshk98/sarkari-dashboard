import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authorizeAdmin } from "@/lib/auth-guard";
import { getSessionCached } from "@/lib/auth-cache";
import { flushAllBackendCaches, revalidateFrontendAll } from "@/lib/cache-manager";

export const dynamic = "force-dynamic";

const designationsAdminCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 86400000; // 24 hours

export function clearDesignationsAdminCache() {
  designationsAdminCache.clear();
}

export const GET = async (req: Request) => {
  try {
    const { searchParams } = new URL(req.url);
    const cacheKey = req.url;
    const now = Date.now();
    const forceRefresh = searchParams.get("refresh") === "1" || searchParams.get("purge") === "1";
    if (!forceRefresh && designationsAdminCache.has(cacheKey)) {
      const cached = designationsAdminCache.get(cacheKey)!;
      if (now - cached.timestamp < CACHE_TTL) {
        return NextResponse.json(cached.data, {
          headers: {
            "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400",
          },
        });
      }
    }

    const designations = await prisma.designation.findMany({
      orderBy: { name: "asc" },
    });

    return NextResponse.json(designations, {
      headers: {
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400",
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to fetch designations" }, { status: 500 });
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

    const existingName = await prisma.designation.findUnique({ where: { name } });
    if (existingName) {
      return NextResponse.json({ error: "Designation with this name already exists" }, { status: 400 });
    }

    const existingSlug = await prisma.designation.findUnique({ where: { slug } });
    if (existingSlug) {
      return NextResponse.json({ error: "Designation with this slug already exists" }, { status: 400 });
    }

    const designation = await prisma.designation.create({
      data: {
        name,
        slug,
        isActive: true,
      },
    });

    clearDesignationsAdminCache();
    flushAllBackendCaches();
    revalidateFrontendAll().catch((err) => console.error("Auto revalidateFrontendAll error:", err));
    return NextResponse.json(designation, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to create designation" }, { status: 500 });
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
      return NextResponse.json({ error: "Missing required designation ID" }, { status: 400 });
    }

    const existingDesignation = await prisma.designation.findUnique({
      where: { id },
    });

    if (!existingDesignation) {
      return NextResponse.json({ error: "Designation not found" }, { status: 404 });
    }

    if (name && name !== existingDesignation.name) {
      const conflict = await prisma.designation.findUnique({ where: { name } });
      if (conflict) {
        return NextResponse.json({ error: "Designation with this name already exists" }, { status: 400 });
      }
    }

    if (slug && slug !== existingDesignation.slug) {
      const conflict = await prisma.designation.findUnique({ where: { slug } });
      if (conflict) {
        return NextResponse.json({ error: "Designation with this slug already exists" }, { status: 400 });
      }
    }

    const updatedDesignation = await prisma.designation.update({
      where: { id },
      data: {
        name: name !== undefined ? name : existingDesignation.name,
        slug: slug !== undefined ? slug : existingDesignation.slug,
        isActive: isActive !== undefined ? isActive : existingDesignation.isActive,
      },
    });

    clearDesignationsAdminCache();
    flushAllBackendCaches();
    revalidateFrontendAll().catch((err) => console.error("Auto revalidateFrontendAll error:", err));
    return NextResponse.json(updatedDesignation);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to update designation" }, { status: 500 });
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
      return NextResponse.json({ error: "Missing required designation ID" }, { status: 400 });
    }

    await prisma.designation.delete({
      where: { id },
    });

    clearDesignationsAdminCache();
    flushAllBackendCaches();
    revalidateFrontendAll().catch((err) => console.error("Auto revalidateFrontendAll error:", err));
    return NextResponse.json({ success: true, message: "Designation deleted successfully" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to delete designation" }, { status: 500 });
  }
};
