import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createNotification, getCurrentUser } from "@/lib/auth";
import { dbAll, dbGet, dbRun } from "@/lib/db";
import { mapEvent, mapPackage, mapVendor } from "@/lib/mappers";
import { ensureSeeded } from "@/lib/seed";
import type { VendorPackage } from "@/lib/types";

export async function GET() {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rows = await dbAll(
    "SELECT * FROM shortlists WHERE user_id = ? ORDER BY created_at DESC",
    [user.id]
  );
  const vendorRows = await dbAll("SELECT * FROM vendors");
  const pkgRows = await dbAll("SELECT * FROM packages");
  const eventRows = await dbAll("SELECT * FROM events WHERE user_id = ?", [user.id]);

  const pkgByVendor = new Map<string, VendorPackage[]>();
  for (const r of pkgRows) {
    const p = mapPackage(r);
    const list = pkgByVendor.get(p.vendor_id) || [];
    list.push(p);
    pkgByVendor.set(p.vendor_id, list);
  }
  const vendorMap = new Map(
    vendorRows.map((v) => [String(v.id), mapVendor(v, pkgByVendor.get(String(v.id)) || [])])
  );
  const eventMap = new Map(eventRows.map((e) => [String(e.id), mapEvent(e)]));

  const items = rows.map((r) => ({
    id: String(r.id),
    user_id: String(r.user_id),
    event_id: String(r.event_id),
    vendor_id: String(r.vendor_id),
    created_at: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    vendor: vendorMap.get(String(r.vendor_id)),
    event: eventMap.get(String(r.event_id)),
  }));

  return NextResponse.json({ shortlists: items });
}

export async function POST(req: Request) {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { eventId, vendorId } = (await req.json()) as {
      eventId?: string;
      vendorId?: string;
    };
    if (!vendorId) {
      return NextResponse.json({ error: "Vendor ID is required." }, { status: 400 });
    }

    let targetEventId = eventId;
    if (!targetEventId) {
      const firstEvt = await dbGet(
        "SELECT id FROM events WHERE user_id = ? ORDER BY created_at DESC LIMIT 1",
        [user.id]
      );
      if (!firstEvt) {
        return NextResponse.json(
          { error: "Please create an event before shortlisting vendors." },
          { status: 400 }
        );
      }
      targetEventId = String(firstEvt.id);
    } else {
      const evt = await dbGet("SELECT user_id FROM events WHERE id = ?", [targetEventId]);
      if (!evt || (user.role !== "admin" && evt.user_id !== user.id)) {
        return NextResponse.json({ error: "Event not found or forbidden." }, { status: 403 });
      }
    }

    const existing = await dbGet(
      "SELECT id FROM shortlists WHERE user_id = ? AND event_id = ? AND vendor_id = ?",
      [user.id, targetEventId, vendorId]
    );
    if (existing) {
      return NextResponse.json({ ok: true, alreadyShortlisted: true });
    }

    const id = `sh-${crypto.randomUUID().slice(0, 8)}`;
    await dbRun(
      "INSERT INTO shortlists (id, user_id, event_id, vendor_id, created_at) VALUES (?, ?, ?, ?, ?)",
      [id, user.id, targetEventId, vendorId, new Date().toISOString()]
    );

    const vRow = await dbGet("SELECT business_name FROM vendors WHERE id = ?", [vendorId]);
    await createNotification(
      user.id,
      "Vendor shortlisted",
      `${String(vRow?.business_name || "Vendor")} added to your shortlisted vendors.`,
      "info",
      "/shortlist"
    );

    return NextResponse.json({ id, ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to shortlist vendor." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const vendorId = searchParams.get("vendorId");

  if (id) {
    await dbRun("DELETE FROM shortlists WHERE id = ? AND user_id = ?", [id, user.id]);
  } else if (vendorId) {
    await dbRun("DELETE FROM shortlists WHERE vendor_id = ? AND user_id = ?", [vendorId, user.id]);
  }
  return NextResponse.json({ ok: true });
}
