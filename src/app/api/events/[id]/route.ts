import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { dbGet, dbRun } from "@/lib/db";
import { mapEvent } from "@/lib/mappers";
import { ensureSeeded } from "@/lib/seed";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const row = await dbGet("SELECT * FROM events WHERE id = ?", [id]);
  if (!row) return NextResponse.json({ error: "Event not found." }, { status: 404 });
  if (user.role !== "admin" && row.user_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return NextResponse.json({ event: mapEvent(row) });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await dbGet("SELECT * FROM events WHERE id = ?", [id]);
  if (!existing) return NextResponse.json({ error: "Event not found." }, { status: 404 });
  if (user.role !== "admin" && existing.user_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const b = (await req.json()) as Record<string, unknown>;
    const attendeeCount = Number(b.attendee_count ?? existing.attendee_count);
    const vegetarianCount = Number(b.vegetarian_count ?? existing.vegetarian_count);
    const jainCount = Number(b.jain_count ?? existing.jain_count);

    if (vegetarianCount < 0 || jainCount < 0 || vegetarianCount > attendeeCount || jainCount > attendeeCount) {
      return NextResponse.json(
        { error: "Dietary counts cannot exceed attendee count." },
        { status: 400 }
      );
    }

    const totalBudget = Number(b.total_budget ?? existing.total_budget);
    const budgetPerPerson = Number(b.budget_per_person ?? existing.budget_per_person);

    await dbRun(
      `UPDATE events SET
        event_name = ?, event_category = ?, event_date = ?, meal_time = ?, start_time = ?, serving_time = ?,
        college_name = ?, venue = ?, address = ?, city = ?, state = ?, pin_code = ?, map_location = ?,
        attendee_count = ?, min_attendees = ?, max_attendees = ?, vegetarian_count = ?, jain_count = ?, other_dietary = ?,
        total_budget = ?, budget_per_person = ?, cuisines = ?, meal_types = ?, dietary_preferences = ?,
        custom_food_preferences = ?, additional_requirements = ?, special_instructions = ?, status = ?, updated_at = ?
       WHERE id = ?`,
      [
        String(b.event_name ?? existing.event_name),
        String(b.event_category ?? existing.event_category),
        String(b.event_date ?? existing.event_date),
        String(b.meal_time ?? existing.meal_time),
        String(b.start_time ?? existing.start_time),
        String(b.serving_time ?? existing.serving_time),
        String(b.college_name ?? existing.college_name),
        String(b.venue ?? existing.venue),
        String(b.address ?? existing.address),
        String(b.city ?? existing.city),
        String(b.state ?? existing.state),
        String(b.pin_code ?? existing.pin_code),
        String(b.map_location ?? existing.map_location),
        attendeeCount,
        Number(b.min_attendees ?? existing.min_attendees),
        Number(b.max_attendees ?? existing.max_attendees),
        vegetarianCount,
        jainCount,
        String(b.other_dietary ?? existing.other_dietary),
        totalBudget,
        budgetPerPerson,
        Array.isArray(b.cuisines) ? JSON.stringify(b.cuisines) : String(existing.cuisines),
        Array.isArray(b.meal_types) ? JSON.stringify(b.meal_types) : String(existing.meal_types),
        Array.isArray(b.dietary_preferences)
          ? JSON.stringify(b.dietary_preferences)
          : String(existing.dietary_preferences),
        String(b.custom_food_preferences ?? existing.custom_food_preferences),
        Array.isArray(b.additional_requirements)
          ? JSON.stringify(b.additional_requirements)
          : String(existing.additional_requirements),
        String(b.special_instructions ?? existing.special_instructions),
        String(b.status ?? existing.status),
        new Date().toISOString(),
        id,
      ]
    );

    const updated = await dbGet("SELECT * FROM events WHERE id = ?", [id]);
    return NextResponse.json({ event: mapEvent(updated!) });
  } catch {
    return NextResponse.json({ error: "Failed to update event." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await dbGet("SELECT * FROM events WHERE id = ?", [id]);
  if (!existing) return NextResponse.json({ error: "Event not found." }, { status: 404 });
  if (user.role !== "admin" && existing.user_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await dbRun("DELETE FROM events WHERE id = ?", [id]);
  return NextResponse.json({ ok: true });
}
