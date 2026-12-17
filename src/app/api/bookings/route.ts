import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createNotification, getCurrentUser } from "@/lib/auth";
import { dbAll, dbGet, dbRun } from "@/lib/db";
import { mapBooking, mapTracking } from "@/lib/mappers";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rows =
    user.role === "admin"
      ? await dbAll("SELECT * FROM bookings ORDER BY created_at DESC")
      : await dbAll("SELECT * FROM bookings WHERE user_id = ? ORDER BY created_at DESC", [user.id]);

  const trkRows = await dbAll("SELECT * FROM tracking ORDER BY timestamp ASC");
  const revRows = await dbAll("SELECT booking_id FROM reviews");
  const reviewedIds = new Set(revRows.map((r) => String(r.booking_id)));

  const bookings = rows.map((r) => {
    const b = mapBooking(r);
    const tracking = trkRows.filter((t) => String(t.booking_id) === b.id).map(mapTracking);
    return { ...b, tracking, has_review: reviewedIds.has(b.id) };
  });

  return NextResponse.json({ bookings });
}

export async function POST(req: Request) {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = (await req.json()) as {
      quotation_id?: string;
      payment_method?: "upi" | "card" | "netbanking" | "pay_on_terms";
    };

    if (!body.quotation_id) {
      return NextResponse.json({ error: "Quotation ID is required to book." }, { status: 400 });
    }

    const quote = await dbGet("SELECT * FROM quotations WHERE id = ?", [body.quotation_id]);
    if (!quote) {
      return NextResponse.json({ error: "Quotation not found." }, { status: 404 });
    }
    if (user.role !== "admin" && quote.user_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const vendor = await dbGet("SELECT * FROM vendors WHERE id = ?", [String(quote.vendor_id)]);
    const existingBooking = await dbGet("SELECT id FROM bookings WHERE quotation_id = ?", [
      body.quotation_id,
    ]);
    if (existingBooking) {
      return NextResponse.json(
        { error: "A booking already exists for this quotation." },
        { status: 409 }
      );
    }

    const id = `bk-${crypto.randomUUID().slice(0, 8)}`;
    const refNum = Math.floor(1000 + Math.random() * 9000);
    const bookingRef = `SPM-2026-${refNum}`;
    const now = new Date().toISOString();
    const paymentMethod = body.payment_method || "upi";
    const paymentStatus = paymentMethod === "pay_on_terms" ? "pay_on_terms" : "simulated_paid";

    await dbRun(
      `INSERT INTO bookings (
        id, event_id, vendor_id, quotation_id, user_id, booking_reference,
        event_name, event_date, serving_time, venue, vendor_name, vendor_phone,
        confirmed_menu, attendee_count, vegetarian_count, jain_count, selected_services,
        price_per_plate, food_subtotal, delivery_charges, service_charges, taxes,
        total_amount, payment_method, payment_status, booking_status, is_simulated, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'booking_confirmed', 1, ?)`,
      [
        id,
        String(quote.event_id),
        String(quote.vendor_id),
        String(quote.id),
        user.id,
        bookingRef,
        String(quote.event_name),
        String(quote.event_date),
        String(quote.delivery_time),
        String(quote.venue),
        String(quote.vendor_name),
        String(vendor?.contact_phone || "+91 98201 00101"),
        String(quote.menu),
        Number(quote.quantity),
        Number(quote.vegetarian_count),
        Number(quote.jain_count),
        String(quote.selected_services),
        Number(quote.price_per_plate),
        Number(quote.food_subtotal),
        Number(quote.delivery_charges),
        Number(quote.additional_service_charges),
        Number(quote.taxes),
        Number(quote.total_amount),
        paymentMethod,
        paymentStatus,
        now,
      ]
    );

    await dbRun("UPDATE quotations SET status = 'accepted', updated_at = ? WHERE id = ?", [
      now,
      String(quote.id),
    ]);
    await dbRun("UPDATE events SET status = 'booked', updated_at = ? WHERE id = ?", [
      now,
      String(quote.event_id),
    ]);

    await dbRun(
      `INSERT INTO tracking (id, booking_id, stage, status_label, description, timestamp, is_simulated)
       VALUES (?, ?, 'booking_confirmed', 'Booking Confirmed', ?, ?, 1)`,
      [
        `trk-${crypto.randomUUID().slice(0, 8)}`,
        id,
        `Simulated bulk booking ${bookingRef} confirmed with ${String(quote.vendor_name)}.`,
        now,
      ]
    );

    await createNotification(
      user.id,
      "Booking confirmed",
      `Booking ${bookingRef} for ${String(quote.event_name)} is confirmed (simulated demo payment).`,
      "success",
      `/bookings?ref=${bookingRef}`
    );

    const created = await dbGet("SELECT * FROM bookings WHERE id = ?", [id]);
    const trkRows = await dbAll(
      "SELECT * FROM tracking WHERE booking_id = ? ORDER BY timestamp ASC",
      [id]
    );

    return NextResponse.json(
      { booking: { ...mapBooking(created!), tracking: trkRows.map(mapTracking) } },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Failed to confirm booking." }, { status: 500 });
  }
}
