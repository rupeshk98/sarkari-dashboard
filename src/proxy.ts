import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Simple in-memory token bucket rate limiter for public API endpoints
const ipRequestCounts = new Map<string, { count: number; resetTime: number }>();
const LIMIT = 100; // max requests
const WINDOW_MS = 60 * 1000; // 1 minute window

const getRateLimit = (ip: string) => {
  const now = Date.now();
  const record = ipRequestCounts.get(ip);

  if (!record || now > record.resetTime) {
    const newRecord = { count: 1, resetTime: now + WINDOW_MS };
    ipRequestCounts.set(ip, newRecord);
    return { success: true, limit: LIMIT, remaining: LIMIT - 1, reset: 60 };
  }

  if (record.count >= LIMIT) {
    const remainingTime = Math.ceil((record.resetTime - now) / 1000);
    return { success: false, limit: LIMIT, remaining: 0, reset: remainingTime };
  }

  record.count += 1;
  const remainingTime = Math.ceil((record.resetTime - now) / 1000);
  return { success: true, limit: LIMIT, remaining: LIMIT - record.count, reset: remainingTime };
};

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Fast-path: Static Next assets and files
  if (pathname.startsWith("/_next") || (pathname.includes(".") && !pathname.startsWith("/api"))) {
    return NextResponse.next();
  }

  // 0. Enforce India-Only Geo-restriction (Block US, Japan, Germany, etc.)
  const country = (
    request.headers.get("x-vercel-ip-country") ||
    request.headers.get("cf-ipcountry") ||
    request.headers.get("cloudfront-viewer-country") ||
    request.headers.get("sec-ch-ip-country") ||
    request.headers.get("x-country-code") ||
    ""
  ).toUpperCase();

  const isDevMode = process.env.NODE_ENV === "development";
  const isPublicApi = pathname.startsWith("/api/public");

  // If country is present, not India, not public read API, and not local development
  if (country && country !== "IN" && !isDevMode && !isPublicApi) {
    if (pathname.startsWith("/api")) {
      return new NextResponse(
        JSON.stringify({ error: "Access Restricted: This portal is only accessible within India." }),
        {
          status: 403,
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        }
      );
    }

    return new NextResponse(
      `<!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Access Restricted — India Only</title>
        <style>
          body { font-family: system-ui, -apple-system, sans-serif; background: #0f172a; color: #f8fafc; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; text-align: center; padding: 20px; }
          .card { background: #1e293b; border: 1px solid #334155; padding: 40px 30px; border-radius: 16px; max-width: 480px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5); }
          h1 { font-size: 24px; margin-bottom: 12px; color: #ef4444; }
          p { font-size: 14px; color: #94a3b8; line-height: 1.6; }
          .flag { font-size: 48px; margin-bottom: 16px; }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="flag">🇮🇳</div>
          <h1>Access Restricted</h1>
          <p>This portal is strictly restricted and accessible only for users residing within India.</p>
        </div>
      </body>
      </html>`,
      {
        status: 403,
        headers: { "Content-Type": "text/html" },
      }
    );
  }

  // 1. Enforce rate limiting on public API requests
  if (pathname.startsWith("/api/public")) {
    const ip =
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-real-ip") ||
      request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
      (request as any).ip ||
      "127.0.0.1";

    const isLoopback = ip === "127.0.0.1" || ip === "::1" || ip === "localhost" || isDevMode;

    if (!isLoopback) {
      const { success, limit, remaining, reset } = getRateLimit(ip);

      if (!success) {
        return new NextResponse(
          JSON.stringify({ error: "Too many attempts. Please try again in a minute.", ip }),
          {
            status: 429,
            headers: {
              "Content-Type": "application/json",
              "Retry-After": String(reset),
              "X-RateLimit-Limit": String(limit),
              "X-RateLimit-Remaining": String(remaining),
              "X-RateLimit-Reset": String(reset),
            },
          }
        );
      }
    }
  }

  const isAuthRoute =
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/two-factor" ||
    pathname === "/forgot-password";
  const isApiRoute = pathname.startsWith("/api");
  const isStatic = pathname.startsWith("/_next") || pathname.includes(".");

  if (isStatic || isApiRoute) {
    return NextResponse.next();
  }

  // Fast database-free cookie check: redirects immediately if no session cookie exists
  const allCookies = request.cookies.getAll();
  const sessionCookie =
    request.cookies.get("better-auth.session_token") ||
    request.cookies.get("__Secure-better-auth.session_token") ||
    request.cookies.get("__secure-better-auth.session_token") ||
    allCookies.find((c) => c.name.toLowerCase().includes("session_token"));

  if (!sessionCookie && !isAuthRoute) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (sessionCookie && isAuthRoute) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export default proxy;

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};

