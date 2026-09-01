import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authorizeAdmin } from "@/lib/auth-guard";
import { getSessionCached } from "@/lib/auth-cache";

export const dynamic = "force-dynamic";

export const GET = async (_req: Request) => {
  try {
    const session = await getSessionCached();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const [categories, jobCounts] = await Promise.all([
      prisma.category.findMany({
        orderBy: { name: "asc" },
      }),
      prisma.jobPost.groupBy({
        by: ["category"],
        _count: { id: true },
      }),
    ]);

    const countsMap = new Map<string, number>();
    jobCounts.forEach((item) => {
      if (item.category) {
        countsMap.set(item.category.toLowerCase(), item._count.id);
      }
    });

    const data = categories.map((cat) => {
      const count =
        countsMap.get(cat.name.toLowerCase()) ||
        countsMap.get(cat.slug.toLowerCase()) ||
        0;
      return {
        ...cat,
        jobCount: count,
      };
    });

    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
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

    const body = await req.json();
    const { name, slug, description, icon } = body;

    if (!name || !slug) {
      return NextResponse.json({ error: "Missing required fields: name and slug" }, { status: 400 });
    }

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

    const body = await req.json();
    const { id, name, slug, description, icon, isActive } = body;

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

    return NextResponse.json({ success: true, message: "Category deleted successfully" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to delete category" }, { status: 500 });
  }
};
