import { NextResponse } from "next/server";
import { getSettings } from "@/lib/settings-db";
import { getCorsHeaders, handleOptionsResponse } from "@/lib/cors";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const settings = await getSettings();
    const adsEnabled = settings.adsEnabled !== false;
    const publicSettings = {
      siteName: settings.siteName,
      siteLogo: settings.siteLogo,
      siteFavicon: settings.siteFavicon,
      logoWidth: settings.logoWidth,
      logoHeight: settings.logoHeight,
      siteDescription: settings.siteDescription,
      contactEmail: settings.contactEmail,
      telegramLink: settings.telegramLink,
      whatsappLink: settings.whatsappLink,
      facebookLink: settings.facebookLink,
      instagramLink: settings.instagramLink,
      seoTitle: settings.seoTitle,
      seoDescription: settings.seoDescription,
      emailSubscriptionLink: settings.emailSubscriptionLink,
      adsEnabled,
      adHeaderCode: adsEnabled ? settings.adHeaderCode : "",
      adSidebarCode: adsEnabled ? settings.adSidebarCode : "",
      adContentTopCode: adsEnabled ? settings.adContentTopCode : "",
      adContentBottomCode: adsEnabled ? settings.adContentBottomCode : "",
      adContentMiddleCode: adsEnabled ? settings.adContentMiddleCode : "",
      adContentMiddle2Code: adsEnabled ? settings.adContentMiddle2Code : "",
      adInserterBlocks: adsEnabled ? settings.adInserterBlocks : [],
      pageSeo: settings.pageSeo,
    };
    return NextResponse.json(publicSettings, {
      headers: {
        ...getCorsHeaders(req),
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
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

export async function OPTIONS(req: Request) {
  return handleOptionsResponse(req);
}
