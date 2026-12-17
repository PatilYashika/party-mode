import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { dbAll } from "@/lib/db";
import {
  mapBooking,
  mapEvent,
  mapNotification,
  mapPackage,
  mapQuotation,
  mapVendor,
} from "@/lib/mappers";
import { ensureSeeded } from "@/lib/seed";
import type { VendorPackage } from "@/lib/types";

export async function GET() {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const events = (
    await dbAll("SELECT * FROM events WHERE user_id = ? ORDER BY event_date ASC", [user.id])
  ).map(mapEvent);

  const quotations = (
    await dbAll("SELECT * FROM quotations WHERE user_id = ? ORDER BY updated_at DESC", [user.id])
  ).map(mapQuotation);

  const bookings = (
    await dbAll("SELECT * FROM bookings WHERE user_id = ? ORDER BY created_at DESC", [user.id])
  ).map(mapBooking);

  const notifications = (
    await dbAll("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 8", [
      user.id,
    ])
  ).map(mapNotification);

  const vendorRows = await dbAll(
    "SELECT * FROM vendors WHERE listing_type = 'event_ready_partner' ORDER BY rating DESC LIMIT 6"
  );
  const pkgRows = await dbAll("SELECT * FROM packages");
  const pkgByVendor = new Map<string, VendorPackage[]>();
  for (const r of pkgRows) {
    const p = mapPackage(r);
    const list = pkgByVendor.get(p.vendor_id) || [];
    list.push(p);
    pkgByVendor.set(p.vendor_id, list);
  }
  const recommendedVendors = vendorRows.map((v) =>
    mapVendor(v, pkgByVendor.get(String(v.id)) || [])
  );

  const totalEvents = events.length;
  const upcomingEvents = events.filter((e) => e.status !== "completed");
  const confirmedBookings = bookings.length;
  const totalBudgetManaged = events.reduce((sum, e) => sum + e.total_budget, 0);

  return NextResponse.json({
    stats: {
      totalEvents,
      upcomingEventsCount: upcomingEvents.length,
      confirmedBookings,
      totalBudgetManaged,
    },
    upcomingEvents,
    recentQuotations: quotations.slice(0, 4),
    recentBookings: bookings.slice(0, 4),
    notifications,
    recommendedVendors,
  });
}
