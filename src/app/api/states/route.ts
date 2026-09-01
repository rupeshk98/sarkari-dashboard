import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionCached } from "@/lib/auth-cache";
import { authorizeAdmin } from "@/lib/auth-guard";

export const dynamic = "force-dynamic";

export const GET = async (_req: Request) => {
  try {
    const session = await getSessionCached();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const [states, jobCounts] = await Promise.all([
      prisma.state.findMany({
        orderBy: { name: "asc" },
      }),
      prisma.jobPost.groupBy({
        by: ["state"],
        _count: { id: true },
      }),
    ]);

    const countsMap = new Map<string, number>();
    jobCounts.forEach((item) => {
      if (item.state) {
        countsMap.set(item.state.toLowerCase(), item._count.id);
      }
    });

    const data = states.map((st) => {
      const count =
        countsMap.get(st.name.toLowerCase()) ||
        countsMap.get(st.slug.toLowerCase()) ||
        0;
      return {
        ...st,
        jobCount: count,
      };
    });

    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to fetch states" }, { status: 500 });
  }
};

export const POST = async (req: Request) => {
  try {
    const authCheck = await authorizeAdmin();
    if (authCheck instanceof NextResponse) {
      return authCheck;
    }

    const body = await req.json();
    const { name, code, slug } = body;

    if (!name || !code || !slug) {
      return NextResponse.json({ error: "Missing required fields: name, code, slug" }, { status: 400 });
    }

    const existingName = await prisma.state.findUnique({ where: { name } });
    if (existingName) {
      return NextResponse.json({ error: "State with this name already exists" }, { status: 400 });
    }

    const existingSlug = await prisma.state.findUnique({ where: { slug } });
    if (existingSlug) {
      return NextResponse.json({ error: "State with this slug already exists" }, { status: 400 });
    }

    const existingCode = await prisma.state.findUnique({ where: { code: code.toUpperCase() } });
    if (existingCode) {
      return NextResponse.json({ error: "State with this code already exists" }, { status: 400 });
    }

    const state = await prisma.state.create({
      data: {
        name,
        code: code.toUpperCase(),
        slug,
        isActive: true,
        jobCount: 0,
      },
    });

    return NextResponse.json(state, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to create state" }, { status: 500 });
  }
};

export const PATCH = async (req: Request) => {
  try {
    const authCheck = await authorizeAdmin();
    if (authCheck instanceof NextResponse) {
      return authCheck;
    }

    const body = await req.json();
    const { id, name, code, slug, jobCount, isActive } = body;

    if (!id) {
      return NextResponse.json({ error: "Missing required state ID" }, { status: 400 });
    }

    const existingState = await prisma.state.findUnique({
      where: { id },
    });

    if (!existingState) {
      return NextResponse.json({ error: "State not found" }, { status: 404 });
    }

    // Check unique constraints if fields change
    if (name && name !== existingState.name) {
      const conflict = await prisma.state.findUnique({ where: { name } });
      if (conflict) {
        return NextResponse.json({ error: "State with this name already exists" }, { status: 400 });
      }
    }

    if (slug && slug !== existingState.slug) {
      const conflict = await prisma.state.findUnique({ where: { slug } });
      if (conflict) {
        return NextResponse.json({ error: "State with this slug already exists" }, { status: 400 });
      }
    }

    if (code && code.toUpperCase() !== existingState.code) {
      const conflict = await prisma.state.findUnique({ where: { code: code.toUpperCase() } });
      if (conflict) {
        return NextResponse.json({ error: "State with this code already exists" }, { status: 400 });
      }
    }

    const updatedState = await prisma.state.update({
      where: { id },
      data: {
        name: name !== undefined ? name : existingState.name,
        code: code !== undefined ? code.toUpperCase() : existingState.code,
        slug: slug !== undefined ? slug : existingState.slug,
        jobCount: jobCount !== undefined ? Number(jobCount) : existingState.jobCount,
        isActive: isActive !== undefined ? isActive : existingState.isActive,
      },
    });

    const calculatedJobCount = await prisma.jobPost.count({
      where: {
        OR: [
          { state: { equals: updatedState.name, mode: "insensitive" } },
          { state: { equals: updatedState.slug, mode: "insensitive" } },
        ],
      },
    });

    return NextResponse.json({
      ...updatedState,
      jobCount: calculatedJobCount,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to update state" }, { status: 500 });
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
      return NextResponse.json({ error: "Missing required state ID" }, { status: 400 });
    }

    await prisma.state.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: "State deleted successfully" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to delete state" }, { status: 500 });
  }
};
