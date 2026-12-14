import { NextResponse } from "next/server";
import { syncJobStatusesInDb } from "@/lib/sync";
import { flushJobBackendCaches, revalidateFrontendAll } from "@/lib/cache-manager";
import { getCorsHeaders, handleOptionsResponse } from "@/lib/cors";
import { authorizeContentAction } from "@/lib/auth-guard";

export const dynamic = "force-dynamic";

export const OPTIONS = async (req: Request) => {
  return handleOptionsResponse(req);
};

export const GET = async (req: Request) => {
  try {
    const authResult = await authorizeContentAction();
    if (authResult instanceof NextResponse) return authResult;

    const result = await syncJobStatusesInDb();
    flushJobBackendCaches();
    await revalidateFrontendAll().catch((err) => console.error("Auto revalidateFrontendAll error:", err));
    return NextResponse.json(
      { message: "Job statuses synchronized successfully", ...result },
      { headers: getCorsHeaders(req) }
    );
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to sync job statuses" },
      { status: 500, headers: getCorsHeaders(req) }
    );
  }
};

export const POST = async (req: Request) => {
  return GET(req);
};

