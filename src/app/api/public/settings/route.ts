import { NextResponse } from "next/server";
import { getSettings } from "@/lib/settings-db";
import { getCorsHeaders, handleOptionsResponse } from "@/lib/cors";

export const dynamic = "force-dynamic";

export const GET = async (req: Request) => {
  try {
    const settings = await getSettings();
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
      adHeaderCode: settings.adHeaderCode,
      adSidebarCode: settings.adSidebarCode,
      adContentTopCode: settings.adContentTopCode,
      adContentBottomCode: settings.adContentBottomCode,
      adContentMiddleCode: settings.adContentMiddleCode,
      adContentMiddle2Code: settings.adContentMiddle2Code,
      adInserterBlocks: settings.adInserterBlocks,
      pageSeo: settings.pageSeo,
    };
    return NextResponse.json(publicSettings, {
      headers: {
        ...getCorsHeaders(req),
        "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=86400",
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
