export function getCorsHeaders(req?: Request) {
  const defaultOrigins = [
    "https://www.fastsarkarialert.com",
    "https://fastsarkarialert.com",
    "https://sarkari-dashboard.vercel.app",
    "http://localhost:3000",
    "http://localhost:3001",
  ];

  const envOrigins = (process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  const allowedOrigins = Array.from(new Set([...defaultOrigins, ...envOrigins]));

  const origin = req?.headers.get("origin") || "";
  
  // Check exact match
  const isAllowed = origin && allowedOrigins.includes(origin);

  // Return origin if allowed, or primary production domain fallback
  const corsOrigin = isAllowed ? origin : "https://www.fastsarkarialert.com";

  return {
    "Access-Control-Allow-Origin": corsOrigin,
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
    "Vary": "Origin",
  };
}

export function handleOptionsResponse(req: Request) {
  return new Response(null, {
    status: 204,
    headers: getCorsHeaders(req),
  });
}
