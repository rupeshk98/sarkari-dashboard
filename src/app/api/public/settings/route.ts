import { NextResponse } from "next/server";
import { getSettings, defaultSettings } from "@/lib/settings-db";
import { getCorsHeaders, handleOptionsResponse } from "@/lib/cors";

export const dynamic = "force-dynamic";

let cachedData: any = defaultSettings;
let cacheTime = 0;
const CACHE_TTL = 300000; // 5 minutes

export const GET = async (req: Request) => {
  try {
    const now = Date.now();
    const refreshSettingsInBackground = async () => {
      try {
        const fresh = await getSettings();
        cachedData = fresh;
        cacheTime = Date.now();
      } catch (err) {
        console.error("Background settings refresh error:", err);
      }
    };

    if (!cacheTime || now - cacheTime >= CACHE_TTL) {
      refreshSettingsInBackground();
    }

    return NextResponse.json(cachedData, {
      headers: {
        ...getCorsHeaders(req),
        "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
      },
    });


  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch settings" },
      {
        status: 500,
        headers: {
          ...getCorsHeaders(req),
        },
      }
    );
  }
};

export const OPTIONS = async (req: Request) => {
  return handleOptionsResponse(req);
};
