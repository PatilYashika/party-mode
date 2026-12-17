import { NextResponse } from "next/server";
import { createSession, getCurrentUser, isDemoModeEnabled } from "@/lib/auth";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";
import { seedDatabase } from "@/lib/seed";

export async function POST(req: Request) {
  const rl = checkRateLimit(getClientKey(req, "demo-reset"), 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded for demo reset." }, { status: 429 });
  }

  if (!isDemoModeEnabled()) {
    return NextResponse.json(
      { error: "Demo reset is disabled in this environment." },
      { status: 403 }
    );
  }

  if (process.env.NODE_ENV === "production") {
    const resetSecret = process.env.DEMO_RESET_SECRET;
    const provided = req.headers.get("x-demo-reset-secret");
    const user = await getCurrentUser();
    const isAdmin = user?.role === "admin";
    if (resetSecret && provided !== resetSecret && !isAdmin) {
      return NextResponse.json({ error: "Demo reset authorization required." }, { status: 403 });
    }
  }

  try {
    await seedDatabase(true);
    await createSession("user-demo-student");
    return NextResponse.json({
      ok: true,
      message: "Competition Demo Mode reset to fresh baseline scenario.",
    });
  } catch {
    return NextResponse.json({ error: "Failed to reset demo environment." }, { status: 500 });
  }
}
