import crypto from "crypto";
import { getSettings, saveSettings } from "./settings-db";

export interface IndexingHistoryItem {
  id: string;
  time: string;
  url: string;
  type: "IndexNow" | "Google API";
  action: string;
  status: "Success" | "Error";
  responseCode: number;
  message: string;
}

export interface SubmitUrlsResult {
  success: boolean;
  type: "IndexNow" | "Google API";
  responseCode: number;
  message: string;
  historyItems: IndexingHistoryItem[];
}

/**
 * Submit URL list to IndexNow API (Bing, Yandex, Seznam, Naver, etc.)
 */
export async function submitToIndexNow(
  urls: string[],
  apiKey: string,
  siteUrl?: string
): Promise<{ success: boolean; code: number; message: string }> {
  if (!urls || urls.length === 0) {
    return { success: false, code: 400, message: "No URLs provided" };
  }

  const base = siteUrl || process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_FRONTEND_URL || "https://www.fastsarkarialert.com";
  let host = "www.fastsarkarialert.com";
  try {
    host = new URL(base).hostname;
  } catch {
    // fallback
  }

  const payload = {
    host,
    key: apiKey,
    keyLocation: `${base.replace(/\/$/, "")}/${apiKey}.txt`,
    urlList: urls,
  };

  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=utf-8",
      },
      body: JSON.stringify(payload),
    });

    if (res.status === 200 || res.status === 202) {
      return {
        success: true,
        code: res.status,
        message: `Successfully submitted ${urls.length} URL(s) to IndexNow (Bing/Yandex). Status ${res.status}`,
      };
    } else {
      const txt = await res.text().catch(() => "");
      return {
        success: false,
        code: res.status,
        message: `IndexNow API returned status ${res.status}: ${txt || res.statusText}`,
      };
    }
  } catch (err: any) {
    return {
      success: false,
      code: 500,
      message: `Failed to connect to IndexNow API: ${err.message || String(err)}`,
    };
  }
}

/**
 * Generate Google OAuth2 Access Token from Service Account Key JSON (RS256 JWT)
 */
async function getGoogleOAuth2Token(serviceAccountJson: any): Promise<string> {
  const { client_email, private_key } = serviceAccountJson;
  if (!client_email || !private_key) {
    throw new Error("Invalid Service Account JSON: Missing client_email or private_key");
  }

  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "RS256", typ: "JWT" };
  const claimSet = {
    iss: client_email,
    scope: "https://www.googleapis.com/auth/indexing",
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now,
  };

  const base64UrlEncode = (obj: any) =>
    Buffer.from(JSON.stringify(obj))
      .toString("base64")
      .replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");

  const unsignedToken = `${base64UrlEncode(header)}.${base64UrlEncode(claimSet)}`;

  const signer = crypto.createSign("RSA-SHA256");
  signer.update(unsignedToken);
  const signature = signer
    .sign(private_key, "base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

  const jwt = `${unsignedToken}.${signature}`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text();
    throw new Error(`Google OAuth token request failed (${tokenRes.status}): ${errText}`);
  }

  const tokenData = await tokenRes.json();
  return tokenData.access_token;
}

/**
 * Submit URL to Google Indexing API
 */
export async function submitToGoogleIndexing(
  urls: string[],
  serviceAccountJsonRaw: string | object,
  action: "URL_UPDATED" | "URL_DELETED" = "URL_UPDATED"
): Promise<{ success: boolean; code: number; message: string; results: any[] }> {
  if (!urls || urls.length === 0) {
    return { success: false, code: 400, message: "No URLs provided", results: [] };
  }

  let serviceAccountJson: any = null;
  try {
    serviceAccountJson =
      typeof serviceAccountJsonRaw === "string"
        ? JSON.parse(serviceAccountJsonRaw)
        : serviceAccountJsonRaw;
  } catch {
    return {
      success: false,
      code: 400,
      message: "Invalid Google Service Account JSON formatting",
      results: [],
    };
  }

  if (!serviceAccountJson || !serviceAccountJson.client_email) {
    return {
      success: false,
      code: 400,
      message: "Google Service Account JSON key is missing or not configured in settings",
      results: [],
    };
  }

  try {
    const accessToken = await getGoogleOAuth2Token(serviceAccountJson);
    const results: any[] = [];
    let successCount = 0;

    for (const targetUrl of urls) {
      try {
        const gRes = await fetch("https://indexing.googleapis.com/v3/urlNotifications:publish", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            url: targetUrl.trim(),
            type: action,
          }),
        });

        if (gRes.ok) {
          successCount++;
          results.push({ url: targetUrl, status: "Success", code: gRes.status });
        } else {
          const errBody = await gRes.text().catch(() => "");
          results.push({ url: targetUrl, status: "Error", code: gRes.status, message: errBody });
        }
      } catch (err: any) {
        results.push({ url: targetUrl, status: "Error", code: 500, message: err.message });
      }
    }

    const overallSuccess = successCount > 0;
    return {
      success: overallSuccess,
      code: overallSuccess ? 200 : 400,
      message: `Submitted ${successCount}/${urls.length} URLs to Google Indexing API (${action}).`,
      results,
    };
  } catch (err: any) {
    return {
      success: false,
      code: 500,
      message: `Google Indexing API Error: ${err.message || String(err)}`,
      results: [],
    };
  }
}

/**
 * Automatic Instant Indexing trigger when a post/page is published or edited
 */
export async function triggerAutoInstantIndexing(urls: string[], isPost = true): Promise<void> {
  try {
    const settings = await getSettings();
    const newHistoryItems: IndexingHistoryItem[] = [];

    // 1. Check IndexNow Auto Submit
    const isIndexNowEnabled = isPost ? settings.indexNowAutoSubmitPosts : settings.indexNowAutoSubmitPages;
    if (isIndexNowEnabled && settings.indexNowApiKey) {
      const res = await submitToIndexNow(urls, settings.indexNowApiKey);
      const nowStr = new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" });
      urls.forEach((u) => {
        newHistoryItems.push({
          id: `${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          time: nowStr,
          url: u,
          type: "IndexNow",
          action: "IndexNow: Auto Submit",
          status: res.success ? "Success" : "Error",
          responseCode: res.code,
          message: res.message,
        });
      });
    }

    // 2. Check Google Indexing API Auto Submit
    if (settings.googleIndexingAutoSubmit && settings.googleIndexingServiceAccountJson) {
      const gRes = await submitToGoogleIndexing(urls, settings.googleIndexingServiceAccountJson, "URL_UPDATED");
      const nowStr = new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" });
      urls.forEach((u) => {
        newHistoryItems.push({
          id: `${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          time: nowStr,
          url: u,
          type: "Google API",
          action: "Google: Auto Submit (URL_UPDATED)",
          status: gRes.success ? "Success" : "Error",
          responseCode: gRes.code,
          message: gRes.message,
        });
      });
    }

    if (newHistoryItems.length > 0) {
      const existingHistory = Array.isArray(settings.instantIndexingHistory) ? settings.instantIndexingHistory : [];
      const updatedHistory = [...newHistoryItems, ...existingHistory].slice(0, 500); // keep last 500 items
      await saveSettings({ instantIndexingHistory: updatedHistory });
    }
  } catch (err) {
    console.error("Auto Instant Indexing trigger failed:", err);
  }
}
