import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { disconnectSwiggyOAuth } from "@/lib/swiggy-oauth";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await disconnectSwiggyOAuth(user.id);
  return NextResponse.json({ ok: true });
}
