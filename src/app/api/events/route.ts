import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createNotification, getCurrentUser } from "@/lib/auth";
import { dbAll, dbGet, dbRun } from "@/lib/db";
import { mapEvent } from "@/lib/mappers";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rows =
    user.role === "admin"
      ? await dbAll("SELECT * FROM events ORDER BY created_at DESC")
      : await dbAll("SELECT * FROM events WHERE user_id = ? ORDER BY created_at DESC", [user.id]);

  return NextResponse.json({ events: rows.map(mapEvent) });
}

export async function POST(req: Request) {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const b = (await req.json()) as Record<string, unknown>;
    const attendeeCount = Number(b.attendee_count || 0);
    const vegetarianCount = Number(b.vegetarian_count || 0);
    const jainCount = Number(b.jain_count || 0);

    if (!String(b.event_name || "").trim()) {
      return NextResponse.json({ error: "Event name is required." }, { status: 400 });
    }
    if (!String(b.event_date || "").trim()) {
      return NextResponse.json({ error: "Event date is required." }, { status: 400 });
    }
    if (attendeeCount < 10) {
      return NextResponse.json({ error: "Attendee count must be at least 10." }, { status: 400 });
    }
    if (vegetarianCount < 0 || jainCount < 0 || vegetarianCount > attendeeCount || jainCount > attendeeCount) {
      return NextResponse.json(
        { error: "Dietary counts must be non-negative and cannot exceed total attendee count." },
        { status: 400 }
      );
    }

    const totalBudget = Number(b.total_budget || 0);
    const budgetPerPerson = Number(b.budget_per_person || 0);
    if (totalBudget <= 0 && budgetPerPerson <= 0) {
      return NextResponse.json({ error: "Please provide a valid food budget." }, { status: 400 });
    }

    const resolvedTotal = totalBudget > 0 ? totalBudget : attendeeCount * budgetPerPerson;
    const resolvedPerPerson =
      budgetPerPerson > 0 ? budgetPerPerson : Math.round(resolvedTotal / attendeeCount);

    const id = `evt-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const status = b.status === "draft" ? "draft" : "planning";

    await dbRun(
      `INSERT INTO events (
        id, user_id, event_name, event_category, event_date, meal_time, start_time, serving_time,
        college_name, venue, address, city, state, pin_code, map_location,
        attendee_count, min_attendees, max_attendees, vegetarian_count, jain_count, other_dietary,
        total_budget, budget_per_person, cuisines, meal_types, dietary_preferences,
        custom_food_preferences, additional_requirements, special_instructions, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        user.id,
        String(b.event_name).trim(),
        String(b.event_category || "Cultural event"),
        String(b.event_date),
        String(b.meal_time || "Lunch"),
        String(b.start_time || "10:00"),
        String(b.serving_time || "13:00"),
        String(b.college_name || user.college),
        String(b.venue || "Main Campus Quadrangle"),
        String(b.address || user.college_location),
        String(b.city || "Mumbai"),
        String(b.state || "Maharashtra"),
        String(b.pin_code || "400056"),
        String(b.map_location || ""),
        attendeeCount,
        Number(b.min_attendees || Math.max(10, attendeeCount - 15)),
        Number(b.max_attendees || attendeeCount + 20),
        vegetarianCount,
        jainCount,
        String(b.other_dietary || ""),
        resolvedTotal,
        resolvedPerPerson,
        JSON.stringify(Array.isArray(b.cuisines) ? b.cuisines : ["North Indian"]),
        JSON.stringify(Array.isArray(b.meal_types) ? b.meal_types : [String(b.meal_time || "Lunch")]),
        JSON.stringify(Array.isArray(b.dietary_preferences) ? b.dietary_preferences : []),
        String(b.custom_food_preferences || ""),
        JSON.stringify(Array.isArray(b.additional_requirements) ? b.additional_requirements : []),
        String(b.special_instructions || ""),
        status,
        now,
        now,
      ]
    );

    await createNotification(
      user.id,
      "Your event has been created",
      `${String(b.event_name)} (${attendeeCount} attendees, ₹${resolvedTotal.toLocaleString("en-IN")}) is saved.`,
      "success",
      `/events?eventId=${id}`
    );

    const row = await dbGet("SELECT * FROM events WHERE id = ?", [id]);
    return NextResponse.json({ event: mapEvent(row!) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create event." }, { status: 500 });
  }
}
