import { NextResponse } from "next/server";
import { createSession } from "@/lib/auth";
import { dbGet } from "@/lib/db";
import { mapUser } from "@/lib/mappers";
import { verifyPassword } from "@/lib/password";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";
import { ensureSeeded } from "@/lib/seed";

export async function POST(req: Request) {
  const rl = checkRateLimit(getClientKey(req, "login"), 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  await ensureSeeded();
  try {
    const { email, password } = (await req.json()) as { email?: string; password?: string };
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    const row = await dbGet("SELECT * FROM users WHERE LOWER(email) = LOWER(?)", [email.trim()]);
    if (!row || !verifyPassword(password, String(row.password_hash))) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    await createSession(String(row.id));
    return NextResponse.json({ user: mapUser(row) });
  } catch {
    return NextResponse.json({ error: "Unable to sign in right now." }, { status: 500 });
  }
}
