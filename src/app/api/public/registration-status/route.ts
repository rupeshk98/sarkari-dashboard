import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSettings } from "@/lib/settings-db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const userCount = await prisma.user.count();
    // If no users exist in system, registration must be open for initial admin creation
    if (userCount === 0) {
      return NextResponse.json({ enabled: true, isInitialSetup: true });
    }

    const settings = await getSettings();
    const allowUserRegistration = typeof settings.allowUserRegistration === "boolean" ? settings.allowUserRegistration : true;

    return NextResponse.json(
      { enabled: allowUserRegistration, isInitialSetup: false },
      {
        headers: {
          "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=86400",
        },
      }
    );
  } catch (_error: any) {
    return NextResponse.json({ enabled: true, isInitialSetup: false }, { status: 500 });
  }
}
