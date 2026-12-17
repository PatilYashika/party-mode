import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { dbAll } from "@/lib/db";
import {
  mapBooking,
  mapEvent,
  mapPackage,
  mapQuotation,
  mapReview,
  mapUser,
  mapVendor,
} from "@/lib/mappers";
import { ensureSeeded } from "@/lib/seed";
import type { VendorPackage } from "@/lib/types";

export async function GET() {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin role required." }, { status: 403 });
  }

  const users = (await dbAll("SELECT * FROM users ORDER BY created_at DESC")).map(mapUser);
  const events = (await dbAll("SELECT * FROM events ORDER BY created_at DESC")).map(mapEvent);
  const vendorRows = await dbAll("SELECT * FROM vendors");
  const pkgRows = await dbAll("SELECT * FROM packages");
  const pkgByVendor = new Map<string, VendorPackage[]>();
  for (const r of pkgRows) {
    const p = mapPackage(r);
    const list = pkgByVendor.get(p.vendor_id) || [];
    list.push(p);
    pkgByVendor.set(p.vendor_id, list);
  }
  const vendors = vendorRows.map((v) => mapVendor(v, pkgByVendor.get(String(v.id)) || []));
  const quotations = (await dbAll("SELECT * FROM quotations ORDER BY created_at DESC")).map(
    mapQuotation
  );
  const bookings = (await dbAll("SELECT * FROM bookings ORDER BY created_at DESC")).map(mapBooking);
  const reviews = (await dbAll("SELECT * FROM reviews ORDER BY created_at DESC")).map(mapReview);

  const grossOrderValue = bookings.reduce((sum, b) => sum + b.total_amount, 0);
  const activeEventReadyVendors = vendors.filter((v) => v.event_ready_status).length;

  return NextResponse.json({
    stats: {
      totalUsers: users.length,
      totalEvents: events.length,
      activeEventReadyVendors,
      totalQuotationRequests: quotations.length,
      confirmedBookings: bookings.length,
      grossOrderValue,
    },
    users,
    events,
    vendors,
    quotations,
    bookings,
    reviews,
  });
}
