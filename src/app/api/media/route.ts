import { NextResponse } from "next/server";
import { getSessionCached } from "@/lib/auth-cache";
import { getRouteCache, clearMediaApiCache } from "@/lib/route-caches";
import prisma from "@/lib/prisma";
import fs from "fs";
import path from "path";

const IMAGEKIT_API_BASE = "https://api.imagekit.io/v1";

const mediaApiCache = getRouteCache<{ data: any; timestamp: number }>("media-api");
const MEDIA_CACHE_TTL = 86400000; // 24 hours (86400000 ms)

const getBasicAuth = () => {
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  if (!privateKey) {
    throw new Error("IMAGEKIT_PRIVATE_KEY environment variable is not configured");
  }
  return "Basic " + Buffer.from(privateKey + ":").toString("base64");
};

// GET — List all files from ImageKit
export const GET = async (req: Request) => {
  try {
    const session = await getSessionCached();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const cacheKey = req.url;
    const now = Date.now();
    const forceRefresh = searchParams.get("refresh") === "1" || searchParams.get("purge") === "1";

    if (!forceRefresh && mediaApiCache.has(cacheKey)) {
      const cached = mediaApiCache.get(cacheKey)!;
      if (now - cached.timestamp < MEDIA_CACHE_TTL) {
        return NextResponse.json(cached.data, {
          headers: {
            "Cache-Control": "private, max-age=300",
          },
        });
      }
    }

    const path = searchParams.get("path") || "/sarkariresult";
    const skip = searchParams.get("skip") || "0";
    const requestedLimit = parseInt(searchParams.get("limit") || "50", 10) || 50;
    const limit = String(Math.min(Math.max(requestedLimit, 1), 100));
    const search = searchParams.get("search") || "";

    const params = new URLSearchParams({
      path,
      skip,
      limit,
      sort: "DESC_CREATED",
      ...(search ? { searchQuery: `name : "${search}"` } : {}),
    });

    const response = await fetch(`${IMAGEKIT_API_BASE}/files?${params}`, {
      headers: {
        Authorization: getBasicAuth(),
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      return NextResponse.json(
        { error: err.message || "Failed to fetch files" },
        { status: response.status }
      );
    }

    const files = await response.json();
    return NextResponse.json(files, {
      headers: {
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch media files" },
      { status: 500 }
    );
  }
};

// DELETE — Delete a file by fileId
export const DELETE = async (req: Request) => {
  try {
    const session = await getSessionCached();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const fileId = searchParams.get("fileId");

    if (!fileId) {
      return NextResponse.json({ error: "Missing fileId" }, { status: 400 });
    }

    const response = await fetch(`${IMAGEKIT_API_BASE}/files/${fileId}`, {
      method: "DELETE",
      headers: {
        Authorization: getBasicAuth(),
      },
    });

    if (!response.ok && response.status !== 204) {
      const err = await response.json().catch(() => ({}));
      return NextResponse.json(
        { error: err.message || "Failed to delete file" },
        { status: response.status }
      );
    }

    clearMediaApiCache();
    return NextResponse.json({ success: true, message: "File deleted successfully" });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to delete file" },
      { status: 500 }
    );
  }
};

const syncUrlInDatabase = async (cleanOldUrl: string, fullOldUrl: string, newUrl: string) => {
  if (!cleanOldUrl || !newUrl || cleanOldUrl === newUrl) return;

  try {
    // 1. Update Global Settings in PostgreSQL
    const setting = await prisma.setting.findUnique({ where: { id: "global" } });
    if (setting && setting.data) {
      let updatedData = setting.data;
      let modified = false;
      if (cleanOldUrl && updatedData.includes(cleanOldUrl)) {
        updatedData = updatedData.replaceAll(cleanOldUrl, newUrl);
        modified = true;
      }
      if (fullOldUrl && fullOldUrl !== cleanOldUrl && updatedData.includes(fullOldUrl)) {
        updatedData = updatedData.replaceAll(fullOldUrl, newUrl);
        modified = true;
      }
      if (modified) {
        await prisma.setting.update({
          where: { id: "global" },
          data: { data: updatedData },
        });
      }
    }

    // 2. Replace occurrences across local configuration & theme files
    const localFiles = [
      path.join(process.cwd(), "settings.json"),
      path.join(process.cwd(), "src/lib/settings-db.ts"),
      path.join(process.cwd(), "src/pages/Settings.tsx"),
      path.join(process.cwd(), "src/components/layout/Sidebar.tsx"),
      path.join(process.cwd(), "../frontend/src/components/Navigation.tsx"),
      path.join(process.cwd(), "../frontend/src/components/Footer.tsx"),
    ];

    for (const filePath of localFiles) {
      try {
        if (fs.existsSync(filePath)) {
          let content = fs.readFileSync(filePath, "utf8");
          let modified = false;
          if (cleanOldUrl && content.includes(cleanOldUrl)) {
            content = content.replaceAll(cleanOldUrl, newUrl);
            modified = true;
          }
          if (fullOldUrl && fullOldUrl !== cleanOldUrl && content.includes(fullOldUrl)) {
            content = content.replaceAll(fullOldUrl, newUrl);
            modified = true;
          }
          if (modified) {
            fs.writeFileSync(filePath, content, "utf8");
          }
        }
      } catch { }
    }

    // 3. Replace occurrences across post tables in database
    const likePattern = `%${cleanOldUrl}%`;
    try { await prisma.$executeRaw`UPDATE "JobPost" SET "description" = REPLACE("description", ${cleanOldUrl}, ${newUrl}) WHERE "description" LIKE ${likePattern}`; } catch { }
    try { await prisma.$executeRaw`UPDATE "AdmitCard" SET "description" = REPLACE("description", ${cleanOldUrl}, ${newUrl}) WHERE "description" LIKE ${likePattern}`; } catch { }
    try { await prisma.$executeRaw`UPDATE "Result" SET "description" = REPLACE("description", ${cleanOldUrl}, ${newUrl}) WHERE "description" LIKE ${likePattern}`; } catch { }
    try { await prisma.$executeRaw`UPDATE "Syllabus" SET "description" = REPLACE("description", ${cleanOldUrl}, ${newUrl}) WHERE "description" LIKE ${likePattern}`; } catch { }
    try { await prisma.$executeRaw`UPDATE "AnswerKey" SET "description" = REPLACE("description", ${cleanOldUrl}, ${newUrl}) WHERE "description" LIKE ${likePattern}`; } catch { }
    try { await prisma.$executeRaw`UPDATE "Admission" SET "description" = REPLACE("description", ${cleanOldUrl}, ${newUrl}) WHERE "description" LIKE ${likePattern}`; } catch { }
    try { await prisma.$executeRaw`UPDATE "UniversityUpdate" SET "description" = REPLACE("description", ${cleanOldUrl}, ${newUrl}) WHERE "description" LIKE ${likePattern}`; } catch { }
    try { await prisma.$executeRaw`UPDATE "Scholarship" SET "description" = REPLACE("description", ${cleanOldUrl}, ${newUrl}) WHERE "description" LIKE ${likePattern}`; } catch { }
    try { await prisma.$executeRaw`UPDATE "SarkariYojana" SET "description" = REPLACE("description", ${cleanOldUrl}, ${newUrl}) WHERE "description" LIKE ${likePattern}`; } catch { }
    try { await prisma.$executeRaw`UPDATE "BlogPost" SET "description" = REPLACE("description", ${cleanOldUrl}, ${newUrl}) WHERE "description" LIKE ${likePattern}`; } catch { }
  } catch (err) {
    console.error("syncUrlInDatabase error:", err);
  }
};

// PATCH — Rename a file on ImageKit CDN and update database references
export const PATCH = async (req: Request) => {
  try {
    const session = await getSessionCached();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const body = await req.json();
    const { fileId, name, oldUrl, filePath: providedFilePath } = body;

    if (!fileId || !name) {
      return NextResponse.json({ error: "Missing fileId or name" }, { status: 400 });
    }

    const endpoint = process.env.IMAGEKIT_URL_ENDPOINT || "https://ik.imagekit.io/ju7t0vyvd";

    // Extract clean URL and path from oldUrl if provided
    let cleanOldUrl = oldUrl ? oldUrl.split("?")[0] : "";
    let filePath = providedFilePath;

    // 1. Fetch current file details from ImageKit to get authoritative filePath and url
    if (fileId) {
      const fileRes = await fetch(`${IMAGEKIT_API_BASE}/files/${fileId}/details`, {
        headers: { Authorization: getBasicAuth() },
      });
      if (fileRes.ok) {
        const fileObj = await fileRes.json();
        if (fileObj.filePath) filePath = fileObj.filePath;
        if (fileObj.url) cleanOldUrl = fileObj.url.split("?")[0];
      }
    }

    if (!filePath && cleanOldUrl) {
      filePath = cleanOldUrl.replace(endpoint, "");
    }

    if (!filePath) {
      return NextResponse.json({ error: "Could not determine file path for rename" }, { status: 400 });
    }

    let newFileName = name.trim();
    // Maintain extension from old filePath if user omitted extension
    const oldExtMatch = filePath.match(/\.([a-zA-Z0-9]+)$/);
    if (oldExtMatch && !newFileName.includes(".")) {
      newFileName += `.${oldExtMatch[1]}`;
    }

    // 2. Call ImageKit's official Rename File API (PUT method)
    const renameRes = await fetch(`${IMAGEKIT_API_BASE}/files/rename`, {
      method: "PUT",
      headers: {
        Authorization: getBasicAuth(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        filePath,
        newFileName,
        purgeCache: true,
      }),
    });

    if (!renameRes.ok) {
      const err = await renameRes.json().catch(() => ({}));
      console.error("ImageKit rename failed:", renameRes.status, err);
      return NextResponse.json(
        { error: err.message || `ImageKit rename error (HTTP ${renameRes.status})` },
        { status: renameRes.status }
      );
    }

    // Also update display name in ImageKit details so name parameter matches
    await fetch(`${IMAGEKIT_API_BASE}/files/${fileId}/details`, {
      method: "PATCH",
      headers: {
        Authorization: getBasicAuth(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name: newFileName }),
    }).catch(() => { });

    // Calculate new filePath & new CDN URL
    const parentFolder = filePath.substring(0, filePath.lastIndexOf("/"));
    const newFilePath = `${parentFolder}/${newFileName}`;
    const newUrl = `${endpoint}${newFilePath}`;

    // 2. Update Database References
    if (cleanOldUrl) {
      await syncUrlInDatabase(cleanOldUrl, oldUrl, newUrl);
    }

    return NextResponse.json({
      success: true,
      file: {
        fileId,
        name: newFileName,
        url: newUrl,
        filePath: newFilePath,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to rename file" },
      { status: 500 }
    );
  }
};

