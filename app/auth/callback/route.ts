import { NextRequest, NextResponse } from "next/server";
import { database } from "@/lib/supabase";
import { destination } from "@/lib/config";

export async function GET(request: NextRequest) {
  const next = destination(request.nextUrl.searchParams.get("next"));
  const code = request.nextUrl.searchParams.get("code");
  const db = await database();
  if (db && code && !(await db.auth.exchangeCodeForSession(code)).error) return NextResponse.redirect(new URL(next,request.url));
  return NextResponse.redirect(new URL("/signin?next=" + encodeURIComponent(next) + "&message=Sign+in+to+continue",request.url));
}
