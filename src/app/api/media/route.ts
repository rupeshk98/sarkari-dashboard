import { NextResponse } from "next/server";
import { getSessionCached } from "@/lib/auth-cache";

const IMAGEKIT_API_BASE = "https://api.imagekit.io/v1";

function getBasicAuth() {
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY || "";
  return "Basic " + Buffer.from(privateKey + ":").toString("base64");
}

// GET — List all files from ImageKit
export const GET = async (req: Request) => {
  try {
    const session = await getSessionCached();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const path = searchParams.get("path") || "/sarkariresult";
    const skip = searchParams.get("skip") || "0";
    const limit = searchParams.get("limit") || "50";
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
    });

    if (!response.ok) {
      const err = await response.json();
      return NextResponse.json(
        { error: err.message || "Failed to fetch files" },
        { status: response.status }
      );
    }

    const files = await response.json();
    return NextResponse.json(files);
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

    return NextResponse.json({ success: true, message: "File deleted successfully" });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to delete file" },
      { status: 500 }
    );
  }
};
