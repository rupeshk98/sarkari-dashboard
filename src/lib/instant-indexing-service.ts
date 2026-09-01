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
 * Robustly parses and sanitizes Google Service Account JSON Key from raw input.
 * Handles single/double-stringified JSON, smart quotes, BOMs, raw newlines, and escaped newlines.
 */
export function parseGoogleServiceAccountJson(input: any): any {
  if (!input) return null;

  // Helper to normalize private key PEM format
  const cleanPrivateKey = (key: any): string => {
    if (typeof key !== "string") return "";
    let str = key.trim();
    // Replace escaped \\n with real \n
    str = str.replace(/\\n/g, "\n");
    // Normalize Windows CRLF to LF
    str = str.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    return str;
  };

  // Helper to validate and return object
  const validateObj = (obj: any) => {
    if (obj && typeof obj === "object" && !Array.isArray(obj)) {
      const email = obj.client_email || obj.clientEmail;
      const key = cleanPrivateKey(obj.private_key || obj.privateKey);
      if (email && key) {
        return {
          ...obj,
          client_email: String(email).trim(),
          private_key: key,
          project_id: obj.project_id || obj.projectId || "",
        };
      }
    }
    return null;
  };

  // If already a JS Object
  if (typeof input === "object") {
    const valid = validateObj(input);
    if (valid) return valid;
  }

  if (typeof input !== "string") return null;

  let raw = input.trim();
  if (!raw) return null;

  // Remove UTF-8 BOM
  if (raw.charCodeAt(0) === 0xfeff) {
    raw = raw.slice(1).trim();
  }

  // Replace smart/curly quotes with standard quotes
  raw = raw
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\u00A0/g, " ");

  // Handle double wrapping quotes (e.g. "\"{\\\"type\\\": ...}\"")
  if ((raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))) {
    try {
      const unwrapped = JSON.parse(raw);
      if (typeof unwrapped === "string") {
        raw = unwrapped.trim();
      }
    } catch {
      // Continue
    }
  }

  // Attempt 1: Standard JSON parse (including double stringified)
  try {
    let parsed = JSON.parse(raw);
    if (typeof parsed === "string") {
      parsed = JSON.parse(parsed);
    }
    const valid = validateObj(parsed);
    if (valid) return valid;
  } catch {
    // Standard parse failed
  }

  // Attempt 2: Sanitize raw physical newlines inside JSON strings
  try {
    const sanitizedNewlines = raw.replace(/(?:\r\n|\r|\n)/g, "\\n");
    let parsed = JSON.parse(sanitizedNewlines);
    if (typeof parsed === "string") {
      parsed = JSON.parse(parsed);
    }
    const valid = validateObj(parsed);
    if (valid) return valid;
  } catch {
    // Newline sanitize failed
  }

  // Attempt 3: Regex extract client_email and private_key
  try {
    const emailMatch = raw.match(/"client_email"\s*:\s*"([^"]+)"/);
    const keyMatch = raw.match(/"private_key"\s*:\s*"([\s\S]+?)"\s*[,}\n]/);
    const projMatch = raw.match(/"project_id"\s*:\s*"([^"]+)"/);

    if (emailMatch && keyMatch) {
      const email = emailMatch[1].trim();
      let keyStr = keyMatch[1].trim();
      if (keyStr.endsWith('"')) keyStr = keyStr.slice(0, -1);
      const key = cleanPrivateKey(keyStr);

      if (email && key) {
        return {
          type: "service_account",
          client_email: email,
          private_key: key,
          project_id: projMatch ? projMatch[1].trim() : "",
        };
      }
    }
  } catch {
    // Regex extract failed
  }

  return null;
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
async function getGoogleOAuth2Token(serviceAccountJsonRaw: any): Promise<string> {
  const serviceAccountJson = parseGoogleServiceAccountJson(serviceAccountJsonRaw);
  if (!serviceAccountJson || !serviceAccountJson.client_email || !serviceAccountJson.private_key) {
    throw new Error("Invalid Google Service Account JSON: Missing client_email or private_key");
  }

  const { client_email, private_key } = serviceAccountJson;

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
  action: "URL_UPDATED" | "URL_DELETED" | "GET_STATUS" = "URL_UPDATED"
): Promise<{ success: boolean; code: number; message: string; results: any[] }> {
  if (!urls || urls.length === 0) {
    return { success: false, code: 400, message: "No URLs provided", results: [] };
  }

  const serviceAccountJson = parseGoogleServiceAccountJson(serviceAccountJsonRaw);

  if (!serviceAccountJson) {
    return {
      success: false,
      code: 400,
      message: "Invalid Google Service Account JSON formatting. Please verify your Google Service Account JSON syntax.",
      results: [],
    };
  }

  if (!serviceAccountJson.client_email || !serviceAccountJson.private_key) {
    return {
      success: false,
      code: 400,
      message: "Google Service Account JSON is missing required client_email or private_key fields.",
      results: [],
    };
  }

  try {
    const accessToken = await getGoogleOAuth2Token(serviceAccountJson);
    const results: any[] = [];
    let successCount = 0;

    for (const targetUrl of urls) {
      try {
        let gRes: Response;
        if (action === "GET_STATUS") {
          const metadataUrl = `https://indexing.googleapis.com/v3/urlNotifications/metadata?url=${encodeURIComponent(targetUrl.trim())}`;
          gRes = await fetch(metadataUrl, {
            method: "GET",
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          });
        } else {
          gRes = await fetch("https://indexing.googleapis.com/v3/urlNotifications:publish", {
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
        }

        if (gRes.ok) {
          successCount++;
          const dataObj = await gRes.json().catch(() => ({}));
          let statusText = "Success";
          if (action === "GET_STATUS") {
            const updateTime = dataObj.latestUpdate?.notifyTime;
            const removeTime = dataObj.latestRemove?.notifyTime;
            statusText = updateTime
              ? `Latest Update: ${new Date(updateTime).toLocaleString("en-US", { timeZone: "Asia/Kolkata" })}`
              : (removeTime ? `Latest Removal: ${new Date(removeTime).toLocaleString("en-US", { timeZone: "Asia/Kolkata" })}` : "URL status checked successfully");
          }
          results.push({ url: targetUrl, status: "Success", code: gRes.status, data: dataObj, message: statusText });
        } else {
          const errText = await gRes.text().catch(() => "");
          let errDetail = errText;
          try {
            const parsed = JSON.parse(errText);
            if (parsed.error?.message) {
              errDetail = parsed.error.message;
            }
          } catch {
            // raw text
          }

          if (gRes.status === 404 && action === "GET_STATUS") {
            errDetail = "URL not found in Google Indexing API record (This URL has not been submitted via Google Indexing API yet. Use 'Google: Publish/update URL' first).";
          } else if (gRes.status === 403) {
            errDetail = `Permission Denied (${errDetail}). Please verify your Service Account email is added as an OWNER in Google Search Console.`;
          }

          results.push({ url: targetUrl, status: "Error", code: gRes.status, message: errDetail });
        }
      } catch (err: any) {
        results.push({ url: targetUrl, status: "Error", code: 500, message: err.message });
      }
    }

    const overallSuccess = successCount > 0;
    const actionLabel = action === "GET_STATUS" ? "Get URL Status" : action;
    const firstResultMsg = results.length > 0 && results[0].message ? `: ${results[0].message}` : "";
    const responseCode = overallSuccess ? 200 : (results[0]?.code || 400);

    return {
      success: overallSuccess,
      code: responseCode,
      message: overallSuccess
        ? `Completed '${actionLabel}' for ${successCount}/${urls.length} URLs via Google Indexing API.${firstResultMsg}`
        : `Google Indexing API Request (${actionLabel}) Failed${firstResultMsg}`,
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
      const gRes = await submitToGoogleIndexing(urls, settings.googleIndexingAutoSubmit ? settings.googleIndexingServiceAccountJson : "", "URL_UPDATED");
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
