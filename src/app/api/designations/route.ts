import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authorizeAdmin } from "@/lib/auth-guard";
import { getSessionCached } from "@/lib/auth-cache";

export const dynamic = "force-dynamic";

export const GET = async (_req: Request) => {
  try {
    let session = null;
    try {
      session = await getSessionCached();
    } catch (e) {
      console.error("Session lookup error in /api/designations:", e);
    }

    if (!session) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const [designations, jobCounts] = await Promise.all([
      prisma.designation.findMany({
        orderBy: { name: "asc" },
      }),
      prisma.jobPost.groupBy({
        by: ["designation"],
        _count: { id: true },
      }),
    ]);

    const countsMap = new Map<string, number>();
    jobCounts.forEach((item) => {
      if (item.designation) {
        const desgs = item.designation.split(",").map((d) => d.trim().toLowerCase());
        desgs.forEach((desg) => {
          if (desg) {
            countsMap.set(desg, (countsMap.get(desg) || 0) + item._count.id);
          }
        });
      }
    });

    const data = designations.map((desg) => {
      const count =
        countsMap.get(desg.name.toLowerCase()) ||
        countsMap.get(desg.slug.toLowerCase()) ||
        0;
      return {
        ...desg,
        jobCount: count,
      };
    });

    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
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

    return NextResponse.json({ success: true, message: "Designation deleted successfully" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to delete designation" }, { status: 500 });
  }
};
