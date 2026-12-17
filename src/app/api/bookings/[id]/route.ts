import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createNotification, getCurrentUser } from "@/lib/auth";
import { dbAll, dbGet, dbRun } from "@/lib/db";
import { mapBooking, mapTracking } from "@/lib/mappers";
import { ensureSeeded } from "@/lib/seed";
import type { TrackingStageKey } from "@/lib/types";

const STAGE_ORDER: { key: TrackingStageKey; label: string; desc: string }[] = [
  {
    key: "booking_confirmed",
    label: "Booking Confirmed",
    desc: "Simulated bulk booking confirmed and kitchen slot reserved.",
  },
  {
    key: "vendor_preparing",
    label: "Vendor Preparing Order",
    desc: "Partner kitchen started bulk preparation and Jain batch separation.",
  },
  {
    key: "preparation_completed",
    label: "Preparation Completed",
    desc: "Food packed into insulated thermal containers and sealed.",
  },
  {
    key: "order_dispatched",
    label: "Order Dispatched",
    desc: "Bulk catering vehicle departed kitchen toward campus gate.",
  },
  {
    key: "delivery_partner_assigned",
    label: "Delivery Partner Assigned",
    desc: "Dedicated campus logistics coordinator assigned (simulated).",
  },
  {
    key: "order_arriving",
    label: "Order Arriving",
    desc: "Order is ~10 minutes away from the college venue.",
  },
  {
    key: "order_delivered",
    label: "Order Delivered",
    desc: "All bulk containers and optional service setup delivered at venue.",
  },
];

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const row = await dbGet("SELECT * FROM bookings WHERE id = ?", [id]);
  if (!row) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  if (user.role !== "admin" && row.user_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const trkRows = await dbAll(
    "SELECT * FROM tracking WHERE booking_id = ? ORDER BY timestamp ASC",
    [id]
  );

  return NextResponse.json({
    booking: { ...mapBooking(row), tracking: trkRows.map(mapTracking) },
  });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await dbGet("SELECT * FROM bookings WHERE id = ?", [id]);
  if (!existing) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  if (user.role !== "admin" && existing.user_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as { stage?: TrackingStageKey };
    const currentIdx = STAGE_ORDER.findIndex((s) => s.key === existing.booking_status);
    let nextStage = body.stage
      ? STAGE_ORDER.find((s) => s.key === body.stage)
      : STAGE_ORDER[Math.min(STAGE_ORDER.length - 1, currentIdx + 1)];

    if (!nextStage) {
      nextStage = STAGE_ORDER[STAGE_ORDER.length - 1];
    }

    const now = new Date().toISOString();
    await dbRun("UPDATE bookings SET booking_status = ? WHERE id = ?", [nextStage.key, id]);
    await dbRun(
      `INSERT INTO tracking (id, booking_id, stage, status_label, description, timestamp, is_simulated)
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
      [
        `trk-${crypto.randomUUID().slice(0, 8)}`,
        id,
        nextStage.key,
        nextStage.label,
        nextStage.desc,
        now,
      ]
    );

    if (nextStage.key === "order_dispatched") {
      await createNotification(
        String(existing.user_id),
        "Order dispatched",
        `Booking ${String(existing.booking_reference)} has been dispatched (simulated).`,
        "info",
        "/bookings"
      );
    } else if (nextStage.key === "order_delivered") {
      await dbRun("UPDATE events SET status = 'completed', updated_at = ? WHERE id = ?", [
        now,
        String(existing.event_id),
      ]);
      await createNotification(
        String(existing.user_id),
        "Order delivered — Feedback requested",
        `Booking ${String(existing.booking_reference)} is delivered! Please submit your event feedback.`,
        "success",
        "/bookings"
      );
    }

    const updated = await dbGet("SELECT * FROM bookings WHERE id = ?", [id]);
    const trkRows = await dbAll(
      "SELECT * FROM tracking WHERE booking_id = ? ORDER BY timestamp ASC",
      [id]
    );

    return NextResponse.json({
      booking: { ...mapBooking(updated!), tracking: trkRows.map(mapTracking) },
    });
  } catch {
    return NextResponse.json({ error: "Failed to update tracking status." }, { status: 500 });
  }
}
