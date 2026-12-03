import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCorsHeaders, handleOptionsResponse } from "@/lib/cors";
import { getRouteCache } from "@/lib/route-caches";

export const dynamic = "force-dynamic";

const BOT_UA_PATTERN = /bot|crawler|spider|slurp|bingpreview|headless|lighthouse|pingdom|uptimerobot/i;

export async function OPTIONS(req: Request) {
  return handleOptionsResponse(req);
}

type IncrementModel = (slug: string) => Promise<number>;

const modelUpdaters: Array<{ key: string; update: IncrementModel }> = [
  {
    key: "job",
    update: async (slug) =>
      (
        await prisma.jobPost.updateMany({
          where: { slug, isDraft: false, visibility: "public" },
          data: { views: { increment: 1 } },
        })
      ).count,
  },
  {
    key: "admit-card",
    update: async (slug) =>
      (
        await prisma.admitCard.updateMany({
          where: { slug, isDraft: false, visibility: "public" },
          data: { views: { increment: 1 } },
        })
      ).count,
  },
  {
    key: "result",
    update: async (slug) =>
      (
        await prisma.result.updateMany({
          where: { slug, isDraft: false, visibility: "public" },
          data: { views: { increment: 1 } },
        })
      ).count,
  },
  {
    key: "blog",
    update: async (slug) =>
      (
        await prisma.blogPost.updateMany({
          where: { slug, isDraft: false, visibility: "public" },
          data: { views: { increment: 1 } },
        })
      ).count,
  },
  {
    key: "admission",
    update: async (slug) =>
      (
        await prisma.admission.updateMany({
          where: { slug, isDraft: false, visibility: "public" },
          data: { views: { increment: 1 } },
        })
      ).count,
  },
  {
    key: "answer-key",
    update: async (slug) =>
      (
        await prisma.answerKey.updateMany({
          where: { slug, isDraft: false, visibility: "public" },
          data: { views: { increment: 1 } },
        })
      ).count,
  },
  {
    key: "syllabus",
    update: async (slug) =>
      (
        await prisma.syllabus.updateMany({
          where: { slug, isDraft: false, visibility: "public" },
          data: { views: { increment: 1 } },
        })
      ).count,
  },
  {
    key: "scholarship",
    update: async (slug) =>
      (
        await prisma.scholarship.updateMany({
          where: { slug, isDraft: false, visibility: "public" },
          data: { views: { increment: 1 } },
        })
      ).count,
  },
  {
    key: "university-update",
    update: async (slug) =>
      (
        await prisma.universityUpdate.updateMany({
          where: { slug, isDraft: false, visibility: "public" },
          data: { views: { increment: 1 } },
        })
      ).count,
  },
  {
    key: "yojana",
    update: async (slug) =>
      (
        await prisma.sarkariYojana.updateMany({
          where: { slug, isDraft: false, visibility: "public" },
          data: { views: { increment: 1 } },
        })
      ).count,
  },
];

export async function POST(req: Request) {
  try {
    const ua = req.headers.get("user-agent") || "";
    if (BOT_UA_PATTERN.test(ua)) {
      return NextResponse.json(
        { tracked: false, reason: "bot" },
        { status: 200, headers: getCorsHeaders(req) }
      );
    }

    const body = await req.json().catch(() => null);
    const rawSlug = typeof body?.slug === "string" ? body.slug.trim() : "";
    const kind = typeof body?.kind === "string" ? body.kind.trim().toLowerCase() : "";

    if (!rawSlug || rawSlug.length > 250) {
      return NextResponse.json(
        { error: "Valid slug is required" },
        { status: 400, headers: getCorsHeaders(req) }
      );
    }

    const orderedUpdaters =
      kind === "blog"
        ? [
            ...modelUpdaters.filter((m) => m.key === "blog"),
            ...modelUpdaters.filter((m) => m.key !== "blog"),
          ]
        : modelUpdaters;

    let updatedType: string | null = null;
    for (const entry of orderedUpdaters) {
      const count = await entry.update(rawSlug);
      if (count > 0) {
        updatedType = entry.key;
        break;
      }
    }

    if (updatedType) {
      getRouteCache("cf-analytics").clear();
      getRouteCache("stats-admin").clear();
    }

    return NextResponse.json(
      { tracked: Boolean(updatedType), type: updatedType },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, max-age=0",
          ...getCorsHeaders(req),
        },
      }
    );
  } catch (error: any) {
    console.error("POST /api/public/views error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to track view" },
      { status: 500, headers: getCorsHeaders(req) }
    );
  }
}
