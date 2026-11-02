import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionCached } from "@/lib/auth-cache";

export const GET = async (_req: Request) => {
  try {
    const session = await getSessionCached();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const sessions = await prisma.session.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      sessions,
      currentSessionId: session.session.id,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to fetch sessions" }, { status: 500 });
  }
}

export const DELETE = async (req: Request) => {
  try {
    const session = await getSessionCached();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get("id");

    if (!sessionId) {
      return NextResponse.json({ error: "Missing session ID" }, { status: 400 });
    }

    const existingSession = await prisma.session.findUnique({
      where: { id: sessionId },
    });

    if (!existingSession) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    if (existingSession.userId !== session.user.id) {
      return NextResponse.json({ error: "Unauthorized to delete this session" }, { status: 403 });
    }

    await prisma.session.delete({
      where: { id: sessionId },
    });

    return NextResponse.json({ success: true, message: "Session revoked successfully" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to revoke session" }, { status: 500 });
  }
}
