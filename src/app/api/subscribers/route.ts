import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionCached } from "@/lib/auth-cache";

export const GET = async (req: Request) => {
  try {
    const session = await getSessionCached();

    if (!session || (session.user as any).role !== "admin") {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 403 });
    }

    const subscribers = await prisma.subscriber.findMany({
      orderBy: {
        subscribedAt: "desc",
      },
    });

    return NextResponse.json(subscribers);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to fetch subscribers" }, { status: 500 });
  }
}
