import { NextResponse } from "next/server";
import { createSession, isDemoAdminEnabled, isDemoModeEnabled } from "@/lib/auth";
import { dbGet } from "@/lib/db";
import { mapUser } from "@/lib/mappers";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";
import { ensureSeeded } from "@/lib/seed";

export async function POST(req: Request) {
  const rl = checkRateLimit(getClientKey(req, "demo-auth"), 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  if (!isDemoModeEnabled()) {
    return NextResponse.json(
      { error: "Demo access is disabled in this environment." },
      { status: 403 }
    );
  }

  await ensureSeeded();
  try {
    const body = (await req.json().catch(() => ({}))) as { mode?: "student" | "admin" };
    if (body.mode === "admin" && !isDemoAdminEnabled()) {
      return NextResponse.json(
        { error: "Demo admin quick-login is disabled on public production deployments." },
        { status: 403 }
      );
    }

    const targetId = body.mode === "admin" ? "user-demo-admin" : "user-demo-student";
    const row = await dbGet("SELECT * FROM users WHERE id = ?", [targetId]);

    if (!row) {
      return NextResponse.json({ error: "Demo user not found." }, { status: 404 });
    }

    await createSession(String(row.id));
    return NextResponse.json({ user: mapUser(row) });
  } catch {
    return NextResponse.json({ error: "Demo login failed." }, { status: 500 });
  }
}
