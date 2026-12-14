import { NextResponse } from "next/server";
import { getSessionCached } from "@/lib/auth-cache";
import { getSettings, saveSettings, defaultSettings } from "@/lib/settings-db";

export const dynamic = "force-dynamic";

export const GET = async (req: Request) => {
  try {
    let session = null;
    const cookieHeader = req.headers.get("cookie") || "";
    if (cookieHeader) {
      try {
        session = await getSessionCached();
      } catch (e) {
        console.error("Session lookup error in /api/settings:", e);
      }
    }

    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const settings = await getSettings();
    return NextResponse.json(settings, {
      headers: {
        "Cache-Control": "private, no-cache, no-store, max-age=0, must-revalidate",
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch settings" },
      { status: 500 }
    );
  }
};

export const POST = async (req: Request) => {
  try {
    const session = await getSessionCached();

    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const body = await req.json();
    const existingSettings = await getSettings();

    const existingPageSeo = existingSettings.pageSeo || {};
    const newPageSeo = typeof body.pageSeo === "object" && body.pageSeo !== null
      ? { ...existingPageSeo, ...body.pageSeo }
      : existingPageSeo;

    // Whitelist and sanitize configuration parameters
    const settingsToSave = {
      ...existingSettings,
      siteName: typeof body.siteName === "string" ? body.siteName : defaultSettings.siteName,
      siteLogo: typeof body.siteLogo === "string" ? body.siteLogo : defaultSettings.siteLogo,
      siteFavicon: typeof body.siteFavicon === "string" ? body.siteFavicon : (existingSettings.siteFavicon || ""),
      logoWidth: typeof body.logoWidth === "number" ? body.logoWidth : (Number(body.logoWidth) || defaultSettings.logoWidth),
      logoHeight: typeof body.logoHeight === "number" ? body.logoHeight : (Number(body.logoHeight) || defaultSettings.logoHeight),
      allowUserRegistration: typeof body.allowUserRegistration === "boolean" ? body.allowUserRegistration : defaultSettings.allowUserRegistration,
      siteDescription: typeof body.siteDescription === "string" ? body.siteDescription : defaultSettings.siteDescription,
      contactEmail: typeof body.contactEmail === "string" ? body.contactEmail : defaultSettings.contactEmail,
      telegramLink: typeof body.telegramLink === "string" ? body.telegramLink : defaultSettings.telegramLink,
      whatsappLink: typeof body.whatsappLink === "string" ? body.whatsappLink : defaultSettings.whatsappLink,
      facebookLink: typeof body.facebookLink === "string" ? body.facebookLink : defaultSettings.facebookLink,
      instagramLink: typeof body.instagramLink === "string" ? body.instagramLink : defaultSettings.instagramLink,
      seoTitle: typeof body.seoTitle === "string" ? body.seoTitle : defaultSettings.seoTitle,
      seoDescription: typeof body.seoDescription === "string" ? body.seoDescription : defaultSettings.seoDescription,
      emailSubscriptionLink: typeof body.emailSubscriptionLink === "string" ? body.emailSubscriptionLink : defaultSettings.emailSubscriptionLink,
      adsEnabled: typeof body.adsEnabled === "boolean"
        ? body.adsEnabled
        : (typeof existingSettings.adsEnabled === "boolean" ? existingSettings.adsEnabled : defaultSettings.adsEnabled),
      adHeaderCode: typeof body.adHeaderCode === "string" ? body.adHeaderCode : defaultSettings.adHeaderCode,
      adSidebarCode: typeof body.adSidebarCode === "string" ? body.adSidebarCode : defaultSettings.adSidebarCode,
      adContentTopCode: typeof body.adContentTopCode === "string" ? body.adContentTopCode : defaultSettings.adContentTopCode,
      adContentBottomCode: typeof body.adContentBottomCode === "string" ? body.adContentBottomCode : defaultSettings.adContentBottomCode,
      adContentMiddleCode: typeof body.adContentMiddleCode === "string" ? body.adContentMiddleCode : defaultSettings.adContentMiddleCode,
      adContentMiddle2Code: typeof body.adContentMiddle2Code === "string" ? body.adContentMiddle2Code : defaultSettings.adContentMiddle2Code,
      adInserterBlocks: Array.isArray(body.adInserterBlocks) ? body.adInserterBlocks : defaultSettings.adInserterBlocks,
      googleIndexingServiceAccountJson: typeof body.googleIndexingServiceAccountJson === "string" ? body.googleIndexingServiceAccountJson : (existingSettings.googleIndexingServiceAccountJson || ""),
      googleIndexingAutoSubmit: typeof body.googleIndexingAutoSubmit === "boolean" ? body.googleIndexingAutoSubmit : Boolean(existingSettings.googleIndexingAutoSubmit),
      pageSeo: newPageSeo,
    };

    const saved = await saveSettings(settingsToSave);
    const { revalidateFrontendAll } = await import("@/lib/cache-manager");
    await revalidateFrontendAll().catch((err) => console.error("Auto revalidateFrontendAll error:", err));
    return NextResponse.json({ success: true, settings: saved });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to save settings" },
      { status: 500 }
    );
  }
};
