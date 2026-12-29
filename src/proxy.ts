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

const buildAccessRestrictedPage = (country: string, rayId?: string): NextResponse => {
  const safeCountry = /^[A-Z]{2}$/.test(country) ? country : "Outside IN";
  const safeRay = rayId && /^[a-zA-Z0-9-]{4,40}$/.test(rayId) ? rayId : "";

  return new NextResponse(
    `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, nofollow">
  <title>Access Restricted &mdash; India Only | Admin Portal</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { height: 100%; }
    body {
      font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      background-color: #050b18;
      background-image:
        radial-gradient(circle at 15% 15%, rgba(220, 38, 38, 0.16) 0%, transparent 42%),
        radial-gradient(circle at 85% 82%, rgba(37, 99, 235, 0.18) 0%, transparent 45%),
        radial-gradient(circle at 50% 0%, rgba(249, 115, 22, 0.08) 0%, transparent 38%);
      color: #f8fafc;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px 16px;
      position: relative;
      overflow-x: hidden;
      -webkit-font-smoothing: antialiased;
    }
    .grid-bg {
      position: fixed;
      inset: 0;
      background-image: radial-gradient(rgba(148, 163, 184, 0.14) 1px, transparent 1px);
      background-size: 26px 26px;
      mask-image: radial-gradient(ellipse 70% 65% at 50% 50%, #000 35%, transparent 100%);
      -webkit-mask-image: radial-gradient(ellipse 70% 65% at 50% 50%, #000 35%, transparent 100%);
      pointer-events: none;
    }
    .wrapper {
      position: relative;
      z-index: 1;
      width: 100%;
      max-width: 500px;
    }
    .card {
      position: relative;
      background: linear-gradient(180deg, rgba(15, 27, 50, 0.88) 0%, rgba(9, 18, 36, 0.92) 100%);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 26px;
      padding: 32px 28px 26px;
      box-shadow:
        0 30px 70px -20px rgba(0, 0, 0, 0.7),
        0 0 0 1px rgba(255, 255, 255, 0.03) inset;
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      overflow: hidden;
    }
    .accent-bar {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 3px;
      background: linear-gradient(90deg, #ff9933 0%, #f8fafc 50%, #138808 100%);
      opacity: 0.9;
    }
    .top-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 26px;
      flex-wrap: wrap;
    }
    .brand {
      font-size: 13px;
      font-weight: 800;
      letter-spacing: -0.01em;
      color: #f8fafc;
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }
    .brand-dot {
      width: 8px;
      height: 8px;
      border-radius: 999px;
      background: #ef4444;
      box-shadow: 0 0 12px rgba(239, 68, 68, 0.8);
    }
    .status-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 11px;
      border-radius: 999px;
      background: rgba(239, 68, 68, 0.12);
      border: 1px solid rgba(239, 68, 68, 0.28);
      color: #fca5a5;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    .status-dot {
      width: 6px;
      height: 6px;
      border-radius: 999px;
      background: #ef4444;
      animation: pulse 2s ease-in-out infinite;
    }
    @keyframes pulse {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.45; transform: scale(0.85); }
    }
    .hero {
      text-align: center;
      margin-bottom: 24px;
    }
    .icon-ring {
      width: 72px;
      height: 72px;
      margin: 0 auto 18px;
      border-radius: 22px;
      background: linear-gradient(145deg, rgba(220, 38, 38, 0.18), rgba(249, 115, 22, 0.08));
      border: 1px solid rgba(248, 113, 113, 0.3);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #f87171;
      box-shadow: 0 12px 30px -10px rgba(220, 38, 38, 0.35);
      position: relative;
    }
    .region-chip {
      position: absolute;
      bottom: -8px;
      right: -10px;
      background: #0f172a;
      border: 1px solid rgba(16, 185, 129, 0.45);
      color: #6ee7b7;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.05em;
      padding: 2px 7px;
      border-radius: 999px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
    }
    h1 {
      font-size: 28px;
      font-weight: 800;
      letter-spacing: -0.025em;
      line-height: 1.15;
      color: #ffffff;
      margin-bottom: 10px;
    }
    .subtitle {
      font-size: 14.5px;
      color: #94a3b8;
      line-height: 1.62;
      max-width: 390px;
      margin: 0 auto;
    }
    .subtitle strong { color: #e2e8f0; font-weight: 600; }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
      margin-bottom: 16px;
    }
    .meta-item {
      background: rgba(255, 255, 255, 0.035);
      border: 1px solid rgba(255, 255, 255, 0.075);
      border-radius: 14px;
      padding: 12px 14px;
      text-align: left;
    }
    .meta-label {
      font-size: 10.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #64748b;
      margin-bottom: 4px;
    }
    .meta-value {
      font-size: 13.5px;
      font-weight: 700;
      color: #f1f5f9;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .meta-value.allowed { color: #34d399; }
    .meta-value.blocked { color: #fca5a5; }
    .meta-dot {
      width: 6px;
      height: 6px;
      border-radius: 999px;
      background: currentColor;
      flex-shrink: 0;
    }
    .tip-box {
      display: flex;
      align-items: flex-start;
      gap: 11px;
      background: rgba(59, 130, 246, 0.08);
      border: 1px solid rgba(96, 165, 250, 0.22);
      border-radius: 14px;
      padding: 13px 14px;
      margin-bottom: 22px;
      text-align: left;
    }
    .tip-icon {
      color: #60a5fa;
      flex-shrink: 0;
      margin-top: 1px;
    }
    .tip-text {
      font-size: 12.5px;
      color: #cbd5e1;
      line-height: 1.55;
    }
    .tip-text strong { color: #ffffff; font-weight: 700; }
    .actions { display: flex; gap: 10px; }
    .btn {
      flex: 1;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 12px 18px;
      border-radius: 12px;
      font-size: 13.5px;
      font-weight: 700;
      text-decoration: none;
      cursor: pointer;
      background: #dc2626;
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.08);
      box-shadow: 0 8px 20px -8px rgba(220, 38, 38, 0.65);
      transition: transform 0.15s ease, background-color 0.2s ease, box-shadow 0.2s ease;
    }
    .btn:hover {
      background: #b91c1c;
      box-shadow: 0 12px 24px -8px rgba(220, 38, 38, 0.8);
    }
    .btn:active { transform: translateY(1px); }
    .footer-meta {
      margin-top: 18px;
      padding-top: 16px;
      border-top: 1px solid rgba(255, 255, 255, 0.07);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      font-size: 11px;
      color: #64748b;
    }
    .ray {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      color: #94a3b8;
    }
    @media (max-width: 440px) {
      .card { padding: 26px 20px 22px; border-radius: 22px; }
      h1 { font-size: 24px; }
      .meta-grid { grid-template-columns: 1fr; }
    }
    @media (prefers-reduced-motion: reduce) {
      .status-dot { animation: none; }
      .btn { transition: none; }
    }
  </style>
</head>
<body>
  <div class="grid-bg" aria-hidden="true"></div>
  <main class="wrapper">
    <section class="card" role="alert" aria-labelledby="restricted-title">
      <div class="accent-bar" aria-hidden="true"></div>

      <header class="top-bar">
        <div class="brand">
          <span class="brand-dot" aria-hidden="true"></span>
          <span>Admin Dashboard</span>
        </div>
        <span class="status-pill">
          <span class="status-dot" aria-hidden="true"></span>
          Error 403 &bull; Region Lock
        </span>
      </header>

      <div class="hero">
        <div class="icon-ring" aria-hidden="true">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            <path d="m14.5 9.5-5 5"/>
            <path d="m9.5 9.5 5 5"/>
          </svg>
          <span class="region-chip">IN ONLY</span>
        </div>
        <h1 id="restricted-title">Access Restricted</h1>
        <p class="subtitle">
          This admin portal is restricted and accessible only from authorized networks within <strong>India</strong>.
        </p>
      </div>

      <div class="meta-grid">
        <div class="meta-item">
          <div class="meta-label">Detected Region</div>
          <div class="meta-value blocked">
            <span class="meta-dot" aria-hidden="true"></span>
            <span>${safeCountry}</span>
          </div>
        </div>
        <div class="meta-item">
          <div class="meta-label">Permitted Region</div>
          <div class="meta-value allowed">
            <span class="meta-dot" aria-hidden="true"></span>
            <span>India (IN)</span>
          </div>
        </div>
      </div>

      <div class="tip-box">
        <svg class="tip-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10"/>
          <path d="M12 16v-4"/>
          <path d="M12 8h.01"/>
        </svg>
        <p class="tip-text">
          <strong>Using a VPN or proxy?</strong> Disconnect it and retry. If you are accessing from India, switch networks and refresh this page.
        </p>
      </div>

      <div class="actions">
        <a href="" class="btn">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 12a9 9 0 1 1-2.64-6.36"/>
            <path d="M21 3v6h-6"/>
          </svg>
          Try Again
        </a>
      </div>

      <footer class="footer-meta">
        <span>Regional Access Policy &bull; Admin Portal</span>
        ${safeRay ? `<span class="ray">Ray ID: ${safeRay}</span>` : `<span class="ray">HTTP 403</span>`}
      </footer>
    </section>
  </main>
</body>
</html>`,
    {
      status: 403,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        "X-Robots-Tag": "noindex, nofollow",
      },
    }
  );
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

    const rayId = request.headers.get("cf-ray") || undefined;
    return buildAccessRestrictedPage(country, rayId);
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

