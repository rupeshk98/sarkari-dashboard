import { NextResponse } from "next/server";
import { getSessionCached } from "@/lib/auth-cache";
import crypto from "crypto";

export const GET = async () => {
  try {
    const session = await getSessionCached();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
    if (!privateKey) {
      return NextResponse.json({ error: "ImageKit not configured" }, { status: 500 });
    }

    const token = crypto.randomUUID();
    const expire = Math.floor(Date.now() / 1000) + 2400; // valid for 40 minutes
    const toSign = token + expire;
    const signature = crypto
      .createHmac("sha1", privateKey)
      .update(toSign)
      .digest("hex");

    return NextResponse.json({ token, expire, signature });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to generate auth token" },
      { status: 500 }
    );
  }
};
