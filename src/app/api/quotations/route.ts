import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createNotification, getCurrentUser } from "@/lib/auth";
import { dbAll, dbGet, dbRun } from "@/lib/db";
import { mapQuotation } from "@/lib/mappers";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rows =
    user.role === "admin"
      ? await dbAll("SELECT * FROM quotations ORDER BY created_at DESC")
      : await dbAll("SELECT * FROM quotations WHERE user_id = ? ORDER BY created_at DESC", [
          user.id,
        ]);

  return NextResponse.json({ quotations: rows.map(mapQuotation) });
}

export async function POST(req: Request) {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const b = (await req.json()) as Record<string, unknown>;
    const eventId = String(b.event_id || "");
    const vendorId = String(b.vendor_id || "");
    const quantity = Number(b.quantity || 0);

    if (!eventId || !vendorId || quantity < 10) {
      return NextResponse.json(
        { error: "Event, vendor, and valid attendee quantity are required." },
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

    const pkg = await dbGet(
      "SELECT * FROM packages WHERE vendor_id = ? ORDER BY price_per_person ASC LIMIT 1",
      [vendorId]
    );

    const requestedBudgetPP = Number(b.budget_per_person || event.budget_per_person || 120);
    const pricePerPlate = Number(
      b.price_per_plate ||
        (pkg ? pkg.price_per_person : vendor.price_per_plate_min) ||
        requestedBudgetPP
    );
    const foodSubtotal = pricePerPlate * quantity;

    const selectedServices = Array.isArray(b.selected_services)
      ? (b.selected_services as string[])
      : [];

    let serviceCharges = Number(b.additional_service_charges || 0);
    if (serviceCharges === 0 && selectedServices.length > 0) {
      const srvRows = await dbAll("SELECT service_name, estimated_price FROM services");
      for (const sName of selectedServices) {
        const match = srvRows.find(
          (s) =>
            String(s.service_name).toLowerCase().includes(sName.toLowerCase()) ||
            sName.toLowerCase().includes(String(s.service_name).toLowerCase())
        );
        serviceCharges += match ? Number(match.estimated_price) : 1200;
      }
    }

    const deliveryCharges = quantity >= 200 ? 0 : 450;
    const taxes = Math.round((foodSubtotal + serviceCharges) * 0.05);
    const totalAmount = foodSubtotal + deliveryCharges + serviceCharges + taxes;
    const advancePayment = Math.round(totalAmount * 0.3);
    const balancePayment = totalAmount - advancePayment;

    const menuItems =
      Array.isArray(b.menu) && b.menu.length > 0
        ? b.menu
        : pkg
          ? (JSON.parse(String(pkg.menu_items)) as string[]).map((name) => ({
              name,
              category: "Package Item",
            }))
          : [
              { name: "Vegetable Pulao", category: "Rice" },
              { name: "Paneer Curry", category: "Main" },
              { name: "Tawa Roti (2 pcs)", category: "Breads" },
              { name: "Dessert", category: "Sweet" },
            ];

    const autoSimulateQuote = Boolean(b.simulate_instant_quote);
    const status = autoSimulateQuote ? "received" : "sent";
    const now = new Date().toISOString();
    const id = `qt-${crypto.randomUUID().slice(0, 8)}`;
    const validityDate = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);

    await dbRun(
      `INSERT INTO quotations (
        id, event_id, vendor_id, user_id, event_name, vendor_name, event_date, delivery_time, venue,
        quantity, vegetarian_count, jain_count, budget_per_person, menu, price_per_plate,
        food_subtotal, delivery_charges, additional_service_charges, taxes, total_amount,
        advance_payment, balance_payment, selected_services, special_instructions, vendor_notes,
        validity_date, terms, status, is_simulated, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      [
        id,
        eventId,
        vendorId,
        user.id,
        String(b.event_name || event.event_name),
        String(vendor.business_name),
        String(b.event_date || event.event_date),
        String(b.delivery_time || event.serving_time),
        String(b.venue || `${event.venue}, ${event.college_name}`),
        quantity,
        Number(b.vegetarian_count ?? event.vegetarian_count),
        Number(b.jain_count ?? event.jain_count),
        requestedBudgetPP,
        JSON.stringify(menuItems),
        pricePerPlate,
        foodSubtotal,
        deliveryCharges,
        serviceCharges,
        taxes,
        totalAmount,
        advancePayment,
        balancePayment,
        JSON.stringify(selectedServices),
        String(b.special_instructions || event.special_instructions || ""),
        autoSimulateQuote
          ? "Simulated demo vendor response generated automatically: pricing & capacity confirmed for prototype demonstration."
          : "Quotation request submitted. Use 'Simulate Vendor Quote' or Admin panel to generate a demo vendor response.",
        validityDate,
        "30% simulated advance on confirmation; 70% balance on campus delivery. Headcount lock 24h before event.",
        status,
        now,
        now,
      ]
    );

    if (String(event.status) === "draft" || String(event.status) === "planning") {
      await dbRun("UPDATE events SET status = 'quotations_requested', updated_at = ? WHERE id = ?", [
        now,
        eventId,
      ]);
    }

    await createNotification(
      user.id,
      autoSimulateQuote ? "New quotation received" : "Quotation request sent",
      autoSimulateQuote
        ? `${String(vendor.business_name)} sent a simulated quote of ₹${totalAmount.toLocaleString("en-IN")} for ${String(event.event_name)}.`
        : `Quotation request sent to ${String(vendor.business_name)} for ${quantity} attendees.`,
      autoSimulateQuote ? "success" : "info",
      "/quotations"
    );

    const created = await dbGet("SELECT * FROM quotations WHERE id = ?", [id]);
    return NextResponse.json({ quotation: mapQuotation(created!) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to submit quotation request." }, { status: 500 });
  }
}
