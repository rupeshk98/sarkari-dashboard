import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/auth-guard";

export const dynamic = "force-dynamic";

export const GET = async () => {
  const authResult = await authorizeAdmin();
  if (authResult instanceof NextResponse) return authResult;
  return NextResponse.json({ status: "Diagnostic complete and secured." });
}
