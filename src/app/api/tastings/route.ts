import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createNotification, getCurrentUser } from "@/lib/auth";
import { dbAll, dbGet, dbRun } from "@/lib/db";
import { mapTasting } from "@/lib/mappers";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rows =
    user.role === "admin"
      ? await dbAll("SELECT * FROM tastings ORDER BY created_at DESC")
      : await dbAll("SELECT * FROM tastings WHERE user_id = ? ORDER BY created_at DESC", [user.id]);

  return NextResponse.json({ tastings: rows.map(mapTasting) });
}

export async function POST(req: Request) {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const b = (await req.json()) as Record<string, unknown>;
    const eventId = String(b.event_id || "");
    const vendorId = String(b.vendor_id || "");
    const preferredDate = String(b.preferred_date || "");
    const preferredTime = String(b.preferred_time || "16:00");
    const sampleDishes = Array.isArray(b.sample_dishes) ? (b.sample_dishes as string[]) : [];

    if (!eventId || !vendorId || !preferredDate || sampleDishes.length === 0) {
      return NextResponse.json(
        { error: "Please select an event, vendor, preferred date, and at least one dish." },
        { status: 400 }
      );
    }

    const vendor = await dbGet("SELECT * FROM vendors WHERE id = ?", [vendorId]);
    const event = await dbGet("SELECT * FROM events WHERE id = ?", [eventId]);

    if (!vendor || !event) {
      return NextResponse.json({ error: "Event or vendor not found." }, { status: 404 });
    }
    if (user.role !== "admin" && event.user_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const id = `tst-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const charge = Number(vendor.tasting_charge || 0);

    await dbRun(
      `INSERT INTO tastings (
        id, event_id, vendor_id, user_id, vendor_name, event_name, sample_dishes,
        preferred_date, preferred_time, sample_charge, status, notes, is_simulated, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'awaiting_confirmation', ?, 1, ?)`,
      [
        id,
        eventId,
        vendorId,
        user.id,
        String(vendor.business_name),
        String(event.event_name),
        JSON.stringify(sampleDishes),
        preferredDate,
        preferredTime,
        charge,
        String(b.notes || ""),
        now,
      ]
    );

    await createNotification(
      user.id,
      "Food tasting requested",
      `Tasting request sent to ${String(vendor.business_name)} for ${preferredDate}.`,
      "info",
      "/quotations"
    );

    const row = await dbGet("SELECT * FROM tastings WHERE id = ?", [id]);
    return NextResponse.json({ tasting: mapTasting(row!) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to request tasting." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { id, status } = (await req.json()) as { id?: string; status?: string };
    if (!id || !status) {
      return NextResponse.json({ error: "Tasting ID and status are required." }, { status: 400 });
    }

    const existing = await dbGet("SELECT * FROM tastings WHERE id = ?", [id]);
    if (!existing) {
      return NextResponse.json({ error: "Tasting request not found." }, { status: 404 });
    }
    if (user.role !== "admin" && existing.user_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await dbRun("UPDATE tastings SET status = ? WHERE id = ?", [status, id]);
    const row = await dbGet("SELECT * FROM tastings WHERE id = ?", [id]);
    return NextResponse.json({ tasting: mapTasting(row!) });
  } catch {
    return NextResponse.json({ error: "Failed to update tasting." }, { status: 500 });
  }
}
