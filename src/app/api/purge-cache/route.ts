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

    const responseHeaders = {
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
    };

    if (target === "backend") {
      return NextResponse.json(
        { success: true, message: "Backend API cache cleared successfully!" },
        { headers: responseHeaders }
      );
    }

    if (target === "frontend") {
      if (frontendFlushed) {
        return NextResponse.json(
          { success: true, message: "Frontend cache purged successfully! Fresh data is live." },
          { headers: responseHeaders }
        );
      }
      return NextResponse.json(
        { success: false, message: "Failed to reach Frontend revalidation endpoint." },
        { status: 502, headers: responseHeaders }
      );
    }

    // Default target === "all"
    if (backendFlushed && frontendFlushed) {
      return NextResponse.json(
        { success: true, message: "Both Backend & Frontend cache purged successfully!" },
        { headers: responseHeaders }
      );
    }
    return NextResponse.json(
      { success: false, message: "Backend cache cleared, but Frontend cache purge failed to respond." },
      { status: 502, headers: responseHeaders }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || "Failed to purge cache" },
      { status: 500 }
    );
  }
};

export const GET = POST;
