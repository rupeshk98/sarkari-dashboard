import { NextResponse } from "next/server";
import crypto from "crypto";
import { getSettings, saveSettings } from "@/lib/settings-db";
import { submitToIndexNow, submitToGoogleIndexing, IndexingHistoryItem } from "@/lib/instant-indexing-service";
import { authorizeContentAction } from "@/lib/auth-guard";

export const GET = async () => {
  try {
    const authResult = await authorizeContentAction();
    if (authResult instanceof NextResponse) return authResult;

    const settings = await getSettings();
    return NextResponse.json({
      siteUrl: process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_FRONTEND_URL || "http://localhost:3000",
      indexNowApiKey: (settings as any).indexNowApiKey || "2463a9b61c8a4d09abc0dbf1ca7d0cc9",
      indexNowAutoSubmitPosts: Boolean((settings as any).indexNowAutoSubmitPosts ?? true),
      indexNowAutoSubmitPages: Boolean((settings as any).indexNowAutoSubmitPages ?? true),
      indexNowAutoSubmitMedia: Boolean((settings as any).indexNowAutoSubmitMedia ?? false),
      googleIndexingServiceAccountJson: (settings as any).googleIndexingServiceAccountJson || "",
      googleIndexingAutoSubmit: Boolean((settings as any).googleIndexingAutoSubmit ?? false),
      history: Array.isArray((settings as any).instantIndexingHistory) ? (settings as any).instantIndexingHistory : [],
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to load Instant Indexing settings" }, { status: 500 });
  }
};

export const POST = async (req: Request) => {
  try {
    const authResult = await authorizeContentAction();
    if (authResult instanceof NextResponse) return authResult;

    const body = await req.json();
    const { action } = body;
    const settings = await getSettings();
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_FRONTEND_URL || "http://localhost:3000";

    // 1. Submit URLs manually from Console tab
    if (action === "submit_urls") {
      const { targetApi, urls, googleAction } = body;
      if (!Array.isArray(urls) || urls.length === 0) {
        return NextResponse.json({ error: "Please enter at least one valid URL to submit." }, { status: 400 });
      }

      const cleanUrls = urls.flatMap((u: string) => {
        const s = (u || "").trim();
        return s ? [s] : [];
      });
      const nowStr = new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" });
      const newHistoryItems: IndexingHistoryItem[] = [];

      let responseMessage = "";
      let isSuccess = false;
      let statusCode = 200;

      if (targetApi === "google") {
        const jsonKey = (settings as any).googleIndexingServiceAccountJson;
        const gRes = await submitToGoogleIndexing(cleanUrls, jsonKey, googleAction || "URL_UPDATED");
        isSuccess = gRes.success;
        statusCode = gRes.code;
        responseMessage = gRes.message;

        cleanUrls.forEach((u) => {
          newHistoryItems.push({
            id: `${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
            time: nowStr,
            url: u,
            type: "Google API",
            action: `Google: ${googleAction || "URL_UPDATED"}`,
            status: gRes.success ? "Success" : "Error",
            responseCode: gRes.code,
            message: gRes.message,
          });
        });
      } else {
        // IndexNow Submission
        const apiKey = (settings as any).indexNowApiKey || "2463a9b61c8a4d09abc0dbf1ca7d0cc9";
        const inRes = await submitToIndexNow(cleanUrls, apiKey, siteUrl);
        isSuccess = inRes.success;
        statusCode = inRes.code;
        responseMessage = inRes.message;

        cleanUrls.forEach((u) => {
          newHistoryItems.push({
            id: `${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
            time: nowStr,
            url: u,
            type: "IndexNow",
            action: "IndexNow: Manual Submit",
            status: inRes.success ? "Success" : "Error",
            responseCode: inRes.code,
            message: inRes.message,
          });
        });
      }

      // Save History
      const currentHistory = Array.isArray((settings as any).instantIndexingHistory) ? (settings as any).instantIndexingHistory : [];
      const updatedHistory = [...newHistoryItems, ...currentHistory].slice(0, 500);
      await saveSettings({ instantIndexingHistory: updatedHistory });

      return NextResponse.json({
        success: isSuccess,
        code: statusCode,
        message: responseMessage,
        history: updatedHistory,
      });
    }

    // 2. Change IndexNow API Key
    if (action === "change_key") {
      const newKey = crypto.randomBytes(16).toString("hex");
      await saveSettings({ indexNowApiKey: newKey });
      return NextResponse.json({ success: true, indexNowApiKey: newKey, message: "Generated new IndexNow API Key" });
    }

    // 3. Save Settings
    if (action === "save_settings") {
      const {
        indexNowAutoSubmitPosts,
        indexNowAutoSubmitPages,
        indexNowAutoSubmitMedia,
        googleIndexingServiceAccountJson,
        googleIndexingAutoSubmit,
        indexNowApiKey,
      } = body;

      const updateData: any = {};
      if (indexNowAutoSubmitPosts !== undefined) updateData.indexNowAutoSubmitPosts = Boolean(indexNowAutoSubmitPosts);
      if (indexNowAutoSubmitPages !== undefined) updateData.indexNowAutoSubmitPages = Boolean(indexNowAutoSubmitPages);
      if (indexNowAutoSubmitMedia !== undefined) updateData.indexNowAutoSubmitMedia = Boolean(indexNowAutoSubmitMedia);
      if (googleIndexingServiceAccountJson !== undefined) updateData.googleIndexingServiceAccountJson = googleIndexingServiceAccountJson;
      if (googleIndexingAutoSubmit !== undefined) updateData.googleIndexingAutoSubmit = Boolean(googleIndexingAutoSubmit);
      if (indexNowApiKey !== undefined && indexNowApiKey.trim() !== "") updateData.indexNowApiKey = indexNowApiKey.trim();

      await saveSettings(updateData);
      return NextResponse.json({ success: true, message: "Instant Indexing settings saved successfully" });
    }

    // 4. Clear History
    if (action === "clear_history") {
      await saveSettings({ instantIndexingHistory: [] });
      return NextResponse.json({ success: true, message: "IndexNow submission history cleared" });
    }

    // 5. Check Key Location URL
    if (action === "check_key") {
      const key = (body.key || (settings as any).indexNowApiKey || "2463a9b61c8a4d09abc0dbf1ca7d0cc9").trim();
      const keyUrl = `${siteUrl.replace(/\/$/, "")}/${key}.txt`;
      try {
        const checkRes = await fetch(keyUrl, { cache: "no-store" });
        const text = await checkRes.text();
        const cleanText = text.trim();
        const isValid = checkRes.ok && (cleanText === key || cleanText.includes(key));
        return NextResponse.json({
          success: isValid,
          url: keyUrl,
          status: checkRes.status,
          responseBody: cleanText.slice(0, 100),
          message: isValid
            ? "API Key is accessible and verified!"
            : `Key file responded with status ${checkRes.status}. Expected '${key}', got '${cleanText.slice(0, 40)}'`,
        });
      } catch (err: any) {
        return NextResponse.json({
          success: false,
          url: keyUrl,
          message: `Failed to reach ${keyUrl}: ${err.message}`,
        });
      }
    }

    return NextResponse.json({ error: "Invalid action type" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "An error occurred" }, { status: 500 });
  }
};
