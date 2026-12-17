import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { dbAll, dbGet, dbRun } from "@/lib/db";
import { mapPackage, mapReview, mapVendor } from "@/lib/mappers";
import { ensureSeeded } from "@/lib/seed";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await ensureSeeded();
  const { id } = await params;
  const row = await dbGet("SELECT * FROM vendors WHERE id = ?", [id]);
  if (!row) return NextResponse.json({ error: "Vendor not found." }, { status: 404 });

  const pkgRows = await dbAll("SELECT * FROM packages WHERE vendor_id = ?", [id]);
  const revRows = await dbAll(
    "SELECT * FROM reviews WHERE vendor_id = ? ORDER BY created_at DESC",
    [id]
  );

  return NextResponse.json({
    vendor: mapVendor(row, pkgRows.map(mapPackage)),
    reviews: revRows.map(mapReview),
  });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { id } = await params;
  const existing = await dbGet("SELECT * FROM vendors WHERE id = ?", [id]);
  if (!existing) return NextResponse.json({ error: "Vendor not found." }, { status: 404 });

  try {
    const b = (await req.json()) as Record<string, unknown>;
    const eventReady =
      b.event_ready_status !== undefined
        ? b.event_ready_status
          ? 1
          : 0
        : Number(existing.event_ready_status);
    const listingType = eventReady ? "event_ready_partner" : "swiggy_discovery";

    await dbRun(
      `UPDATE vendors SET
        business_name = ?, price_per_plate_min = ?, price_per_plate_max = ?,
        minimum_order = ?, maximum_capacity = ?, availability_status = ?,
        listing_type = ?, event_ready_status = ?, capacity_verified = ?,
        dietary_confirmed = ?, additional_services_available = ?,
        buffet_setup_available = ?, serving_staff_available = ?, verification_note = ?
       WHERE id = ?`,
      [
        String(b.business_name ?? existing.business_name),
        Number(b.price_per_plate_min ?? existing.price_per_plate_min),
        Number(b.price_per_plate_max ?? existing.price_per_plate_max),
        Number(b.minimum_order ?? existing.minimum_order),
        Number(b.maximum_capacity ?? existing.maximum_capacity),
        String(b.availability_status ?? existing.availability_status),
        listingType,
        eventReady,
        b.capacity_verified !== undefined ? (b.capacity_verified ? 1 : 0) : Number(existing.capacity_verified),
        b.dietary_confirmed !== undefined ? (b.dietary_confirmed ? 1 : 0) : Number(existing.dietary_confirmed),
        b.additional_services_available !== undefined
          ? b.additional_services_available
            ? 1
            : 0
          : Number(existing.additional_services_available),
        b.buffet_setup_available !== undefined
          ? b.buffet_setup_available
            ? 1
            : 0
          : Number(existing.buffet_setup_available),
        b.serving_staff_available !== undefined
          ? b.serving_staff_available
            ? 1
            : 0
          : Number(existing.serving_staff_available),
        String(b.verification_note ?? existing.verification_note),
        id,
      ]
    );

    const updated = await dbGet("SELECT * FROM vendors WHERE id = ?", [id]);
    const pkgRows = await dbAll("SELECT * FROM packages WHERE vendor_id = ?", [id]);
    return NextResponse.json({ vendor: mapVendor(updated!, pkgRows.map(mapPackage)) });
  } catch {
    return NextResponse.json({ error: "Failed to update vendor." }, { status: 500 });
  }
}
