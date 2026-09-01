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

    const [educations, jobCounts] = await Promise.all([
      prisma.education.findMany({
        orderBy: { name: "asc" },
      }),
      prisma.jobPost.groupBy({
        by: ["education"],
        _count: { id: true },
      }),
    ]);

    const countsMap = new Map<string, number>();
    jobCounts.forEach((item) => {
      if (item.education) {
        countsMap.set(item.education.toLowerCase(), item._count.id);
      }
    });

    const data = educations.map((edu) => {
      const count =
        countsMap.get(edu.name.toLowerCase()) ||
        countsMap.get(edu.slug.toLowerCase()) ||
        0;
      return {
        ...edu,
        jobCount: count,
      };
    });

    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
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

    return NextResponse.json({ success: true, message: "Education level deleted successfully" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to delete education level" }, { status: 500 });
  }
};
