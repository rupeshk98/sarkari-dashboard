import { NextResponse } from "next/server";
import { getSessionCached } from "@/lib/auth-cache";
import https from "node:https";
import dns from "node:dns";

// Helper function to upload via fetch in edge/Workers runtimes, or IPv4-pinned HTTPS on Windows Node.js
const uploadToImageKitFast = async (
  privateKey: string,
  fileBuffer: Buffer,
  fileName: string,
  folder: string
): Promise<any> => {
  const basicAuth = "Basic " + Buffer.from(privateKey + ":").toString("base64");

  if (typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers") {
    const body = new FormData();
    body.append("file", new Blob([new Uint8Array(fileBuffer)]), fileName);
    body.append("fileName", fileName);
    body.append("folder", folder);
    body.append("useUniqueFileName", "true");

    const res = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
      method: "POST",
      headers: { Authorization: basicAuth },
      body,
      signal: AbortSignal.timeout(30000),
    });

    const parsed = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error((parsed as any).message || "Upload failed");
    }
    return parsed;
  }

  // Force IPv4 resolution to eliminate 90s Node IPv6 socket timeout on Windows
  const targetIp = await new Promise<string>((resolve) => {
    dns.lookup("upload.imagekit.io", { family: 4 }, (err, address) => {
      if (err || !address) resolve("upload.imagekit.io");
      else resolve(address);
    });
  });

  const boundary = "----WebKitFormBoundary" + Math.random().toString(36).substring(2);

  let header = `--${boundary}\r\n`;
  header += `Content-Disposition: form-data; name="file"; filename="${fileName}"\r\n`;
  header += `Content-Type: application/octet-stream\r\n\r\n`;

  let footer = `\r\n--${boundary}\r\nContent-Disposition: form-data; name="fileName"\r\n\r\n${fileName}\r\n`;
  footer += `--${boundary}\r\nContent-Disposition: form-data; name="folder"\r\n\r\n${folder}\r\n`;
  footer += `--${boundary}\r\nContent-Disposition: form-data; name="useUniqueFileName"\r\n\r\ntrue\r\n`;
  footer += `--${boundary}--\r\n`;

  const payload = Buffer.concat([
    Buffer.from(header),
    fileBuffer,
    Buffer.from(footer),
  ]);

  const options = {
    hostname: targetIp,
    port: 443,
    path: "/api/v1/files/upload",
    method: "POST",
    headers: {
      Host: "upload.imagekit.io",
      Authorization: basicAuth,
      "Content-Type": `multipart/form-data; boundary=${boundary}`,
      "Content-Length": payload.length,
      Connection: "close",
    },
    servername: "upload.imagekit.io",
  };

  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        try {
          const parsed = JSON.parse(data);
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            resolve(parsed);
          } else {
            reject(new Error(parsed.message || "Upload failed"));
          }
        } catch {
          reject(new Error("Invalid JSON response from ImageKit"));
        }
      });
    });

    req.on("error", (err) => reject(err));
    req.write(payload);
    req.end();
  });
};

export const POST = async (req: Request) => {
  try {
    const session = await getSessionCached();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
    if (!privateKey) {
      return NextResponse.json({ error: "ImageKit not configured" }, { status: 500 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const fileName = formData.get("fileName") as string | null;
    const folder = (formData.get("folder") as string) || "/sarkariresult";

    if (!file || !fileName) {
      return NextResponse.json({ error: "Missing file or fileName" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const result = await uploadToImageKitFast(privateKey, buffer, fileName, folder);

    return NextResponse.json(result, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Upload failed" },
      { status: 500 }
    );
  }
};
