import { NextResponse } from "next/server";
import { clearSession, getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({ user });
}

export async function POST() {
  await clearSession();
  return NextResponse.json({ ok: true });
}
