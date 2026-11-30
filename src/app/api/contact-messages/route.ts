import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionCached } from "@/lib/auth-cache";
import { getRouteCache, clearContactMessagesCache } from "@/lib/route-caches";
import fs from "fs";
import path from "path";
import crypto from "crypto";

// ── Local File System Fallback Storage ───────────────────────────────────────
const DATA_FILE = path.join(process.cwd(), "data", "contact-messages.json");

const ensureFileExists = () => {
  try {
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, "[]", "utf-8");
    }
  } catch (err) {
    console.error("Error ensuring data file exists:", err);
  }
};

const readLocalMessages = (): any[] => {
  try {
    ensureFileExists();
    if (!fs.existsSync(DATA_FILE)) return [];
    const content = fs.readFileSync(DATA_FILE, "utf-8");
    return JSON.parse(content || "[]");
  } catch (err) {
    console.error("Error reading local contact messages:", err);
    return [];
  }
};

const writeLocalMessages = (messages: any[]) => {
  try {
    ensureFileExists();
    fs.writeFileSync(DATA_FILE, JSON.stringify(messages, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing local contact messages:", err);
  }
};

// ── In-memory cache ──────────────────────────────────────────────────────────
const contactMessagesCache = getRouteCache<{ data: unknown; ts: number }>("contact-messages");
const CACHE_TTL = 30 * 1000; // 30 seconds

// ── GET — list all messages (admin only) ─────────────────────────────────────
export const GET = async (_req: Request) => {
  try {
    const session = await getSessionCached();
    if (!session || (session.user as any).role !== "admin") {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 403 });
    }

    const cacheKey = "all";
    const cached = contactMessagesCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < CACHE_TTL) {
      return NextResponse.json(cached.data, {
        headers: { "Cache-Control": "private, max-age=30" },
      });
    }

    // 1. Fetch DB messages (with 1.5s timeout to prevent hanging)
    let dbMessages: any[] = [];
    try {
      if ((prisma as any)?.contactMessage?.findMany) {
        dbMessages = await Promise.race([
          (prisma as any).contactMessage.findMany({
            orderBy: { createdAt: "desc" },
          }),
          new Promise<any[]>((_, reject) => setTimeout(() => reject(new Error("DB timeout")), 1500)),
        ]);
      }
    } catch {
      dbMessages = [];
    }

    // 2. Fetch local JSON messages
    const localMessages = readLocalMessages();

    // 3. Merge both sources (deduplicate by id)
    const map = new Map<string, any>();
    [...dbMessages, ...localMessages].forEach((item) => {
      if (item && item.id) {
        map.set(item.id, item);
      }
    });

    const merged = Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    contactMessagesCache.set(cacheKey, { data: merged, ts: Date.now() });

    return NextResponse.json(merged, {
      headers: { "Cache-Control": "private, max-age=30" },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to fetch contact messages" }, { status: 500 });
  }
};

// ── POST — save new message (public, resilient) ──────────────────────────────
export const POST = async (req: NextRequest) => {
  try {
    const { name, email, subject, title, message } = await req.json();

    if (!name || !email || !subject || !message) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const id = crypto.randomUUID();
    const newMsg = {
      id,
      name,
      email,
      subject,
      title: title || null,
      message,
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    // 1. Save to local JSON storage immediately (100% resilient)
    const localMsgs = readLocalMessages();
    localMsgs.unshift(newMsg);
    writeLocalMessages(localMsgs);

    // 2. Try DB insertion in background without blocking response
    try {
      if ((prisma as any)?.contactMessage?.create) {
        Promise.race([
          (prisma as any).contactMessage.create({
            data: { id, name, email, subject, title: title || null, message, isRead: false },
          }),
          new Promise((_, reject) => setTimeout(() => reject(new Error("DB timeout")), 1500)),
        ]).catch(() => {
          // Handled: message is already safely stored in local JSON
        });
      }
    } catch {
      // Ignored: already saved in local JSON storage
    }

    clearContactMessagesCache();

    return NextResponse.json({ success: true, id }, { status: 201 });
  } catch (error: any) {
    console.error("[contact-messages POST] Error:", error);
    return NextResponse.json({ error: error.message || "Failed to save message" }, { status: 500 });
  }
};

// ── PATCH — mark as read ──────────────────────────────────────────────────────
export const PATCH = async (req: NextRequest) => {
  try {
    const session = await getSessionCached();
    if (!session || (session.user as any).role !== "admin") {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 403 });
    }

    const { id } = await req.json();
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

    // 1. Update in local file
    const localMsgs = readLocalMessages();
    const updatedLocal = localMsgs.map((m) => (m.id === id ? { ...m, isRead: true } : m));
    writeLocalMessages(updatedLocal);

    // 2. Update in DB if available
    try {
      await (prisma as any).contactMessage.update({
        where: { id },
        data: { isRead: true },
      });
    } catch (err) {
      // Ignored if DB offline or table missing
    }

    clearContactMessagesCache();
    return NextResponse.json({ success: true, id });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to update message" }, { status: 500 });
  }
};

// ── DELETE — remove a message ─────────────────────────────────────────────────
export const DELETE = async (req: NextRequest) => {
  try {
    const session = await getSessionCached();
    if (!session || (session.user as any).role !== "admin") {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

    // 1. Delete from local file
    const localMsgs = readLocalMessages();
    const filtered = localMsgs.filter((m) => m.id !== id);
    writeLocalMessages(filtered);

    // 2. Delete from DB if available
    try {
      await (prisma as any).contactMessage.delete({ where: { id } });
    } catch (err) {
      // Ignored if DB offline or table missing
    }

    clearContactMessagesCache();
    return NextResponse.json({ success: true, id });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to delete message" }, { status: 500 });
  }
};
