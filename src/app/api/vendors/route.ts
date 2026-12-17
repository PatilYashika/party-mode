import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { dbAll, dbGet, dbRun } from "@/lib/db";
import { mapPackage, mapVendor } from "@/lib/mappers";
import { ensureSeeded } from "@/lib/seed";
import type { VendorPackage } from "@/lib/types";

export async function GET() {
  await ensureSeeded();
  const vendorRows = await dbAll(
    "SELECT * FROM vendors ORDER BY event_ready_status DESC, rating DESC"
  );
  const pkgRows = await dbAll("SELECT * FROM packages");

  const pkgByVendor = new Map<string, VendorPackage[]>();
  for (const r of pkgRows) {
    const p = mapPackage(r);
    const list = pkgByVendor.get(p.vendor_id) || [];
    list.push(p);
    pkgByVendor.set(p.vendor_id, list);
  }

  const vendors = vendorRows.map((v) =>
    mapVendor(v, pkgByVendor.get(String(v.id)) || [])
  );
  return NextResponse.json({ vendors });
}

export async function POST(req: Request) {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const b = (await req.json()) as Record<string, unknown>;
    const id = `vendor-${crypto.randomUUID().slice(0, 8)}`;

    await dbRun(
      `INSERT INTO vendors (
        id, business_name, tagline, description, image_url, gallery_urls, location, city,
        cuisines, rating, review_count, price_per_plate_min, price_per_plate_max,
        minimum_order, maximum_capacity, advance_booking_days, preparation_time_hours,
        delivery_radius_km, delivery_distance_km, dietary_options,
        has_vegetarian, has_jain, has_vegan, buffet_setup_available,
        serving_staff_available, disposable_cutlery_available, food_tasting_available,
        tasting_charge, availability_status, listing_type, event_ready_status,
        capacity_verified, dietary_confirmed, additional_services_available,
        verification_note, contact_person, contact_phone, is_demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        id,
        String(b.business_name || "New Demo Vendor"),
        String(b.tagline || "Campus Catering Partner (Demo)"),
        String(b.description || "Fictional demo partner added via Admin dashboard."),
        String(b.image_url || "/images/vendors/north-indian.jpg"),
        JSON.stringify([String(b.image_url || "/images/vendors/north-indian.jpg")]),
        String(b.location || "Vile Parle West, Mumbai"),
        String(b.city || "Mumbai"),
        JSON.stringify(Array.isArray(b.cuisines) ? b.cuisines : ["North Indian"]),
        Number(b.rating || 4.5),
        0,
        Number(b.price_per_plate_min || 110),
        Number(b.price_per_plate_max || 160),
        Number(b.minimum_order || 40),
        Number(b.maximum_capacity || 300),
        Number(b.advance_booking_days || 2),
        Number(b.preparation_time_hours || 4),
        Number(b.delivery_radius_km || 12),
        Number(b.delivery_distance_km || 3),
        JSON.stringify(Array.isArray(b.dietary_options) ? b.dietary_options : ["Pure Vegetarian"]),
        b.has_vegetarian ? 1 : 0,
        b.has_jain ? 1 : 0,
        b.has_vegan ? 1 : 0,
        b.buffet_setup_available ? 1 : 0,
        b.serving_staff_available ? 1 : 0,
        b.disposable_cutlery_available ? 1 : 0,
        b.food_tasting_available ? 1 : 0,
        Number(b.tasting_charge || 0),
        String(b.availability_status || "available"),
        b.event_ready_status ? "event_ready_partner" : "swiggy_discovery",
        b.event_ready_status ? 1 : 0,
        b.capacity_verified ? 1 : 0,
        b.dietary_confirmed ? 1 : 0,
        b.additional_services_available ? 1 : 0,
        String(b.verification_note || "Demo partner managed by prototype admin."),
        String(b.contact_person || "Demo Manager"),
        String(b.contact_phone || "+91 98200 00000"),
      ]
    );

    await dbRun(
      `INSERT INTO packages (id, vendor_id, package_name, description, menu_items, price_per_person, minimum_quantity, dietary_options, meal_types)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `pkg-${crypto.randomUUID().slice(0, 8)}`,
        id,
        "Campus Standard Veg Meal",
        "Starter, main curry, rice, breads & dessert.",
        JSON.stringify(["Veg Pulao", "Paneer Curry", "Roti (2 pcs)", "Salad", "Sweet"]),
        Number(b.price_per_plate_min || 110),
        Number(b.minimum_order || 40),
        JSON.stringify(["Vegetarian"]),
        JSON.stringify(["Lunch", "Dinner"]),
      ]
    );

    const row = await dbGet("SELECT * FROM vendors WHERE id = ?", [id]);
    return NextResponse.json({ vendor: mapVendor(row!, []) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create demo vendor." }, { status: 500 });
  }
}
