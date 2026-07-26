import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Allowed country code (ISO 3166-1 alpha-2)
const ALLOWED_COUNTRY = "IN";

// Known search engine bot User-Agents (for Google/Bing SEO indexing in India)
const BOT_USER_AGENTS = [
  "googlebot",
  "bingbot",
  "slurp",
  "duckduckbot",
  "baiduspider",
  "yandexbot",
];

export function proxy(request: NextRequest) {
  const url = request.nextUrl;
  const hostname = request.headers.get("host") || "";
  const userAgent = (request.headers.get("user-agent") || "").toLowerCase();
  const origin = (request.headers.get("origin") || "").toLowerCase();
  const referer = (request.headers.get("referer") || "").toLowerCase();

  // 1. Always allow localhost and development environments
  if (
    hostname.includes("localhost") ||
    hostname.includes("127.0.0.1") ||
    hostname.includes("::1") ||
    process.env.NODE_ENV === "development"
  ) {
    return NextResponse.next();
  }

  // 2. Allow search engine crawlers so Google India can index pages
  const isSearchBot = BOT_USER_AGENTS.some((bot) => userAgent.includes(bot));
  if (isSearchBot) {
    return NextResponse.next();
  }

  // 3. Allow requests originating from the frontend website or Vercel backend itself
  const isFrontendOrigin =
    origin.includes("fastsarkarialert.com") ||
    referer.includes("fastsarkarialert.com") ||
    origin.includes("sarkari-dashboard.vercel.app") ||
    referer.includes("sarkari-dashboard.vercel.app");

  // Always allow /api/public/ and /api/auth/ endpoints when called by the frontend website
  if (url.pathname.startsWith("/api/public") || url.pathname.startsWith("/api/auth")) {
    if (isFrontendOrigin || !request.headers.get("sec-fetch-mode")) {
      return NextResponse.next();
    }
  }

  // 4. Extract country from edge headers (Cloudflare, Vercel, or custom CDN proxy)
  const country = (
    request.headers.get("cf-ipcountry") ||
    request.headers.get("x-vercel-ip-country") ||
    request.headers.get("x-country-code") ||
    request.headers.get("x-geo-country") ||
    ""
  ).toUpperCase();

  // 5. Geo-restriction logic:
  // If request originates from inside India ("IN") or has no country header -> ALLOW
  if (!country || country === ALLOWED_COUNTRY) {
    return NextResponse.next();
  }

  // If request comes from an authorized frontend domain -> ALLOW
  if (isFrontendOrigin) {
    return NextResponse.next();
  }

  // If request originates from another country (NOT India), BLOCK with 403
  if (url.pathname.startsWith("/api")) {
    return NextResponse.json(
      {
        error: "Access Forbidden",
        message: "Access to this service is restricted to visitors from India only.",
        country: country,
      },
      { status: 403 }
    );
  }

  // For web page requests from other countries, return a custom HTML 403 response
  return new NextResponse(
    `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>403 - Access Restricted to India</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background-color: #0f172a;
      color: #f8fafc;
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100vh;
      margin: 0;
      text-align: center;
      padding: 1rem;
    }
    .card {
      background-color: #1e293b;
      border: 1px solid #334155;
      border-radius: 1rem;
      padding: 2.5rem 2rem;
      max-width: 480px;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);
    }
    .flag {
      font-size: 3rem;
      margin-bottom: 1rem;
    }
    h1 {
      font-size: 1.5rem;
      font-weight: 700;
      margin-bottom: 0.5rem;
      color: #f43f5e;
    }
    p {
      color: #94a3b8;
      font-size: 0.95rem;
      line-height: 1.5;
    }
    .badge {
      display: inline-block;
      margin-top: 1.5rem;
      padding: 0.4rem 0.8rem;
      background-color: rgba(244, 63, 94, 0.1);
      border: 1px solid rgba(244, 63, 94, 0.3);
      color: #fb7185;
      border-radius: 0.5rem;
      font-size: 0.8rem;
      font-weight: 600;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="flag">🇮🇳</div>
    <h1>Access Restricted to India</h1>
    <p>This website and service are available exclusively to users located in India. Access from your current region (${country}) is restricted.</p>
    <div class="badge">HTTP 403 Forbidden — Geo Restricted</div>
  </div>
</body>
</html>`,
    {
      status: 403,
      headers: { "Content-Type": "text/html" },
    }
  );
}

export default proxy;
export const middleware = proxy;

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
