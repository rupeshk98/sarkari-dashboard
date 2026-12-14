import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSettings } from "@/lib/settings-db";

export const dynamic = "force-dynamic";

export async function GET(_req: Request) {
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
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      }
    );
  } catch (_error: any) {
    return NextResponse.json({ enabled: true, isInitialSetup: false }, { status: 500 });
  }
}
