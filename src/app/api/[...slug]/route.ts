import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const notFoundResponse = () =>
  NextResponse.json(
    { error: "API endpoint not found" },
    {
      status: 404,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );

export const GET = notFoundResponse;
export const POST = notFoundResponse;
export const PUT = notFoundResponse;
export const PATCH = notFoundResponse;
export const DELETE = notFoundResponse;
export const OPTIONS = notFoundResponse;
