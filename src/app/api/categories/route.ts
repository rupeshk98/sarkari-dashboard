import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authorizeAdmin, authorizeContentAction } from "@/lib/auth-guard";
import { revalidatePath } from "next/cache";
import { flushAllBackendCaches, revalidateFrontendAll } from "@/lib/cache-manager";
import { getRouteCache, clearCategoriesAdminCache } from "@/lib/route-caches";
import { z } from "zod";

export const dynamic = "force-dynamic";

const categorySchema = z.object({
  name: z.string().min(1, "Name is required"),
  slug: z.string().min(1, "Slug is required"),
  description: z.string().optional().default(""),
  icon: z.string().optional().default("Briefcase"),
});

const categoriesAdminCache = getRouteCache<{ data: any; timestamp: number }>("categories-admin");
const CACHE_TTL = 86400000; // 24 hours

export const GET = async (req: Request) => {
  try {
    const authCheck = await authorizeContentAction();
    if (authCheck instanceof NextResponse) return authCheck;

    const { searchParams } = new URL(req.url);
    const cacheKey = req.url;
    const now = Date.now();
    const forceRefresh = searchParams.get("refresh") === "1" || searchParams.get("purge") === "1";
    if (!forceRefresh && categoriesAdminCache.has(cacheKey)) {
      const cached = categoriesAdminCache.get(cacheKey)!;
      if (now - cached.timestamp < CACHE_TTL) {
        return NextResponse.json(cached.data, {
          headers: {
            "Cache-Control": "private, no-store, max-age=0, must-revalidate",
          },
        });
      }
    }

    const categories = await prisma.category.findMany({
      orderBy: { name: "asc" },
    });

    return NextResponse.json(categories, {
      headers: {
        "Cache-Control": "private, no-store, max-age=0, must-revalidate",
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to fetch categories" }, { status: 500 });
  }
};

export const POST = async (req: Request) => {
  try {
    const authCheck = await authorizeAdmin();
    if (authCheck instanceof NextResponse) {
      return authCheck;
    }

    const body = await req.json().catch(() => null);
    const parsed = categorySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Validation error", details: parsed.error.format() }, { status: 400 });
    }

    const { name, slug, description, icon } = parsed.data;

    const existingName = await prisma.category.findUnique({ where: { name } });
    if (existingName) {
      return NextResponse.json({ error: "Category with this name already exists" }, { status: 400 });
    }

    const existingSlug = await prisma.category.findUnique({ where: { slug } });
    if (existingSlug) {
      return NextResponse.json({ error: "Category with this slug already exists" }, { status: 400 });
    }

    const category = await prisma.category.create({
      data: {
        name,
        slug,
        description: description || "",
        icon: icon || "Briefcase",
        isActive: true,
      },
    });

    clearCategoriesAdminCache();
    flushAllBackendCaches();
    await revalidateFrontendAll().catch((err) => console.error("Auto revalidateFrontendAll error:", err));
    revalidatePath("/categories");

    return NextResponse.json(category, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to create category" }, { status: 500 });
  }
};

export const PATCH = async (req: Request) => {
  try {
    const authCheck = await authorizeAdmin();
    if (authCheck instanceof NextResponse) {
      return authCheck;
    }

    const body = await req.json().catch(() => null);
    const { id, name, slug, description, icon, isActive } = body || {};

    if (!id) {
      return NextResponse.json({ error: "Missing required category ID" }, { status: 400 });
    }

    const existingCategory = await prisma.category.findUnique({
      where: { id },
    });

    if (!existingCategory) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    // Check unique constraints if name or slug changes
    if (name && name !== existingCategory.name) {
      const conflict = await prisma.category.findUnique({ where: { name } });
      if (conflict) {
        return NextResponse.json({ error: "Category with this name already exists" }, { status: 400 });
      }
    }

    if (slug && slug !== existingCategory.slug) {
      const conflict = await prisma.category.findUnique({ where: { slug } });
      if (conflict) {
        return NextResponse.json({ error: "Category with this slug already exists" }, { status: 400 });
      }
    }

    const updatedCategory = await prisma.category.update({
      where: { id },
      data: {
        name: name !== undefined ? name : existingCategory.name,
        slug: slug !== undefined ? slug : existingCategory.slug,
        description: description !== undefined ? description : existingCategory.description,
        icon: icon !== undefined ? icon : existingCategory.icon,
        isActive: isActive !== undefined ? isActive : existingCategory.isActive,
      },
    });

    const jobCount = await prisma.jobPost.count({
      where: {
        OR: [
          { category: { equals: updatedCategory.name, mode: "insensitive" } },
          { category: { equals: updatedCategory.slug, mode: "insensitive" } },
        ],
      },
    });

    clearCategoriesAdminCache();
    flushAllBackendCaches();
    await revalidateFrontendAll().catch((err) => console.error("Auto revalidateFrontendAll error:", err));
    revalidatePath("/categories");

    return NextResponse.json({
      ...updatedCategory,
      jobCount,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to update category" }, { status: 500 });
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
      return NextResponse.json({ error: "Missing required category ID" }, { status: 400 });
    }

    await prisma.category.delete({
      where: { id },
    });

    clearCategoriesAdminCache();
    flushAllBackendCaches();
    await revalidateFrontendAll().catch((err) => console.error("Auto revalidateFrontendAll error:", err));
    revalidatePath("/categories");

    return NextResponse.json({ success: true, message: "Category deleted successfully" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to delete category" }, { status: 500 });
  }
};
