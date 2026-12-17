import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createNotification, getCurrentUser } from "@/lib/auth";
import { dbAll, dbGet, dbRun } from "@/lib/db";
import { mapReview } from "@/lib/mappers";
import { ensureSeeded } from "@/lib/seed";

export async function GET(req: Request) {
  await ensureSeeded();
  const { searchParams } = new URL(req.url);
  const vendorId = searchParams.get("vendorId");

  const rows = vendorId
    ? await dbAll("SELECT * FROM reviews WHERE vendor_id = ? ORDER BY created_at DESC", [vendorId])
    : await dbAll("SELECT * FROM reviews ORDER BY created_at DESC");

  return NextResponse.json({ reviews: rows.map(mapReview) });
}

export async function POST(req: Request) {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const b = (await req.json()) as Record<string, unknown>;
    const bookingId = String(b.booking_id || "");
    if (!bookingId) {
      return NextResponse.json({ error: "Booking ID is required." }, { status: 400 });
    }

    const booking = await dbGet("SELECT * FROM bookings WHERE id = ?", [bookingId]);
    if (!booking) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }
    if (user.role !== "admin" && booking.user_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (String(booking.booking_status) !== "order_delivered") {
      return NextResponse.json(
        { error: "Feedback can only be submitted after the order is marked delivered." },
        { status: 400 }
      );
    }

    const existingRev = await dbGet("SELECT id FROM reviews WHERE booking_id = ?", [bookingId]);
    if (existingRev) {
      return NextResponse.json(
        { error: "Feedback has already been submitted for this booking." },
        { status: 409 }
      );
    }

    const fq = Math.min(5, Math.max(1, Number(b.food_quality || 5)));
    const ta = Math.min(5, Math.max(1, Number(b.taste || 5)));
    const qty = Math.min(5, Math.max(1, Number(b.quantity || 5)));
    const tm = Math.min(5, Math.max(1, Number(b.timeliness || 5)));
    const pt = Math.min(5, Math.max(1, Number(b.pricing_transparency || 5)));
    const vc = Math.min(5, Math.max(1, Number(b.vendor_coordination || 5)));
    const overall = Number(((fq + ta + qty + tm + pt + vc) / 6).toFixed(1));

    const id = `rev-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();

    await dbRun(
      `INSERT INTO reviews (
        id, booking_id, vendor_id, user_id, user_name, college, event_name,
        food_quality, taste, quantity, timeliness, pricing_transparency, vendor_coordination,
        overall_rating, tags, feedback, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        bookingId,
        String(booking.vendor_id),
        user.id,
        user.name,
        user.college,
        String(booking.event_name),
        fq,
        ta,
        qty,
        tm,
        pt,
        vc,
        overall,
        JSON.stringify(Array.isArray(b.tags) ? b.tags : []),
        String(b.feedback || ""),
        now,
      ]
    );

    const stats = await dbGet(
      "SELECT AVG(overall_rating) as avg_r, COUNT(*) as cnt FROM reviews WHERE vendor_id = ?",
      [String(booking.vendor_id)]
    );

    if (stats && Number(stats.cnt) > 0) {
      await dbRun("UPDATE vendors SET rating = ?, review_count = review_count + 1 WHERE id = ?", [
        Number(Number(stats.avg_r).toFixed(1)),
        String(booking.vendor_id),
      ]);
    }

    await createNotification(
      user.id,
      "Feedback submitted",
      `Thank you for reviewing ${String(booking.vendor_name)}. Your review is now visible on their profile.`,
      "success",
      `/vendors/${String(booking.vendor_id)}`
    );

    const row = await dbGet("SELECT * FROM reviews WHERE id = ?", [id]);
    return NextResponse.json({ review: mapReview(row!) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to submit feedback." }, { status: 500 });
  }
}
