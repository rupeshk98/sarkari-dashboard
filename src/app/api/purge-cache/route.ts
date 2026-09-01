import { NextResponse } from "next/server";
import { getSessionCached } from "@/lib/auth-cache";
import { flushAllBackendCaches, revalidateFrontendAll } from "@/lib/cache-manager";

export const dynamic = "force-dynamic";

export const POST = async (req: Request) => {
  try {
    const session = await getSessionCached();
    if (!session) {
      return NextResponse.json({ success: false, message: "Unauthorized: Admin session required" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    let target = searchParams.get("target") || "all";

    if (req.headers.get("content-type")?.includes("application/json")) {
      try {
        const body = await req.json();
        if (body.target) target = body.target;
      } catch {}
    }

    // Always flush all backend in-memory caches (homepage, posts, listings, etc.)
    flushAllBackendCaches();
    const backendFlushed = true;

    let frontendFlushed = false;
    if (target === "frontend" || target === "all") {
      frontendFlushed = await revalidateFrontendAll();
    }

    if (target === "backend") {
      return NextResponse.json({ success: true, message: "Backend API cache cleared successfully!" });
    }

    if (target === "frontend") {
      if (frontendFlushed) {
        return NextResponse.json({ success: true, message: "Frontend cache purged successfully! Fresh data is live." });
      } else {
        return NextResponse.json({ success: true, message: "Frontend revalidation signal dispatched." });
      }
    }

    // Default target === "all"
    if (backendFlushed && frontendFlushed) {
      return NextResponse.json({ success: true, message: "Both Backend & Frontend cache purged successfully!" });
    } else {
      return NextResponse.json({ success: true, message: "Backend cache cleared & Frontend revalidation signal sent!" });
    }
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || "Failed to purge cache" },
      { status: 500 }
    );
  }
};

export const GET = POST;
