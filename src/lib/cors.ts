export function getCorsHeaders(req?: Request) {
  const origin = req?.headers.get("origin") || "";

  // For public APIs, allow fastsarkarialert.com, localhost, and Vercel apps
  const isTrusted =
    !origin ||
    origin.includes("fastsarkarialert.com") ||
    origin.includes("localhost") ||
    origin.includes("127.0.0.1") ||
    origin.includes("vercel.app");

  const corsOrigin = isTrusted ? (origin || "*") : "*";

  return {
    "Access-Control-Allow-Origin": corsOrigin,
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
    "Access-Control-Max-Age": "86400",
  };
}

export function handleOptionsResponse(req: Request) {
  return new Response(null, {
    status: 204,
    headers: getCorsHeaders(req),
  });
}
