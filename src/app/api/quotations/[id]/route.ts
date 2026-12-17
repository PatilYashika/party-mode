import { NextResponse } from "next/server";
import { createNotification, getCurrentUser } from "@/lib/auth";
import { dbAll, dbGet, dbRun } from "@/lib/db";
import { mapQuotation } from "@/lib/mappers";
import { ensureSeeded } from "@/lib/seed";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await dbGet("SELECT * FROM quotations WHERE id = ?", [id]);
  if (!existing) return NextResponse.json({ error: "Quotation not found." }, { status: 404 });
  if (user.role !== "admin" && existing.user_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const b = (await req.json()) as Record<string, unknown>;
    const action = String(b.action || "");
    const now = new Date().toISOString();

    if (action === "simulate_vendor_response") {
      const pricePerPlate = Number(b.price_per_plate || existing.price_per_plate);
      const quantity = Number(existing.quantity);
      const foodSubtotal = pricePerPlate * quantity;
      const serviceCharges = Number(
        b.additional_service_charges ?? existing.additional_service_charges
      );
      const deliveryCharges = Number(b.delivery_charges ?? existing.delivery_charges);
      const taxes = Math.round((foodSubtotal + serviceCharges) * 0.05);
      const totalAmount = foodSubtotal + deliveryCharges + serviceCharges + taxes;
      const advancePayment = Math.round(totalAmount * 0.3);
      const balancePayment = totalAmount - advancePayment;

      await dbRun(
        `UPDATE quotations SET
          price_per_plate = ?, food_subtotal = ?, delivery_charges = ?,
          additional_service_charges = ?, taxes = ?, total_amount = ?,
          advance_payment = ?, balance_payment = ?,
          vendor_notes = ?, status = 'received', updated_at = ?
         WHERE id = ?`,
        [
          pricePerPlate,
          foodSubtotal,
          deliveryCharges,
          serviceCharges,
          taxes,
          totalAmount,
          advancePayment,
          balancePayment,
          String(
            b.vendor_notes ||
              "Simulated demo vendor response: itemised rates, Jain batch separation, and campus delivery confirmed."
          ),
          now,
          id,
        ]
      );

      await createNotification(
        String(existing.user_id),
        "New quotation received",
        `${String(existing.vendor_name)} responded with ₹${pricePerPlate}/plate (Total ₹${totalAmount.toLocaleString("en-IN")}).`,
        "success",
        "/quotations"
      );
    } else if (action === "add_services" && Array.isArray(b.selected_services)) {
      const selectedServices = b.selected_services as string[];
      const srvRows = await dbAll("SELECT service_name, estimated_price FROM services");
      let serviceCharges = 0;
      for (const sName of selectedServices) {
        const match = srvRows.find(
          (s) =>
            String(s.service_name).toLowerCase().includes(sName.toLowerCase()) ||
            sName.toLowerCase().includes(String(s.service_name).toLowerCase())
        );
        serviceCharges += match ? Number(match.estimated_price) : 1200;
      }
      const foodSubtotal = Number(existing.food_subtotal);
      const deliveryCharges = Number(existing.delivery_charges);
      const taxes = Math.round((foodSubtotal + serviceCharges) * 0.05);
      const totalAmount = foodSubtotal + deliveryCharges + serviceCharges + taxes;
      const advancePayment = Math.round(totalAmount * 0.3);
      const balancePayment = totalAmount - advancePayment;

      await dbRun(
        `UPDATE quotations SET
          selected_services = ?, additional_service_charges = ?, taxes = ?,
          total_amount = ?, advance_payment = ?, balance_payment = ?, updated_at = ?
         WHERE id = ?`,
        [
          JSON.stringify(selectedServices),
          serviceCharges,
          taxes,
          totalAmount,
          advancePayment,
          balancePayment,
          now,
          id,
        ]
      );
    } else {
      const nextStatus = String(b.status || existing.status);
      const vendorNotes =
        b.vendor_notes !== undefined ? String(b.vendor_notes) : String(existing.vendor_notes);
      await dbRun("UPDATE quotations SET status = ?, vendor_notes = ?, updated_at = ? WHERE id = ?", [
        nextStatus,
        vendorNotes,
        now,
        id,
      ]);
    }

    const updated = await dbGet("SELECT * FROM quotations WHERE id = ?", [id]);
    return NextResponse.json({ quotation: mapQuotation(updated!) });
  } catch {
    return NextResponse.json({ error: "Failed to update quotation." }, { status: 500 });
  }
}
