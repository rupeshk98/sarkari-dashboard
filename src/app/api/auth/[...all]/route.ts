import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

const handlers = toNextJsHandler(auth);

export async function GET(request: Request) {
  return handlers.GET(request);
}

export async function POST(request: Request) {
  return handlers.POST(request);
}

export async function PATCH(request: Request) {
  return (handlers as any).PATCH ? (handlers as any).PATCH(request) : new Response(null, { status: 405 });
}

export async function PUT(request: Request) {
  return (handlers as any).PUT ? (handlers as any).PUT(request) : new Response(null, { status: 405 });
}

export async function DELETE(request: Request) {
  return (handlers as any).DELETE ? (handlers as any).DELETE(request) : new Response(null, { status: 405 });
}
