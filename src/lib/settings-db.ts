import prisma from "@/lib/prisma";
import fs from "fs/promises";
import path from "path";

const SETTINGS_FILE = path.join(process.cwd(), "settings.json");

const getDefaultAdInserterBlocks = () => {
  return Array.from({ length: 16 }, (_, i) => ({
    id: i + 1,
    name: `Block ${i + 1}`,
    code: "",
    insertion: "Disabled",
    alignment: "Default",
    paragraphNumber: "1",
    selector: "",
    showInPosts: true,
    showInPages: false,
    showInHomepage: false,
    showInSearch: false,
    showInCategories: false,
    showInTags: false,
  }));
};

export const defaultSettings = {
  siteName: "Fast Sarkari Alert",
  siteLogo: "https://ik.imagekit.io/ju7t0vyvd/sarkariresult/logo.webp?updatedAt=1785274075146",
  siteFavicon: "https://ik.imagekit.io/ju7t0vyvd/sarkariresult/favicon_RShF6ekMa.ico?updatedAt=1785403858968",
  logoWidth: 48,
  logoHeight: 48,
  allowUserRegistration: true,
  siteDescription: "Your trusted source for government job notifications, admit cards, results, and more.",
  contactEmail: "fastsarkarialert@gmail.com",
  telegramLink: "https://t.me/fastsarkarialert",
  whatsappLink: "https://chat.whatsapp.com/...",
  facebookLink: "https://www.facebook.com/Fastsarkarialert",
  instagramLink: "https://www.instagram.com/Fastsarkarialert",
  seoTitle: "Fast Sarkari Alert - Latest Government Jobs 2026",
  seoDescription: "Get latest updates on Sarkari Naukri, Government Jobs, Admit Cards, Results, and Answer Keys.",
  emailSubscriptionLink: "",
  adsEnabled: true,
  adHeaderCode: "",
  adSidebarCode: "",
  adContentTopCode: "",
  adContentBottomCode: "",
  adContentMiddleCode: "",
  adContentMiddle2Code: "",
  adInserterBlocks: getDefaultAdInserterBlocks(),
  pageSeo: {},
  indexNowApiKey: "2463a9b61c8a4d09abc0dbf1ca7d0cc9",
  indexNowAutoSubmitPosts: true,
  indexNowAutoSubmitPages: true,
  indexNowAutoSubmitMedia: false,
  googleIndexingServiceAccountJson: "",
  googleIndexingAutoSubmit: false,
  instantIndexingHistory: [] as Array<{
    id: string;
    time: string;
    url: string;
    type: "IndexNow" | "Google API";
    action: string;
    status: "Success" | "Error";
    responseCode: number;
    message: string;
  }>,
};

const g = globalThis as unknown as {
  __sarkari_settingsCache?: typeof defaultSettings | null;
  __sarkari_settingsCacheTime?: number;
  __sarkari_settingsInFlight?: Promise<typeof defaultSettings> | null;
};
const SETTINGS_CACHE_TTL = 0; // Fresh DB read across isolates; frontend KV handles 24h caching

export const clearSettingsCache = () => {
  g.__sarkari_settingsCache = null;
  g.__sarkari_settingsCacheTime = 0;
  g.__sarkari_settingsInFlight = null;
};

export const getSettings = async (): Promise<typeof defaultSettings> => {
  const now = Date.now();
  if (SETTINGS_CACHE_TTL > 0 && g.__sarkari_settingsCache && now - (g.__sarkari_settingsCacheTime || 0) < SETTINGS_CACHE_TTL) {
    return g.__sarkari_settingsCache;
  }

  if (g.__sarkari_settingsInFlight) {
    return g.__sarkari_settingsInFlight;
  }

  g.__sarkari_settingsInFlight = (async () => {
    // 1. Try reading from PostgreSQL database
    try {
      const record = await prisma.setting.findUnique({
        where: { id: "global" },
      });
      if (record && record.data) {
        const parsed = JSON.parse(record.data);
        const res = { ...defaultSettings, ...parsed, pageSeo: parsed.pageSeo || {} };
        g.__sarkari_settingsCache = res;
        g.__sarkari_settingsCacheTime = Date.now();
        return res;
      }
    } catch (err) {
      console.warn("Prisma setting read error, checking file fallback:", err);
    }

    // 2. Fallback to local settings.json if it exists
    try {
      const fileData = await fs.readFile(SETTINGS_FILE, "utf-8");
      const parsed = JSON.parse(fileData);
      const res = { ...defaultSettings, ...parsed, pageSeo: parsed.pageSeo || {} };
      g.__sarkari_settingsCache = res;
      g.__sarkari_settingsCacheTime = Date.now();
      return res;
    } catch {
      // Return defaults if no file or DB record found
    }

    return g.__sarkari_settingsCache || defaultSettings;
  })().finally(() => {
    g.__sarkari_settingsInFlight = null;
  });

  return g.__sarkari_settingsInFlight;
};

export const saveSettings = async (settingsToSave: any): Promise<typeof defaultSettings> => {
  clearSettingsCache();
  const current = await getSettings();
  const merged = { ...defaultSettings, ...current, ...settingsToSave };
  g.__sarkari_settingsCache = merged;
  g.__sarkari_settingsCacheTime = Date.now();
  const jsonString = JSON.stringify(merged);

  // 1. Save to PostgreSQL Database
  try {
    await prisma.setting.upsert({
      where: { id: "global" },
      update: { data: jsonString },
      create: { id: "global", data: jsonString },
    });
  } catch (err) {
    console.error("Failed to save settings to PostgreSQL:", err);
  }

  // 2. Best-effort write to local file (swallow EROFS error on Vercel)
  try {
    await fs.writeFile(SETTINGS_FILE, jsonString, "utf-8");
  } catch (err: any) {
    // Intentionally swallow EROFS error on serverless Vercel
  }

  return merged;
};
