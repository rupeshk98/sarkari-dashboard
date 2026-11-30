export const getCorsHeaders = (req?: Request) => {
  const origin = req?.headers.get("origin") || "";

  const frontendUrl = process.env.FRONTEND_URL || process.env.NEXT_PUBLIC_FRONTEND_URL || process.env.NEXT_PUBLIC_SITE_URL || "";
  let frontendHost = "";
  try {
    if (frontendUrl) {
      frontendHost = new URL(frontendUrl.startsWith("http") ? frontendUrl : `https://${frontendUrl}`).hostname;
    }
  } catch {}

  // For public APIs, allow configured frontend domain, localhost, and preview apps
  const isTrusted =
    !origin ||
    (frontendHost && origin.includes(frontendHost)) ||
    origin.includes("localhost") ||
    origin.includes("127.0.0.1") ||
    origin.includes("workers.dev") ||
    origin.includes("pages.dev") ||
    origin.includes("vercel.app");

  const corsOrigin = isTrusted ? (origin || "*") : "*";

  return {
    "Access-Control-Allow-Origin": corsOrigin,
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
    "Access-Control-Max-Age": "86400",
  };
};

export const handleOptionsResponse = (req: Request) => {
  return new Response(null, {
    status: 204,
    headers: getCorsHeaders(req),
  });
};
