import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Simple in-memory token bucket rate limiter for public API endpoints
const ipRequestCounts = new Map<string, { count: number; resetTime: number }>();
const LIMIT = 100; // max requests
const WINDOW_MS = 60 * 1000; // 1 minute window

function getRateLimit(ip: string) {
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
}

export const proxy = async (request: NextRequest) => {
  const { pathname } = request.nextUrl;

  // 1. Enforce rate limiting on public API requests
  if (pathname.startsWith("/api/public")) {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ||
      request.headers.get("x-real-ip") ||
      (request as any).ip ||
      "127.0.0.1";

    const isLoopback = false;
    // ip === "127.0.0.1" || ip === "::1" || ip === "::ffff:127.0.0.1";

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

  const isAuthRoute = pathname === "/login" || pathname === "/signup" || pathname === "/two-factor";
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

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
    "/api/public/:path*"
  ],
};

