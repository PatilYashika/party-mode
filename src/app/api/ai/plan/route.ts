import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { generateAIFoodPlan } from "@/lib/ai-planner";
import { createNotification, getCurrentUser } from "@/lib/auth";
import { dbAll, dbGet, dbRun } from "@/lib/db";
import { mapEvent } from "@/lib/mappers";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rows = await dbAll(
    "SELECT * FROM ai_plans WHERE user_id = ? ORDER BY created_at DESC LIMIT 10",
    [user.id]
  );

  const plans = rows.map((r) => ({
    id: String(r.id),
    event_id: r.event_id ? String(r.event_id) : null,
    prompt: String(r.prompt),
    result: JSON.parse(String(r.result_json)),
    created_at: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
  }));

  return NextResponse.json({ plans });
}

export async function POST(req: Request) {
  const rl = checkRateLimit(getClientKey(req, "ai-plan"), 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many AI planner requests. Please wait a moment." }, { status: 429 });
  }

  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { prompt, eventId } = (await req.json()) as {
      prompt?: string;
      eventId?: string;
    };

    if (!prompt?.trim()) {
      return NextResponse.json(
        { error: "Please enter your event requirements for the AI Food Planner." },
        { status: 400 }
      );
    }

    let event = null;
    if (eventId) {
      const evRow = await dbGet("SELECT * FROM events WHERE id = ?", [eventId]);
      if (evRow) {
        if (user.role !== "admin" && evRow.user_id !== user.id) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
        event = mapEvent(evRow);
      }
    }

    const result = await generateAIFoodPlan(prompt.trim(), event);

    const id = `ai-${crypto.randomUUID().slice(0, 8)}`;
    await dbRun(
      "INSERT INTO ai_plans (id, user_id, event_id, prompt, result_json, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      [id, user.id, eventId || null, prompt.trim(), JSON.stringify(result), new Date().toISOString()]
    );

    await createNotification(
      user.id,
      "AI food plan generated",
      `Generated plan for ${result.extracted.attendees} attendees (est. ₹${result.costEstimate.illustrativePackageTotal.toLocaleString("en-IN")}).`,
      "ai",
      eventId ? `/ai-planner?eventId=${eventId}` : "/ai-planner"
    );

    return NextResponse.json({ id, plan: result });
  } catch {
    return NextResponse.json({ error: "Failed to generate AI food plan." }, { status: 500 });
  }
}
